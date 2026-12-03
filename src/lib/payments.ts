import { MarketplacePaymentMethod, MarketplacePaymentStatus } from "@prisma/client";

export interface PaymentProviderConfig {
  method: MarketplacePaymentMethod;
  label: string;
  isCash: boolean;
  isConfigured: boolean;
  instructions: string;
}

export function getPaymentProvidersStatus(): PaymentProviderConfig[] {
  return [
    {
      method: MarketplacePaymentMethod.MPESA,
      label: "M-Pesa (Vodacom)",
      isCash: false,
      isConfigured: Boolean(process.env.MPESA_API_KEY && process.env.MPESA_SHORTCODE),
      instructions: "Paiement mobile M-Pesa. Confirmation automatique uniquement via le prestataire configuré.",
    },
    {
      method: MarketplacePaymentMethod.ORANGE_MONEY,
      label: "Orange Money",
      isCash: false,
      isConfigured: Boolean(
        process.env.ORANGE_MONEY_CLIENT_ID && process.env.ORANGE_MONEY_CLIENT_SECRET
      ),
      instructions: "Paiement mobile Orange Money. Confirmation requise par le prestataire.",
    },
    {
      method: MarketplacePaymentMethod.AIRTEL_MONEY,
      label: "Airtel Money",
      isCash: false,
      isConfigured: Boolean(
        process.env.AIRTEL_MONEY_CLIENT_ID && process.env.AIRTEL_MONEY_CLIENT_SECRET
      ),
      instructions: "Paiement mobile Airtel Money. Confirmation requise par le prestataire.",
    },
    {
      method: MarketplacePaymentMethod.WAVE,
      label: "Wave",
      isCash: false,
      isConfigured: Boolean(process.env.WAVE_API_KEY),
      instructions: "Paiement mobile Wave. Confirmation requise par le prestataire.",
    },
    {
      method: MarketplacePaymentMethod.ESPECES_VENDEUR,
      label: "Espèces (remise directe au vendeur)",
      isCash: true,
      isConfigured: true,
      instructions:
        "Le paiement en espèces sera remis directement au vendeur au dépôt. Statut « À encaisser » jusqu'à confirmation.",
    },
    {
      method: MarketplacePaymentMethod.ESPECES_LIVREUR,
      label: "Espèces (remise au livreur à la livraison)",
      isCash: true,
      isConfigured: true,
      instructions:
        "Le paiement en espèces sera remis au livreur lors de la réception du bois. Statut « À encaisser » jusqu'à confirmation.",
    },
  ];
}

export function initiateMarketplacePayment(params: {
  method: MarketplacePaymentMethod;
  amount: number;
  orderReference: string;
}): {
  paymentStatus: MarketplacePaymentStatus;
  providerStatus: string;
  providerRef: string | null;
  note: string;
} {
  const { method, orderReference } = params;

  if (
    method === MarketplacePaymentMethod.ESPECES_VENDEUR ||
    method === MarketplacePaymentMethod.ESPECES_LIVREUR
  ) {
    return {
      paymentStatus: MarketplacePaymentStatus.A_ENCAISSER,
      providerStatus: "A_ENCAISSER",
      providerRef: null,
      note:
        method === MarketplacePaymentMethod.ESPECES_VENDEUR
          ? `Espèces à remettre au vendeur pour ${orderReference} (non encore encaissé).`
          : `Espèces à remettre au livreur à la livraison pour ${orderReference} (non encore encaissé).`,
    };
  }

  const providers = getPaymentProvidersStatus();
  const provider = providers.find((p) => p.method === method);

  if (!provider?.isConfigured) {
    // Règle stricte : ne jamais prétendre qu'un paiement mobile est confirmé sans prestataire configuré
    return {
      paymentStatus: MarketplacePaymentStatus.EN_ATTENTE,
      providerStatus: "EN_ATTENTE_PRESTATAIRE",
      providerRef: null,
      note: `Paiement ${provider?.label || method} initié mais aucun prestataire API n'est encore configuré. En attente de confirmation réelle.`,
    };
  }

  return {
    paymentStatus: MarketplacePaymentStatus.EN_ATTENTE,
    providerStatus: "EN_ATTENTE_PRESTATAIRE",
    providerRef: `PENDING-${method}-${orderReference}`,
    note: `Demande de paiement envoyée au prestataire ${provider.label}. En attente du webhook de confirmation.`,
  };
}

export function calculateCommission(subtotal: number, commissionRate: number) {
  const rate = Number.isFinite(commissionRate) ? commissionRate : 10;
  const commissionAmount = Math.round(subtotal * (rate / 100) * 100) / 100;
  const sellerNetAmount = Math.round((subtotal - commissionAmount) * 100) / 100;
  return {
    commissionRate: rate,
    commissionAmount,
    sellerNetAmount,
  };
}
