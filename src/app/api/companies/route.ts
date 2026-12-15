import { requireMember, checkOrigin } from "@/server/auth";
import { getPrisma } from "@/server/prisma";
import { json, failure } from "@/server/http";
import { companiesData, saveCompany } from "@/features/companies/service";
export const runtime = "nodejs";
export async function GET() {
  try {
    return json({
      companies: await companiesData(
        getPrisma(),
        await requireMember(["support"]),
      ),
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const actor = await requireMember(["support"]);
    const text = await request.text();
    if (text.length > 15000)
      return json({ error: "Solicitação muito grande." }, 413);
    return json(await saveCompany(getPrisma(), actor, JSON.parse(text)));
  } catch (e) {
    return failure(e);
  }
}
