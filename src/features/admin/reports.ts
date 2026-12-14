import type { AdminData } from "./types";
export function report(data: AdminData, from: string, to: string) {
  const inPeriod = (date: string) => date >= from && date <= to;
  const activeSales = data.operations.filter(
    (o) =>
      o.kind === "sale" &&
      inPeriod(o.date) &&
      !data.operations.some((r) => r.parent_id === o.id),
  );
  const costs = (id: string) =>
    data.operations
      .filter(
        (o) =>
          o.vehicle_id === id &&
          (o.kind === "purchase" || o.kind === "expense"),
      )
      .reduce((sum, o) => sum + Number(o.amount), 0);
  const margins = activeSales.map((o) => ({
    operation: o,
    cost: costs(o.vehicle_id!),
    margin: Number(o.amount) - costs(o.vehicle_id!),
  }));
  const cash = data.payments
    .filter((p) => !p.voided && inPeriod(p.date))
    .reduce(
      (acc, p) => {
        const entry = data.entries.find((e) => e.id === p.entry_id);
        if (entry) acc[entry.direction] += Number(p.amount);
        return acc;
      },
      { in: 0, out: 0 },
    );
  const pending = data.entries.filter(
    (e) => !e.cancelled && Number(e.amount) > Number(e.paid),
  );
  const stock = data.vehicles.filter(
    (v) => !["sold", "returned"].includes(v.status),
  );
  return {
    activeSales,
    margins,
    cash,
    pending,
    stock,
    stockCost: stock.reduce((sum, v) => sum + costs(v.id), 0),
    margin: margins.reduce((s, m) => s + m.margin, 0),
    overhead: data.operations
      .filter((o) => o.kind === "expense" && !o.vehicle_id && inPeriod(o.date))
      .reduce((s, o) => s + Number(o.amount), 0),
  };
}
export function csv(rows: (string | number)[][]) {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((value) => {
            let s = String(value);
            if (/^[=+@\-\s]/.test(s)) s = "'" + s;
            return '"' + s.replaceAll('"', '""') + '"';
          })
          .join(";"),
      )
      .join("\r\n")
  );
}
