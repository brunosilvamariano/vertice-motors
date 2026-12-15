import type { Vehicle } from "@/data/vehicles";
export function vehicleImage(vehicle: Vehicle) {
  return /^(https?:\/\/|\/)/.test(vehicle.image)
    ? vehicle.image
    : `/images/vehicles/${vehicle.image}.webp`;
}
