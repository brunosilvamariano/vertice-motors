import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { authOptions } from "./auth-options";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getPrisma } from "./prisma";
import type { Member, Role } from "@/features/admin/roles";
import { securityAuditPlugin } from "@/features/security/auth-plugin";
export type { Member } from "@/features/admin/roles";
function createAuth() {
  const options = authOptions(
    prismaAdapter(getPrisma(), { provider: "postgresql", transaction: true }),
  );
  return betterAuth({
    ...options,
    plugins: [...options.plugins, securityAuditPlugin(getPrisma())],
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const member = await getPrisma().erp_members.findUnique({
              where: { user_id: session.userId },
              include: { company: true },
            });
            if (
              !member?.active ||
              (member.role !== "support" && !member.company?.active)
            )
              throw new APIError("UNAUTHORIZED", {
                message:
                  "Não foi possível entrar. Confira seu acesso com o responsável.",
              });
          },
        },
      },
    },
  });
}
let instance: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  return (instance ??= createAuth());
}
export async function getMember(): Promise<Member | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const result = await getPrisma().erp_members.findUnique({
    where: { user_id: session.user.id },
    include: { company: true },
  });
  return result?.active && (result.role === "support" || result.company?.active)
    ? {
        id: session.user.id,
        name: session.user.name,
        role: result.role as Role,
        company: result.company
          ? {
              id: result.company.id,
              name: result.company.name,
              slug: result.company.slug,
              siteUrl:
                (result.company.public_data as { siteUrl?: string }).siteUrl ||
                "",
            }
          : null,
      }
    : null;
}
export class AccessError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function requireMember(
  roles: Member["role"][] = ["owner", "sales", "finance", "support"],
) {
  const member = await getMember();
  if (!member)
    throw new AccessError(401, "Sua sessão expirou. Entre novamente.");
  if (!roles.includes(member.role))
    throw new AccessError(403, "Seu acesso não permite esta operação.");
  return member;
}
export function checkOrigin(request: Request) {
  const expected = process.env.BETTER_AUTH_URL;
  if (!expected || request.headers.get("origin") !== new URL(expected).origin)
    throw new AccessError(403, "Origem da solicitação não autorizada.");
}
