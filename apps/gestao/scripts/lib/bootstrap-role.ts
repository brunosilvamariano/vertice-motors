export function parseBootstrapRole(
  value: string,
): "support" | "owner" | undefined {
  const choice = value.trim().toLocaleLowerCase("pt-BR");
  if (
    [
      "1",
      "support",
      "admin",
      "administrador",
      "administrador de acessos",
    ].includes(choice)
  )
    return "support";
  if (["2", "owner", "dono", "proprietário", "proprietario"].includes(choice))
    return "owner";
}

export async function readBootstrapRole(
  ask: () => Promise<string>,
  explain: (message: string) => void,
  initial?: string,
) {
  let choice = initial?.trim() ? initial : await ask();
  for (;;) {
    const role = parseBootstrapRole(choice);
    if (role) return role;
    explain(
      "Opção inválida. Digite somente 1 para administrador de acessos ou 2 para dono. O nome do usuário foi informado na primeira pergunta.",
    );
    choice = await ask();
  }
}
