import type { Vehicle } from "@/data/vehicles";
export function vehicleImage(vehicle: Vehicle) {
  return vehicle.image.startsWith("/")
    ? vehicle.image
    : `/images/vehicles/${vehicle.image}.webp`;
}
