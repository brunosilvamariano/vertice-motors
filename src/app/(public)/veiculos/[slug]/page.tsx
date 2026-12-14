import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/server/catalog";
import { VehicleDetail } from "@/features/vehicle/VehicleDetail";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const v = (await getCatalog()).find((v) => v.slug === slug);
  return {
    title: v ? `${v.brand} ${v.model} ${v.year}` : "Veículo não encontrado",
    description: v
      ? `Conheça o ${v.brand} ${v.model} ${v.year}. Veja os detalhes e fale com a Vértice Motors.`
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
