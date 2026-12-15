import "server-only";
import { getPublicSite } from "./integration";
export async function getPublicCompany() {
  return (await getPublicSite()).company;
}
