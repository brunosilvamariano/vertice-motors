import "server-only";
import { betterAuth } from "better-auth";
import { headers } from "next/headers";
import { getPool } from "./db";
import { authOptions } from "./auth-options";
export type Member = {
  id: string;
  name: string;
  role: "owner" | "sales" | "finance";
};
function createAuth() {
  return betterAuth(authOptions(getPool()));
}
let instance: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  return (instance ??= createAuth());
}
export async function getMember(): Promise<Member | null> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const result = await getPool().query(
    "SELECT role FROM erp_members WHERE user_id=$1 AND active=true",
    [session.user.id],
  );
  return result.rows[0]
    ? {
        id: session.user.id,
        name: session.user.name,
        role: result.rows[0].role,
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
  roles: Member["role"][] = ["owner", "sales", "finance"],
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
