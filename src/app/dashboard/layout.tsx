import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import DashboardShell from "@/components/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/connexion");
  }

  return (
    <DashboardShell
      user={{
        name: session.email === "admin@lightwoods.cd" ? "Light" : session.name,
        email: session.email,
        role: session.role,
      }}
    >
      {children}
    </DashboardShell>
  );
}
