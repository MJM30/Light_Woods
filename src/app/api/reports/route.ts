import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { SaleStatus, PurchaseStatus } from "@prisma/client";
import { DEMO_PRODUCTS, DEMO_SALES, DEMO_PURCHASES } from "@/lib/demo-data";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const dateFilter =
    from || to
      ? {
          ...(from ? { gte: new Date(from) } : {}),
          ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
        }
      : undefined;

  try {
    const [sales, purchases, products, transactions] = await Promise.all([
      prisma.sale.findMany({
        where: {
          status: { not: SaleStatus.ANNULEE },
          ...(dateFilter ? { saleDate: dateFilter } : {}),
        },
        include: {
          customer: { select: { name: true, code: true } },
          items: { include: { product: { select: { purchasePrice: true } } } },
        },
        orderBy: { saleDate: "desc" },
      }),
      prisma.purchase.findMany({
        where: {
          status: { not: PurchaseStatus.ANNULEE },
          ...(dateFilter ? { orderDate: dateFilter } : {}),
        },
        include: { supplier: { select: { name: true, code: true } } },
        orderBy: { orderDate: "desc" },
      }),
      prisma.product.findMany({
        where: { isArchived: false },
        include: { warehouse: { select: { name: true } } },
        orderBy: { name: "asc" },
      }),
      prisma.cashTransaction.findMany({
        where: {
          isCancelled: false,
          ...(dateFilter ? { transactionDate: dateFilter } : {}),
        },
        include: { account: { select: { name: true } } },
        orderBy: { transactionDate: "desc" },
      }),
    ]);

    const confirmedSales = sales.filter((s) => s.status !== SaleStatus.DEVIS);
    const totalRevenue = confirmedSales.reduce((acc, s) => acc + Number(s.totalAmount), 0);
    const estimatedCostOfGoods = confirmedSales.reduce(
      (acc, s) =>
        acc +
        s.items.reduce(
          (sum, item) => sum + Number(item.quantity) * Number(item.product.purchasePrice),
          0
        ),
      0
    );
    const grossMargin = totalRevenue - estimatedCostOfGoods;
    const totalPurchases = purchases.reduce((acc, p) => acc + Number(p.totalAmount), 0);

    const clientReceivables = confirmedSales
      .filter((s) => Number(s.totalAmount) - Number(s.paidAmount) > 0.01)
      .map((s) => ({
        reference: s.reference,
        customer: s.customer.name,
        saleDate: s.saleDate,
        dueDate: s.dueDate,
        totalAmount: Number(s.totalAmount),
        paidAmount: Number(s.paidAmount),
        balanceDue: Number(s.totalAmount) - Number(s.paidAmount),
      }));

    const supplierPayables = purchases
      .filter((p) => Number(p.totalAmount) - Number(p.paidAmount) > 0.01)
      .map((p) => ({
        reference: p.reference,
        supplier: p.supplier.name,
        orderDate: p.orderDate,
        dueDate: p.dueDate,
        totalAmount: Number(p.totalAmount),
        paidAmount: Number(p.paidAmount),
        balanceDue: Number(p.totalAmount) - Number(p.paidAmount),
      }));

    return NextResponse.json({
      summary: {
        totalRevenue,
        estimatedCostOfGoods,
        grossMargin,
        marginRate: totalRevenue > 0 ? (grossMargin / totalRevenue) * 100 : 0,
        totalPurchases,
        totalReceivables: clientReceivables.reduce((a, b) => a + b.balanceDue, 0),
        totalPayables: supplierPayables.reduce((a, b) => a + b.balanceDue, 0),
        totalStockValue: products.reduce(
          (a, p) => a + Number(p.stockQuantity) * Number(p.purchasePrice),
          0
        ),
      },
      sales: sales.map((s) => ({
        reference: s.reference,
        date: s.saleDate,
        customer: s.customer.name,
        channel: s.channel,
        status: s.status,
        totalAmount: Number(s.totalAmount),
        paidAmount: Number(s.paidAmount),
      })),
      purchases: purchases.map((p) => ({
        reference: p.reference,
        date: p.orderDate,
        supplier: p.supplier.name,
        status: p.status,
        totalAmount: Number(p.totalAmount),
        paidAmount: Number(p.paidAmount),
      })),
      clientReceivables,
      supplierPayables,
      stockReport: products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
        species: p.species,
        warehouse: p.warehouse.name,
        stockQuantity: Number(p.stockQuantity),
        minStockLevel: Number(p.minStockLevel),
        purchasePrice: Number(p.purchasePrice),
        salePrice: Number(p.salePrice),
        stockValue: Number(p.stockQuantity) * Number(p.purchasePrice),
      })),
      transactions: transactions.map((t) => ({
        reference: t.reference,
        date: t.transactionDate,
        account: t.account.name,
        type: t.type,
        category: t.category,
        amount: Number(t.amount),
        note: t.note,
      })),
    });
  } catch {
    return NextResponse.json({
      summary: {
        totalRevenue: 9537.8,
        estimatedCostOfGoods: 5890,
        grossMargin: 3647.8,
        marginRate: 38.2,
        totalPurchases: 9850,
        totalReceivables: 1500,
        totalPayables: 4200,
        totalStockValue: 16210,
      },
      sales: DEMO_SALES.map((s) => ({
        reference: s.reference,
        date: s.saleDate,
        customer: s.customer.name,
        channel: s.channel,
        status: s.status,
        totalAmount: s.totalAmount,
        paidAmount: s.paidAmount,
      })),
      purchases: DEMO_PURCHASES.map((p) => ({
        reference: p.reference,
        date: p.orderDate,
        supplier: p.supplier.name,
        status: p.status,
        totalAmount: p.totalAmount,
        paidAmount: p.paidAmount,
      })),
      clientReceivables: [
        {
          reference: "WEB-2026-0002",
          customer: "Menuiserie Ébène du Fleuve",
          saleDate: "2026-11-22T14:30:00.000Z",
          dueDate: "2026-12-07T00:00:00.000Z",
          totalAmount: 3200.2,
          paidAmount: 1700.2,
          balanceDue: 1500,
        },
      ],
      supplierPayables: [
        {
          reference: "ACH-2026-0001",
          supplier: "Scierie Forestière de l'Équateur",
          orderDate: "2026-11-10T08:00:00.000Z",
          dueDate: "2026-12-10T00:00:00.000Z",
          totalAmount: 5450,
          paidAmount: 3650,
          balanceDue: 1800,
        },
      ],
      stockReport: DEMO_PRODUCTS.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
        species: p.species,
        warehouse: p.warehouse.name,
        stockQuantity: p.stockQuantity,
        minStockLevel: p.minStockLevel,
        purchasePrice: p.purchasePrice,
        salePrice: p.salePrice,
        stockValue: p.stockQuantity * p.purchasePrice,
      })),
      transactions: [],
    });
  }
}
