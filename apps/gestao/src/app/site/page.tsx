import { redirect, notFound } from "next/navigation";
import { getMember } from "@/server/auth";
export const dynamic = "force-dynamic";
export default async function SiteLink() {
  const member = await getMember();
  if (!member) redirect("/admin/entrar");
  if (member.role === "support") redirect("https://www.clarideias.com.br/");
  // Company address comes from the scoped member, never a visitor query parameter.
  const target =
    member.company?.siteUrl ||
    (process.env.NODE_ENV !== "production"
      ? process.env.SITE_PUBLIC_URL
      : undefined);
  if (!target) notFound();
  const url = new URL(target);
  if (
    url.protocol !== "https:" &&
    !(
      process.env.NODE_ENV !== "production" &&
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname)
    )
  )
    notFound();
  redirect(url.href);
}
