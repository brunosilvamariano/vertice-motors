import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/server/catalog";
import { VehicleDetail } from "@/features/vehicle/VehicleDetail";
import { getPublicCompany } from "@/server/public-company";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const v = (await getCatalog()).find((v) => v.slug === slug);
  const company = await getPublicCompany();
  return {
    title: v ? `${v.brand} ${v.model} ${v.year}` : "Veículo não encontrado",
    description: v
      ? `Conheça o ${v.brand} ${v.model} ${v.year}. Veja os detalhes e fale com a ${company.name}.`
      : undefined,
  };
}
export default async function VehiclePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const v = (await getCatalog()).find((v) => v.slug === slug);
  if (!v) notFound();
  return (
    <main id="conteudo">
      <VehicleDetail vehicle={v} />
    </main>
  );
}
