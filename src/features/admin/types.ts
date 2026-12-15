import type { VehicleInput } from "./domain";
import type { Member } from "./roles";
import type { Customer } from "@/features/customers/validation";
export type AdminVehicle = {
  id: string;
  slug: string;
  internal: { plate?: string; vin?: string; note?: string };
  data: Omit<
    VehicleInput,
    | "id"
    | "revision"
    | "purchase"
    | "status"
    | "published"
    | "price"
    | "slug"
    | "internal"
    | "requestId"
  >;
  price: string;
  status: "preparation" | "available" | "reserved" | "sold" | "returned";
  published: boolean;
  revision: number;
  created_at: string;
  photos: { id: string; position: number }[];
};
export type Operation = {
  customer_id: string | null;
  customer_snapshot: {
    name: string;
    document: string | null;
    phone: string;
    email: string;
    address: Customer["address"];
  } | null;
  id: string;
  kind: "purchase" | "sale" | "expense" | "sale_return" | "purchase_return";
  vehicle_id: string | null;
  parent_id: string | null;
  amount: string;
  party: string;
  category: string;
  date: string;
  note: string;
};
export type Entry = {
  id: string;
  operation_id: string;
  direction: "in" | "out";
  amount: string;
  paid: string;
  due: string;
  cancelled: boolean;
};
export type Payment = {
  id: string;
  entry_id: string;
  amount: string;
  date: string;
  method: string;
  note: string;
  voided: boolean;
  void_reason: string;
};
export type AdminData = {
  member: Member;
  customers: Customer[];
  vehicles: AdminVehicle[];
  operations: Operation[];
  entries: Entry[];
  payments: Payment[];
  settings: { stock_min: number };
  audits: {
    id: string;
    action: string;
    entity_id: string;
    detail: unknown;
    created_at: string;
    name: string;
    target_name?: string;
  }[];
};

export type Tab =
  | "dashboard"
  | "stock"
  | "purchases"
  | "sales"
  | "returns"
  | "finance"
  | "reports"
  | "settings"
  | "team"
  | "security"
  | "account"
  | "companies"
  | "customers";
export type AdminDialog =
  | { type: "customer"; customer?: Customer }
  | { type: "vehicle"; vehicle?: AdminVehicle }
  | { type: "photos"; id: string }
  | { type: "operation"; kind: Operation["kind"] }
  | { type: "payment"; entry: Entry }
  | { type: "void"; id: string };
