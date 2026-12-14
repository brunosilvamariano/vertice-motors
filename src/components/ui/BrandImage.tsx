"use client";
import Image from "next/image";
const local = new Set([
  "chevrolet",
  "volkswagen",
  "fiat",
  "hyundai",
  "jeep",
  "renault",
]);
export function BrandImage({
  id,
  name,
  width,
  height,
}: {
  id: string;
  name: string;
  width: number;
  height: number;
}) {
  return local.has(id) ? (
    <Image src={`/brands/${id}.png`} alt={name} width={width} height={height} />
  ) : (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width,
        maxWidth: "100%",
        minHeight: height,
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      {name || id}
    </span>
  );
}
