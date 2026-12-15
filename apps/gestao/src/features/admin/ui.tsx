import { CarFront } from "lucide-react";
import type { AdminVehicle } from "./types";
import styles from "./Admin.module.css";
export const dateLabel = (date: string) =>
  date.slice(0, 10).split("-").reverse().join("/");
export const vehicleName = (vehicle?: AdminVehicle) =>
  vehicle
    ? `${vehicle.data.brand} ${vehicle.data.model} ${vehicle.data.year}`
    : "Despesa da empresa";
export function Metric({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: typeof CarFront;
}) {
  return (
    <div
      className={`${styles.metric} ${typeof value === "string" && value.startsWith("R$") ? styles.moneyMetric : ""}`}
    >
      <span>
        {label}
        <Icon size={18} strokeWidth={1.6} />
      </span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

export function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className={styles.empty}>
      <CarFront size={32} strokeWidth={1.3} />
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}
