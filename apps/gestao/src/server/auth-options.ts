import type { BetterAuthOptions } from "better-auth";
import { twoFactor } from "better-auth/plugins/two-factor";
export function authOptions(database: BetterAuthOptions["database"]) {
  if (
    !process.env.BETTER_AUTH_SECRET ||
    process.env.BETTER_AUTH_SECRET.length < 32
  )
    throw new Error(
      "Configure BETTER_AUTH_SECRET com pelo menos 32 caracteres.",
    );
  if (!process.env.BETTER_AUTH_URL)
    throw new Error(
      "Configure BETTER_AUTH_URL com a URL oficial da aplicação.",
    );
  return {
    appName: "Clarideias Digital",
    plugins: [
      twoFactor({
        issuer: "Clarideias Digital",
        accountLockout: { maxFailedAttempts: 5, durationSeconds: 900 },
      }),
    ],
    database,
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    session: { expiresIn: 60 * 60 * 8, updateAge: 60 * 60 },
    rateLimit: {
      enabled: true,
      storage: "database" as const,
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 300, max: 10 },
        "/two-factor/*": { window: 60, max: 10 },
      },
    },
    advanced: { useSecureCookies: process.env.NODE_ENV === "production" },
  };
}
