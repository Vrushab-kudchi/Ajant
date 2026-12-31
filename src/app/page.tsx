import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listAccessibleDocuments } from "@/lib/documents-service";
import { DashboardClient } from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const initialDocuments = await listAccessibleDocuments(user.id, { filter: "all" });
  return <DashboardClient user={user} initialDocuments={initialDocuments} />;
}
