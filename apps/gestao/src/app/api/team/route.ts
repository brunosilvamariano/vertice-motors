import { checkOrigin, requireMember } from "@/server/auth";
import { getPrisma } from "@/server/prisma";
import { failure, json } from "@/server/http";
import {
  inviteMember,
  manageInvitation,
  teamData,
  updateMember,
} from "@/features/team/service";
export const runtime = "nodejs";
export async function GET() {
  try {
    return json(
      await teamData(getPrisma(), await requireMember(["owner", "support"])),
    );
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const actor = await requireMember(["owner", "support"]);
    const text = await request.text();
    if (text.length > 10000)
      return json({ error: "Solicitação muito grande." }, 413);
    const input = JSON.parse(text),
      prisma = getPrisma();
    const result =
      input.action === "invite"
        ? await inviteMember(prisma, actor, input)
        : input.action === "member"
          ? await updateMember(prisma, actor, input)
          : await manageInvitation(prisma, actor, input);
    const token = "token" in result ? result.token : undefined;
    return json({
      ...result,
      ...(token
        ? {
            activationUrl: `${process.env.BETTER_AUTH_URL}/admin/ativar#token=${token}`,
          }
        : {}),
    });
  } catch (error) {
    return failure(error);
  }
}
