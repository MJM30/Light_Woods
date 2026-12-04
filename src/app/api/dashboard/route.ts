import { NextResponse } from "next/server";
import { prisma, isDatabaseReachable } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { SaleStatus, PurchaseStatus, CashTransactionType } from "@prisma/client";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  try {
    if (!(await isDatabaseReachable())) {
      throw new Error("DB_OFFLINE");
    }
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "30d";

    const now = new Date();
    let days = 30;
    if (period === "7d") days = 7;
    else if (period === "90d") days = 90;
    else if (period === "1y") days = 365;
    const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    const [
      salesInPeriod,
      purchasesInPeriod,
      allActiveSales,
      allActivePurchases,
      products,
      recentSales,
      recentPurchases,
      recentStockMovements,
      recentCashTransactions,
      cashAccounts,
    ] = await Promise.all([
      prisma.sale.findMany({
        where: {
          saleDate: { gte: startDate },
          status: { in: [SaleStatus.CONFIRMEE, SaleStatus.LIVREE] },
        },
        orderBy: { saleDate: "asc" },
      }),
      prisma.purchase.findMany({
        where: {
          orderDate: { gte: startDate },
          status: { not: PurchaseStatus.ANNULEE },
        },
        orderBy: { orderDate: "asc" },
      }),
      prisma.sale.findMany({
        where: { status: { in: [SaleStatus.CONFIRMEE, SaleStatus.LIVREE] } },
        select: { totalAmount: true, paidAmount: true, dueDate: true },
      }),
      prisma.purchase.findMany({
        where: { status: { not: PurchaseStatus.ANNULEE } },
        select: { totalAmount: true, paidAmount: true, dueDate: true },
      }),
      prisma.product.findMany({
        where: { isArchived: false },
        include: { warehouse: { select: { name: true } } },
      }),
      prisma.sale.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { customer: { select: { name: true } } },
      }),
      prisma.purchase.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { supplier: { select: { name: true } } },
      }),
      prisma.stockMovement.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: {
          product: { select: { name: true, unit: true } },
          warehouse: { select: { name: true } },
        },
      }),
      prisma.cashTransaction.findMany({
        take: 8,
        where: { isCancelled: false },
        orderBy: { transactionDate: "desc" },
        include: { account: { select: { name: true } } },
      }),
      prisma.cashAccount.findMany({ where: { isActive: true } }),
    ]);

    const revenue = salesInPeriod.reduce((acc, s) => acc + Number(s.totalAmount), 0);
    const cashExpenses = await prisma.cashTransaction.aggregate({
      where: {
        isCancelled: false,
        type: CashTransactionType.SORTIE,
        transactionDate: { gte: startDate },
      },
      _sum: { amount: true },
    });
    const expenses = Number(cashExpenses._sum.amount ?? 0);

    const stockValue = products.reduce(
      (acc, p) => acc + Number(p.stockQuantity) * Number(p.purchasePrice),
      0
    );

    const lowStockProducts = products
      .filter((p) => Number(p.stockQuantity) <= Number(p.minStockLevel))
      .map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        species: p.species,
        warehouse: p.warehouse.name,
        stockQuantity: Number(p.stockQuantity),
        minStockLevel: Number(p.minStockLevel),
        unit: p.unit,
      }));

    const clientReceivables = allActiveSales.reduce(
      (acc, s) => acc + Math.max(0, Number(s.totalAmount) - Number(s.paidAmount)),
      0
    );

    const supplierPayables = allActivePurchases.reduce(
      (acc, p) => acc + Math.max(0, Number(p.totalAmount) - Number(p.paidAmount)),
      0
    );

    const totalCashBalance = cashAccounts.reduce((acc, a) => acc + Number(a.balance), 0);

    // Stock par catégorie / essence / dépôt
    const stockBySpeciesMap = new Map<string, { species: string; quantity: number; value: number }>();
    const stockByWarehouseMap = new Map<string, { warehouse: string; quantity: number; value: number }>();

    for (const p of products) {
      const qty = Number(p.stockQuantity);
      const val = qty * Number(p.purchasePrice);

      const sp = stockBySpeciesMap.get(p.species) ?? { species: p.species, quantity: 0, value: 0 };
      sp.quantity += qty;
      sp.value += val;
      stockBySpeciesMap.set(p.species, sp);

      const wh = stockByWarehouseMap.get(p.warehouse.name) ?? {
        warehouse: p.warehouse.name,
        quantity: 0,
        value: 0,
      };
      wh.quantity += qty;
      wh.value += val;
      stockByWarehouseMap.set(p.warehouse.name, wh);
    }

    // Série temporelle Ventes vs Achats
    const chartMap = new Map<string, { date: string; ventes: number; achats: number }>();
    for (const s of salesInPeriod) {
      const key = s.saleDate.toISOString().slice(0, 10);
      const entry = chartMap.get(key) ?? { date: key, ventes: 0, achats: 0 };
      entry.ventes += Number(s.totalAmount);
      chartMap.set(key, entry);
    }
    for (const p of purchasesInPeriod) {
      const key = p.orderDate.toISOString().slice(0, 10);
      const entry = chartMap.get(key) ?? { date: key, ventes: 0, achats: 0 };
      entry.achats += Number(p.totalAmount);
      chartMap.set(key, entry);
    }
    const salesVsPurchasesChart = Array.from(chartMap.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    const pendingOnlineOrders = await prisma.sale.count({
      where: { channel: "EN_LIGNE", status: SaleStatus.DEVIS },
    });

    return NextResponse.json({
      kpis: {
        revenue,
        expenses,
        stockValue,
        clientReceivables,
        supplierPayables,
        totalCashBalance,
        lowStockCount: lowStockProducts.length,
        pendingOnlineOrders,
      },
      lowStockProducts,
      stockBySpecies: Array.from(stockBySpeciesMap.values()),
      stockByWarehouse: Array.from(stockByWarehouseMap.values()),
      salesVsPurchasesChart,
      recentSales: recentSales.map((s) => ({
        ...s,
        totalAmount: Number(s.totalAmount),
        paidAmount: Number(s.paidAmount),
      })),
      recentPurchases: recentPurchases.map((p) => ({
        ...p,
        totalAmount: Number(p.totalAmount),
        paidAmount: Number(p.paidAmount),
      })),
      recentStockMovements: recentStockMovements.map((m) => ({
        ...m,
        quantity: Number(m.quantity),
        newStock: Number(m.newStock),
      })),
      recentCashTransactions: recentCashTransactions.map((t) => ({
        ...t,
        amount: Number(t.amount),
      })),
      cashAccounts: cashAccounts.map((a) => ({
        ...a,
        balance: Number(a.balance),
      })),
    });
  } catch (error) {
    console.warn("PostgreSQL indisponible, affichage des données de démonstration RDC:", error);
    return NextResponse.json({
      demoMode: true,
      kpis: {
        revenue: 18450,
        expenses: 6220,
        stockValue: 46800,
        clientReceivables: 2450,
        supplierPayables: 1800,
        totalCashBalance: 167500,
        lowStockCount: 2,
        pendingOnlineOrders: 2,
      },
      lowStockProducts: [
        {
          id: "demo-1",
          sku: "BOIS-PTR-SIP-500",
          name: "Poutre Sipo Massif 200x200mm",
          species: "Sipo",
          warehouse: "Dépôt Principal Limete",
          stockQuantity: 14,
          minStockLevel: 15,
          unit: "PIECE",
        },
        {
          id: "demo-2",
          sku: "BOIS-TER-WEN-240",
          name: "Lame de Terrasse Wengé 21x145mm",
          species: "Wengé",
          warehouse: "Parc Bois Ngaliema",
          stockQuantity: 0,
          minStockLevel: 20,
          unit: "M2",
        },
      ],
      stockBySpecies: [
        { species: "Kambala (Iroko)", quantity: 185, value: 8880 },
        { species: "Sapelli", quantity: 320, value: 5920 },
        { species: "Limba", quantity: 120, value: 1620 },
        { species: "Okoumé", quantity: 95, value: 6460 },
        { species: "Afrormosia", quantity: 140, value: 5040 },
      ],
      stockByWarehouse: [
        { warehouse: "Dépôt Principal Limete", quantity: 659, value: 28400 },
        { warehouse: "Parc Bois Ngaliema", quantity: 260, value: 18400 },
      ],
      salesVsPurchasesChart: [
        { date: "2026-11-05", ventes: 4200, achats: 2800 },
        { date: "2026-11-12", ventes: 6550, achats: 3400 },
        { date: "2026-11-19", ventes: 3900, achats: 1900 },
        { date: "2026-11-25", ventes: 3800, achats: 1200 },
      ],
      recentSales: [
        {
          id: "s1",
          reference: "VNT-2026-0001",
          channel: "PHYSIQUE",
          status: "LIVREE",
          saleDate: new Date().toISOString(),
          totalAmount: 6552,
          paidAmount: 6552,
          customer: { name: "Congo Bâtiments & Charpentes SARL" },
        },
        {
          id: "s2",
          reference: "WEB-2026-0002",
          channel: "EN_LIGNE",
          status: "CONFIRMEE",
          saleDate: new Date().toISOString(),
          totalAmount: 3501,
          paidAmount: 1500,
          customer: { name: "Menuiserie Ébène du Fleuve" },
        },
      ],
      recentPurchases: [
        {
          id: "p1",
          reference: "ACH-2026-0001",
          status: "RECUE",
          orderDate: new Date().toISOString(),
          totalAmount: 5070,
          paidAmount: 3270,
          supplier: { name: "Scierie Forestière de l'Équateur" },
        },
      ],
      recentStockMovements: [],
      recentCashTransactions: [
        {
          id: "t1",
          reference: "TRS-2026-0001",
          type: "ENTREE",
          amount: 6552,
          transactionDate: new Date().toISOString(),
          note: "Règlement intégral VNT-2026-0001",
          account: { name: "Compte Bancaire Pro" },
        },
        {
          id: "t2",
          reference: "TRS-2026-0002",
          type: "SORTIE",
          amount: 420,
          transactionDate: new Date().toISOString(),
          note: "Carburant chariot élévateur Dépôt Limete",
          account: { name: "Caisse Principale" },
        },
      ],
      cashAccounts: [
        { id: "a1", name: "Caisse Principale", type: "CAISSE", balance: 18450 },
        { id: "a2", name: "Compte Bancaire Pro", type: "BANQUE", balance: 142800 },
        { id: "a3", name: "Mobile Money Pro", type: "MOBILE_MONEY", balance: 6250 },
      ],
    });
  }
}
