export function formatCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatNumber(value: number | string | null | undefined, decimals = 2): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrateur",
  GESTIONNAIRE: "Gestionnaire",
  CAISSIER: "Caissier",
  LECTEUR: "Lecteur",
};

export const CUSTOMER_TYPE_LABELS: Record<string, string> = {
  PARTICULIER: "Particulier",
  ENTREPRISE: "Entreprise",
  REVENDEUR: "Revendeur",
  CONSTRUCTEUR: "Constructeur",
  AUTRE: "Autre",
};

export const UNIT_LABELS: Record<string, string> = {
  PIECE: "Pièce",
  M3: "m³",
  ML: "mètre linéaire",
  M2: "m²",
  PAQUET: "Paquet",
  LOT: "Lot",
};

export const CONDITION_LABELS: Record<string, string> = {
  SEC: "Sec",
  VERT: "Vert",
  TRAITE: "Traité autoclave",
  RABOTE: "Raboté",
  BRUT: "Brut de sciage",
};

export const SALE_STATUS_LABELS: Record<string, string> = {
  DEVIS: "Devis",
  CONFIRMEE: "Confirmée",
  LIVREE: "Livrée",
  ANNULEE: "Annulée",
};

export const SALE_CHANNEL_LABELS: Record<string, string> = {
  PHYSIQUE: "En magasin",
  EN_LIGNE: "En ligne",
};

export const PURCHASE_STATUS_LABELS: Record<string, string> = {
  BROUILLON: "Brouillon",
  COMMANDEE: "Commandée",
  PARTIELLEMENT_RECUE: "Partiellement reçue",
  RECUE: "Reçue",
  ANNULEE: "Annulée",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  ESPECES: "Espèces",
  VIREMENT: "Virement bancaire",
  CHEQUE: "Chèque",
  CARTE: "Carte bancaire",
  MOBILE_MONEY: "Mobile Money",
};

export const CASH_CATEGORY_LABELS: Record<string, string> = {
  ENCAISSEMENT_VENTE: "Encaissement vente",
  PAIEMENT_FOURNISSEUR: "Paiement fournisseur",
  DEPENSE_DIVERSE: "Dépense diverse",
  REMBOURSEMENT: "Remboursement",
  AJUSTEMENT: "Ajustement",
};

export function generateReference(prefix: string): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? "");
    if (str.includes(";") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    "\uFEFF" +
    [headers.map(escapeCell).join(";"), ...rows.map((r) => r.map(escapeCell).join(";"))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
