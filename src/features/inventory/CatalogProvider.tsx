"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Vehicle } from "@/data/vehicles";
const Catalog = createContext<Vehicle[]>([]);
export function CatalogProvider({
  vehicles,
  children,
}: {
  vehicles: Vehicle[];
  children: ReactNode;
}) {
  return <Catalog.Provider value={vehicles}>{children}</Catalog.Provider>;
}
export function useCatalog() {
  const vehicles = useContext(Catalog);
  return {
    vehicles,
    brands: [
      ...new Map(
        vehicles.map((v) => [v.brandId, { id: v.brandId, name: v.brand }]),
      ).values(),
    ],
  };
}
