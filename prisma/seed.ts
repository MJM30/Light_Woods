import {
  PrismaClient,
  UserRole,
  CustomerType,
  WoodUnit,
  WoodCondition,
  SaleChannel,
  SaleStatus,
  PurchaseStatus,
  PaymentMethod,
  CashAccountType,
  CashTransactionType,
  CashCategory,
  StockMovementType,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Initialisation des données de démonstration Light Woods...");

  const passwordHash = await bcrypt.hash("LightWoods2026!", 10);

  // 1. Utilisateurs (RDC)
  const admin = await prisma.user.upsert({
    where: { email: "admin@lightwoods.cd" },
    update: { name: "Light" },
    create: {
      name: "Light",
      email: "admin@lightwoods.cd",
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: "gestion@lightwoods.cd" },
    update: {},
    create: {
      name: "Grace Kabila",
      email: "gestion@lightwoods.cd",
      passwordHash,
      role: UserRole.GESTIONNAIRE,
    },
  });

  await prisma.user.upsert({
    where: { email: "caisse@lightwoods.cd" },
    update: {},
    create: {
      name: "Dieudonné Mbuyi",
      email: "caisse@lightwoods.cd",
      passwordHash,
      role: UserRole.CAISSIER,
    },
  });

  await prisma.user.upsert({
    where: { email: "lecteur@lightwoods.cd" },
    update: {},
    create: {
      name: "Clarisse Nsimba",
      email: "lecteur@lightwoods.cd",
      passwordHash,
      role: UserRole.LECTEUR,
    },
  });

  // 2. Dépôts (Kinshasa, RDC)
  const depotNord = await prisma.warehouse.upsert({
    where: { name: "Dépôt Principal Limete" },
    update: {},
    create: {
      name: "Dépôt Principal Limete",
      location: "Avenue des Poids Lourds, Limete Industriel, Kinshasa",
      description: "Bois de charpente Kambala, Sapelli, Sipo et sciages secs",
    },
  });

  const depotSud = await prisma.warehouse.upsert({
    where: { name: "Parc Bois Ngaliema" },
    update: {},
    create: {
      name: "Parc Bois Ngaliema",
      location: "Route de Matadi, Ngaliema, Kinshasa",
      description: "Bois de coffrage Limba, contreplaqués Okoumé, Wengé et Afrormosia",
    },
  });

  // 3. Comptes de trésorerie
  const caissePrincipale = await prisma.cashAccount.upsert({
    where: { name: "Caisse Principale" },
    update: {},
    create: {
      name: "Caisse Principale",
      type: CashAccountType.CAISSE,
      balance: 18450,
    },
  });

  const compteBanque = await prisma.cashAccount.upsert({
    where: { name: "Compte Bancaire Professionnel" },
    update: {},
    create: {
      name: "Compte Bancaire Professionnel",
      type: CashAccountType.BANQUE,
      balance: 142800,
    },
  });

  await prisma.cashAccount.upsert({
    where: { name: "Mobile Money Pro" },
    update: {},
    create: {
      name: "Mobile Money Pro",
      type: CashAccountType.MOBILE_MONEY,
      balance: 6250,
    },
  });

  // 4. Produits bois
  const productsData = [
    {
      sku: "BOIS-MAD-SAP-400",
      name: "Madrier Sapin C24 75x225mm",
      category: "Charpente",
      species: "Sapin du Nord",
      lengthCm: 400,
      widthCm: 22.5,
      thicknessMm: 75,
      unit: WoodUnit.PIECE,
      purchasePrice: 28.5,
      salePrice: 44.9,
      stockQuantity: 185,
      minStockLevel: 40,
      warehouseId: depotNord.id,
      condition: WoodCondition.TRAITE,
      description: "Madrier de charpente traité classe 2, séché séchoir, idéal pour solivage et structure.",
    },
    {
      sku: "BOIS-CHV-DOU-400",
      name: "Chevron Douglas 63x75mm",
      category: "Charpente",
      species: "Douglas",
      lengthCm: 400,
      widthCm: 7.5,
      thicknessMm: 63,
      unit: WoodUnit.PIECE,
      purchasePrice: 9.8,
      salePrice: 16.5,
      stockQuantity: 320,
      minStockLevel: 80,
      warehouseId: depotNord.id,
      condition: WoodCondition.SEC,
      description: "Chevron en Douglas naturellement durable classe 3, parfait pour toitures et ossatures.",
    },
    {
      sku: "BOIS-PLN-COF-400",
      name: "Planche de Coffrage Épicéa 27x200mm",
      category: "Coffrage",
      species: "Épicéa",
      lengthCm: 400,
      widthCm: 20,
      thicknessMm: 27,
      unit: WoodUnit.PIECE,
      purchasePrice: 7.2,
      salePrice: 12.4,
      stockQuantity: 22,
      minStockLevel: 50,
      warehouseId: depotSud.id,
      condition: WoodCondition.BRUT,
      description: "Planche de coffrage brute pour chantiers béton et maçonnerie.",
    },
    {
      sku: "BOIS-PTR-CHN-500",
      name: "Poutre Chêne Massif 200x200mm",
      category: "Charpente",
      species: "Chêne",
      lengthCm: 500,
      widthCm: 20,
      thicknessMm: 200,
      unit: WoodUnit.PIECE,
      purchasePrice: 145,
      salePrice: 229,
      stockQuantity: 14,
      minStockLevel: 15,
      warehouseId: depotNord.id,
      condition: WoodCondition.SEC,
      description: "Poutre en chêne de France séché à l'air, haute résistance mécanique.",
    },
    {
      sku: "BOIS-CTP-MAR-18",
      name: "Contreplaqué Marine Okoumé 18mm (250x122cm)",
      category: "Panneaux",
      species: "Okoumé",
      lengthCm: 250,
      widthCm: 122,
      thicknessMm: 18,
      unit: WoodUnit.PIECE,
      purchasePrice: 46,
      salePrice: 72,
      stockQuantity: 95,
      minStockLevel: 25,
      warehouseId: depotSud.id,
      condition: WoodCondition.TRAITE,
      description: "Panneau contreplaqué marine collage extérieur classe 3, idéal coffrage soigné et menuiserie.",
    },
    {
      sku: "BOIS-TER-IRO-240",
      name: "Lame de Terrasse Iroko 21x145mm",
      category: "Menuiserie & Extérieur",
      species: "Iroko",
      lengthCm: 240,
      widthCm: 14.5,
      thicknessMm: 21,
      unit: WoodUnit.M2,
      purchasePrice: 54,
      salePrice: 86,
      stockQuantity: 0,
      minStockLevel: 20,
      warehouseId: depotSud.id,
      condition: WoodCondition.RABOTE,
      description: "Bois exotique classe 4 naturellement imputrescible, finition lisse rabotée.",
    },
    {
      sku: "BOIS-BST-PIN-400",
      name: "Basting Pin Maritime 63x175mm",
      category: "Charpente",
      species: "Pin maritime",
      lengthCm: 400,
      widthCm: 17.5,
      thicknessMm: 63,
      unit: WoodUnit.PIECE,
      purchasePrice: 18.5,
      salePrice: 29.9,
      stockQuantity: 140,
      minStockLevel: 30,
      warehouseId: depotNord.id,
      condition: WoodCondition.TRAITE,
      description: "Basting traité insecticide et fongicide pour charpente et plancher bois.",
    },
    {
      sku: "BOIS-VOL-PIN-300",
      name: "Volige Pin 18x150mm",
      category: "Couverture",
      species: "Pin maritime",
      lengthCm: 300,
      widthCm: 15,
      thicknessMm: 18,
      unit: WoodUnit.M2,
      purchasePrice: 8.4,
      salePrice: 14.5,
      stockQuantity: 210,
      minStockLevel: 60,
      warehouseId: depotNord.id,
      condition: WoodCondition.SEC,
      description: "Volige de couverture séchée pour support d'ardoise, zinc ou bardeaux.",
    },
  ];

  const products = [];
  for (const p of productsData) {
    const prod = await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: p,
    });
    products.push(prod);
  }

  // 5. Clients (RDC)
  const clientsData = [
    {
      code: "CLI-0001",
      name: "Congo Bâtiments & Charpentes SARL",
      type: CustomerType.CONSTRUCTEUR,
      phone: "+243 81 245 78 90",
      email: "achats@congobatiments.cd",
      address: "18 Boulevard du 30 Juin, Gombe",
      city: "Kinshasa",
      contactPerson: "Jean-Pierre Kasongo",
      purchasePurpose: "Charpente & Gros œuvre",
      notes: "Client grand compte, livraison sur chantier souhaitée sous 48h.",
    },
    {
      code: "CLI-0002",
      name: "Menuiserie Ébène du Fleuve",
      type: CustomerType.ENTREPRISE,
      phone: "+243 99 421 89 10",
      email: "contact@ebenedufleuve.cd",
      address: "42 Avenue Colonel Mondjiba, Ngaliema",
      city: "Kinshasa",
      contactPerson: "Chantal Tshisekedi",
      purchasePurpose: "Menuiserie intérieure & agencement",
    },
    {
      code: "CLI-0003",
      name: "Négoce Matériaux Katanga",
      type: CustomerType.REVENDEUR,
      phone: "+243 82 111 33 55",
      email: "commandes@negoce-katanga.cd",
      address: "Quartier Industriel, Commune de Kampemba",
      city: "Lubumbashi",
      contactPerson: "Patient Ilunga",
      purchasePurpose: "Revente négoce",
    },
    {
      code: "CLI-0004",
      name: "Éric Kalala",
      type: CustomerType.PARTICULIER,
      phone: "+243 85 754 12 09",
      email: "eric.kalala@email.cd",
      address: "9 Avenue des Palmiers, Ma Campagne",
      city: "Kinshasa",
      purchasePurpose: "Construction villa familiale",
    },
  ];

  const clients = [];
  for (const c of clientsData) {
    const cli = await prisma.customer.upsert({
      where: { code: c.code },
      update: {},
      create: c,
    });
    clients.push(cli);
  }

  // 6. Fournisseurs (RDC)
  const suppliersData = [
    {
      code: "FRN-0001",
      name: "Scierie Forestière de l'Équateur",
      phone: "+243 81 502 24 66",
      email: "commercial@scierie-equateur.cd",
      contactPerson: "Bienvenu Bokolo",
      address: "Port Forestier, Avenue du Fleuve",
      city: "Mbandaka",
      woodTypes: "Kambala (Iroko), Sapelli, Sipo, Charpente",
      paymentTerms: "30 jours fin de mois",
    },
    {
      code: "FRN-0002",
      name: "Exploitation Bois du Mai-Ndombe",
      phone: "+243 99 801 98 12",
      email: "ventes@bois-maindombe.cd",
      contactPerson: "Mireille Nzuzi",
      address: "Route du Lac, Concession 4",
      city: "Inongo",
      woodTypes: "Wengé, Afrormosia, Poutres massives",
      paymentTerms: "45 jours date de facture",
    },
    {
      code: "FRN-0003",
      name: "Panneaux & Sciages du Kongo Central",
      phone: "+243 82 556 40 77",
      email: "logistique@sciages-kongocentral.cd",
      contactPerson: "Trésor Matondo",
      address: "Zone Portuaire",
      city: "Matadi",
      woodTypes: "Contreplaqué marine Okoumé, Limba, Tiama",
      paymentTerms: "30 jours net",
    },
  ];

  const suppliers = [];
  for (const s of suppliersData) {
    const sup = await prisma.supplier.upsert({
      where: { code: s.code },
      update: {},
      create: s,
    });
    suppliers.push(sup);
  }

  // 7. Ventes de démonstration (uniquement si aucune vente n'existe)
  const existingSales = await prisma.sale.count();
  if (existingSales === 0) {
    const now = new Date();
    const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

    // Vente 1 : Physique, livrée et payée intégralement
    const sale1 = await prisma.sale.create({
      data: {
        reference: "VNT-2026-0001",
        channel: SaleChannel.PHYSIQUE,
        status: SaleStatus.LIVREE,
        customerId: clients[0].id,
        purchasePurpose: "Charpente immeuble résidentiel",
        saleDate: daysAgo(12),
        dueDate: daysAgo(-18),
        subtotal: 5510,
        discountAmount: 150,
        taxRate: 20,
        taxAmount: 1072,
        extraFees: 120,
        totalAmount: 6552,
        paidAmount: 6552,
        paymentMethod: PaymentMethod.VIREMENT,
        stockDeducted: true,
        notes: "Livraison complète effectuée sur chantier.",
        createdById: admin.id,
        items: {
          create: [
            {
              productId: products[0].id,
              quantity: 80,
              unitPrice: 44.9,
              discount: 0,
              totalPrice: 3592,
            },
            {
              productId: products[1].id,
              quantity: 116,
              unitPrice: 16.5,
              discount: 0,
              totalPrice: 1914,
            },
          ],
        },
      },
    });

    await prisma.cashTransaction.create({
      data: {
        reference: "TRS-2026-0001",
        accountId: compteBanque.id,
        type: CashTransactionType.ENTREE,
        category: CashCategory.ENCAISSEMENT_VENTE,
        amount: 6552,
        paymentMethod: PaymentMethod.VIREMENT,
        transactionDate: daysAgo(10),
        note: "Règlement intégral VNT-2026-0001",
        saleId: sale1.id,
        userId: admin.id,
      },
    });

    // Vente 2 : En ligne, confirmée, paiement partiel (créance client)
    const sale2 = await prisma.sale.create({
      data: {
        reference: "VNT-2026-0002",
        channel: SaleChannel.EN_LIGNE,
        status: SaleStatus.CONFIRMEE,
        customerId: clients[1].id,
        purchasePurpose: "Menuiserie & panneaux agencement",
        saleDate: daysAgo(5),
        dueDate: daysAgo(-10),
        subtotal: 2880,
        discountAmount: 0,
        taxRate: 20,
        taxAmount: 576,
        extraFees: 45,
        totalAmount: 3501,
        paidAmount: 1500,
        paymentMethod: PaymentMethod.CARTE,
        stockDeducted: true,
        notes: "Commande passée depuis le site web Light Woods.",
        createdById: admin.id,
        items: {
          create: [
            {
              productId: products[4].id,
              quantity: 40,
              unitPrice: 72,
              discount: 0,
              totalPrice: 2880,
            },
          ],
        },
      },
    });

    await prisma.cashTransaction.create({
      data: {
        reference: "TRS-2026-0002",
        accountId: compteBanque.id,
        type: CashTransactionType.ENTREE,
        category: CashCategory.ENCAISSEMENT_VENTE,
        amount: 1500,
        paymentMethod: PaymentMethod.CARTE,
        transactionDate: daysAgo(5),
        note: "Acompte commande en ligne VNT-2026-0002",
        saleId: sale2.id,
        userId: admin.id,
      },
    });

    // Vente 3 : En ligne, Devis en attente
    await prisma.sale.create({
      data: {
        reference: "DEV-2026-0003",
        channel: SaleChannel.EN_LIGNE,
        status: SaleStatus.DEVIS,
        customerId: clients[3].id,
        purchasePurpose: "Construction extension bois",
        saleDate: daysAgo(1),
        dueDate: daysAgo(-14),
        subtotal: 1939,
        discountAmount: 0,
        taxRate: 20,
        taxAmount: 387.8,
        extraFees: 0,
        totalAmount: 2326.8,
        paidAmount: 0,
        paymentMethod: PaymentMethod.VIREMENT,
        stockDeducted: false,
        notes: "Demande de devis envoyée via le formulaire du site.",
        items: {
          create: [
            {
              productId: products[3].id,
              quantity: 5,
              unitPrice: 229,
              discount: 0,
              totalPrice: 1145,
            },
            {
              productId: products[6].id,
              quantity: 26,
              unitPrice: 29.9,
              discount: 0,
              totalPrice: 777.4,
            },
          ],
        },
      },
    });

    // 8. Achats de démonstration
    const purchase1 = await prisma.purchase.create({
      data: {
        reference: "ACH-2026-0001",
        status: PurchaseStatus.RECUE,
        supplierId: suppliers[0].id,
        orderDate: daysAgo(18),
        dueDate: daysAgo(-12),
        subtotal: 4820,
        extraFees: 250,
        totalAmount: 5070,
        paidAmount: 3000,
        notes: "Réapprovisionnement charpente Sapin & Douglas.",
        createdById: admin.id,
        items: {
          create: [
            {
              productId: products[0].id,
              orderedQty: 100,
              receivedQty: 100,
              unitCost: 28.5,
              totalCost: 2850,
            },
            {
              productId: products[1].id,
              orderedQty: 200,
              receivedQty: 200,
              unitCost: 9.8,
              totalCost: 1960,
            },
          ],
        },
      },
    });

    await prisma.cashTransaction.create({
      data: {
        reference: "TRS-2026-0003",
        accountId: compteBanque.id,
        type: CashTransactionType.SORTIE,
        category: CashCategory.PAIEMENT_FOURNISSEUR,
        amount: 3000,
        paymentMethod: PaymentMethod.VIREMENT,
        transactionDate: daysAgo(14),
        note: "Acompte fournisseur Scierie des Alpes ACH-2026-0001",
        purchaseId: purchase1.id,
        userId: admin.id,
      },
    });

    // Dépense diverse
    await prisma.cashTransaction.create({
      data: {
        reference: "TRS-2026-0004",
        accountId: caissePrincipale.id,
        type: CashTransactionType.SORTIE,
        category: CashCategory.DEPENSE_DIVERSE,
        amount: 420,
        paymentMethod: PaymentMethod.ESPECES,
        transactionDate: daysAgo(3),
        note: "Carburant et entretien chariot élévateur Dépôt Nord",
        userId: admin.id,
      },
    });

    // Mouvements de stock initiaux
    await prisma.stockMovement.createMany({
      data: [
        {
          productId: products[0].id,
          warehouseId: depotNord.id,
          type: StockMovementType.ENTREE,
          quantity: 100,
          previousStock: 165,
          newStock: 265,
          reason: "Réception achat ACH-2026-0001",
          referenceType: "PURCHASE",
          referenceCode: "ACH-2026-0001",
          purchaseId: purchase1.id,
          userId: admin.id,
          createdAt: daysAgo(15),
        },
        {
          productId: products[0].id,
          warehouseId: depotNord.id,
          type: StockMovementType.SORTIE,
          quantity: 80,
          previousStock: 265,
          newStock: 185,
          reason: "Livraison vente VNT-2026-0001",
          referenceType: "SALE",
          referenceCode: "VNT-2026-0001",
          saleId: sale1.id,
          userId: admin.id,
          createdAt: daysAgo(12),
        },
        {
          productId: products[4].id,
          warehouseId: depotSud.id,
          type: StockMovementType.SORTIE,
          quantity: 40,
          previousStock: 135,
          newStock: 95,
          reason: "Confirmation commande en ligne VNT-2026-0002",
          referenceType: "SALE",
          referenceCode: "VNT-2026-0002",
          saleId: sale2.id,
          userId: admin.id,
          createdAt: daysAgo(5),
        },
      ],
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "SEED",
        entityType: "SYSTEM",
        entityId: "init",
        details: "Initialisation des données de démonstration Light Woods",
      },
    });
  }

  console.log("Données de démonstration Light Woods prêtes !");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
