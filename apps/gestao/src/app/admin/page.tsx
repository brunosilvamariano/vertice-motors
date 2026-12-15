import { redirect } from "next/navigation";
import { databaseConfigured } from "@/server/db";
import { getMember } from "@/server/auth";
import { adminData } from "@/server/admin-data";
import { Admin } from "@/features/admin/Admin";
import type { AdminData } from "@/features/admin/types";
export default async function AdminPage() {
  if (!databaseConfigured()) redirect("/admin/entrar");
  const member = await getMember();
  if (!member) redirect("/admin/entrar");
  const data = JSON.parse(JSON.stringify(await adminData(member))) as AdminData;
  return <Admin initial={data} />;
}
