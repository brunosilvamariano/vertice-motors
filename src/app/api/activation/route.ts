import { createHash } from "node:crypto";
import { z } from "zod";
import { checkOrigin } from "@/server/auth";
import { getPrisma } from "@/server/prisma";
import { failure, json } from "@/server/http";
import { acceptInvitation, inspectInvitation } from "@/features/team/service";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const text = await request.text();
    if (text.length > 2000)
      return json({ error: "Solicitação inválida." }, 413);
    const input = z
      .object({
        action: z.enum(["inspect", "accept"]),
        token: z.string().regex(/^[a-f0-9]{64}$/),
        password: z.string().max(128).optional(),
      })
      .parse(JSON.parse(text));
    const prisma = getPrisma();
    const person = await inspectInvitation(prisma, input.token);
    const key = createHash("sha256").update(input.token).digest("hex");
    const rate = await prisma.$queryRaw<
      { count: number }[]
    >`INSERT INTO erp_activation_limits(key,count) VALUES(${key},1) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN erp_activation_limits.window_start<now()-interval '15 minutes' THEN 1 ELSE erp_activation_limits.count+1 END,window_start=CASE WHEN erp_activation_limits.window_start<now()-interval '15 minutes' THEN now() ELSE erp_activation_limits.window_start END RETURNING count`;
    if (rate[0].count > 20)
      return json(
        { error: "Muitas tentativas. Aguarde 15 minutos e tente novamente." },
        429,
      );
    await prisma.$executeRaw`DELETE FROM erp_activation_limits WHERE window_start<now()-interval '1 day'`;
    return json(
      input.action === "accept"
        ? await acceptInvitation(prisma, input)
        : person,
    );
  } catch (error) {
    return failure(error);
  }
}
