import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
export const metadata: Metadata = {
  title: { absolute: "Clarideias Digital | Gestão de Revendas" },
  robots: { index: false, follow: false },
  icons: { icon: "/brands/clarideias.png" },
};
export const dynamic = "force-dynamic";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const host = (await headers()).get("host");
  if (
    process.env.BETTER_AUTH_URL &&
    host &&
    host.toLowerCase() !==
      new URL(process.env.BETTER_AUTH_URL).host.toLowerCase()
  )
    redirect(`${new URL(process.env.BETTER_AUTH_URL).origin}/admin`);
  return children;
}
