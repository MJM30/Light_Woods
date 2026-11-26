import type { Metadata } from "next";
import "./globals.css";
import AdminShortcut from "@/components/AdminShortcut";

export const metadata: Metadata = {
  title: "Light Woods — Négoce de Bois de Construction & Gestion ERP",
  description:
    "Entreprise professionnelle de vente de bois de construction : charpente, coffrage, menuiserie, panneaux. Commande en ligne et tableau de bord de gestion intégré.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="antialiased min-h-screen bg-[#FAFAF8] text-neutral-900">
        <AdminShortcut />
        {children}
      </body>
    </html>
  );
}
