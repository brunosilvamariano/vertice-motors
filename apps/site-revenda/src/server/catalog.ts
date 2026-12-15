import "server-only";
import { getPublicSite } from "./integration";
export async function getCatalog() {
  return (await getPublicSite()).vehicles;
}
