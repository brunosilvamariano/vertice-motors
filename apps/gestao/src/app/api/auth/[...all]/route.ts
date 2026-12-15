import { getAuth } from "@/server/auth";
import { databaseConfigured } from "@/server/db";
import { json } from "@/server/http";
export const runtime = "nodejs";
async function handle(request: Request) {
  if (!databaseConfigured())
    return json({ error: "Acesso administrativo ainda não configurado." }, 503);
  return getAuth().handler(request);
}
export { handle as GET, handle as POST };
