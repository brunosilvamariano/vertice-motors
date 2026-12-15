import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import type { PrismaClient } from "@/generated/prisma/client";
import { securityEvent } from "./audit";

// Deve vir depois do plugin de 2FA: senha validada ainda não é uma entrada concluída.
export function securityAuditPlugin(prisma: PrismaClient): BetterAuthPlugin {
  return {
    id: "erp-security-audit",
    hooks: {
      before: [
        {
          matcher: (ctx) => ctx.path === "/sign-out",
          handler: createAuthMiddleware(async (ctx) => {
            await getSessionFromCtx(ctx);
          }),
        },
      ],
      after: [
        {
          matcher: () => true,
          handler: createAuthMiddleware(async (ctx) => {
            const result = ctx.context.returned;
            if (result instanceof APIError) {
              if (
                ctx.path === "/sign-in/email" &&
                typeof ctx.body?.email === "string"
              ) {
                const user = await prisma.user.findUnique({
                  where: { email: ctx.body.email.trim().toLowerCase() },
                  select: { id: true },
                });
                if (user)
                  await securityEvent(
                    prisma,
                    user.id,
                    "security.sign_in_failed",
                  );
              }
              return;
            }
            if (ctx.context.newSession)
              await securityEvent(
                prisma,
                ctx.context.newSession.user.id,
                "security.signed_in",
              );
            const actions: Record<string, string> = {
              "/sign-out": "security.signed_out",
              "/two-factor/disable": "security.two_factor_disabled",
              "/two-factor/generate-backup-codes":
                "security.backup_codes_renewed",
            };
            if (actions[ctx.path] && ctx.context.session)
              await securityEvent(
                prisma,
                ctx.context.session.user.id,
                actions[ctx.path],
              );
            if (
              ctx.path === "/two-factor/verify-totp" &&
              ctx.context.session &&
              !ctx.context.session.user.twoFactorEnabled
            )
              await securityEvent(
                prisma,
                ctx.context.session.user.id,
                "security.two_factor_enabled",
              );
          }),
        },
      ],
    },
  };
}
