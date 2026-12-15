import "server-only";
import { ZodError } from "zod";
import { AccessError } from "./auth";
import { BusinessError } from "@/features/admin/service";
import { TeamAccessError } from "@/features/team/service";
import { CompanyAccessError } from "@/features/companies/scope";
export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export function failure(error: unknown) {
  if (error instanceof CompanyAccessError)
    return json({ error: error.message }, 403);
  if (error instanceof AccessError)
    return json({ error: error.message }, error.status);
  if (error instanceof TeamAccessError)
    return json({ error: error.message }, error.status);
  if (error instanceof BusinessError)
    return json({ error: error.message }, 409);
  if (error instanceof ZodError)
    return json(
      {
        error: `Revise os campos: ${error.issues[0]?.path.join(".")} — ${error.issues[0]?.message}`,
      },
      400,
    );
  if (error instanceof SyntaxError)
    return json({ error: "Solicitação inválida." }, 400);
  const code = (error as { code?: string })?.code;
  if (code === "23505" || code === "P2002")
    return json(
      {
        error:
          "Este cadastro ou operação já existe. Atualize a página e confira o histórico.",
      },
      409,
    );
  console.error("ERP request failed", { code: code || "internal" });
  return json(
    {
      error:
        "Não foi possível concluir. Tente novamente ou contate o responsável pelo sistema.",
    },
    503,
  );
}
