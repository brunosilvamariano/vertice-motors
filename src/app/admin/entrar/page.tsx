import { redirect } from "next/navigation";
import { Login } from "@/features/admin/Login";
import { databaseConfigured } from "@/server/db";
import { getMember } from "@/server/auth";
export default async function LoginPage() {
  const configured =
    databaseConfigured() &&
    Boolean(process.env.BETTER_AUTH_SECRET) &&
    Boolean(process.env.BETTER_AUTH_URL);
  if (configured && (await getMember())) redirect("/admin");
  return <Login configured={configured} />;
}
