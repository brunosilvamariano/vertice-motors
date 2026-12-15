import { redirect } from "next/navigation";
import { managementOrigin } from "@/server/integration";
export const dynamic = "force-dynamic";
export default function ManagementLink() {
  redirect(managementOrigin() + "/admin");
}
