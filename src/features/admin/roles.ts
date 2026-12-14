export const roleLabels = {
  support: "Administrador de acessos",
  owner: "Proprietário",
  sales: "Vendedor",
  finance: "Financeiro",
};
export type Role = keyof typeof roleLabels;
export type Member = { id: string; name: string; role: Role };
export function canReadFinance(role: Role) {
  return role === "owner" || role === "finance";
}
