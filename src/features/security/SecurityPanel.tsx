import type { AdminData } from "@/features/admin/types";
import styles from "@/features/admin/Admin.module.css";
const labels: Record<string, string> = {
  "company.created": "Revenda cadastrada na plataforma",
  "company.updated": "Configuração da revenda atualizada",
  "team.bootstrap_completed": "Acesso inicial criado pelo terminal",
  "team.bootstrap_invited": "Convite inicial preparado",
  "member.provisioned": "Acesso preparado pelo terminal",
  "team.invite_requested": "Convite solicitado ao proprietário",
  "team.invited": "Funcionário convidado pelo proprietário",
  "team.invite_approve": "Convite aprovado pelo proprietário",
  "team.invite_reissue": "Link de ativação renovado",
  "team.invite_revoke": "Convite revogado pelo administrador",
  "team.member_updated": "Situação de acesso atualizada",
  "team.invite_accepted": "Conta ativada pelo titular",
  "security.signed_in": "Autenticação concluída",
  "security.sign_in_failed": "Tentativa de entrada recusada",
  "security.signed_out": "Sessão encerrada",
  "security.two_factor_enabled": "Autenticador confirmado",
  "security.two_factor_disabled": "Autenticação em duas etapas desativada",
  "security.backup_codes_renewed": "Códigos de recuperação renovados",
};
export function SecurityPanel({ data }: { data: AdminData }) {
  return (
    <section className={styles.panel}>
      <h2>Histórico de acessos e segurança</h2>
      <p className={styles.help}>
        Exclusivo da administração de acessos. Este relatório não contém
        valores, dados de clientes nem negociações da revenda.
      </p>
      {data.audits.length ? (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Quando</th>
                <th>Responsável / conta</th>
                <th>Evento</th>
                <th>Conta / convite afetado</th>
              </tr>
            </thead>
            <tbody>
              {data.audits.map((event) => (
                <tr key={event.id}>
                  <td>
                    {new Intl.DateTimeFormat("pt-BR", {
                      timeZone: "America/Sao_Paulo",
                      dateStyle: "short",
                      timeStyle: "short",
                    }).format(new Date(event.created_at))}
                  </td>
                  <td>{event.name}</td>
                  <td>{labels[event.action] || "Alteração de acesso"}</td>
                  <td>
                    {event.target_name || "Cadastro de acesso"}
                    <small className={styles.help} style={{ display: "block" }}>
                      {event.entity_id}
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Nenhum evento registrado.</p>
      )}
      <p className={styles.help}>
        Últimos 100 eventos. O histórico completo permanece no banco. Tentativas
        recusadas são associadas apenas a contas cadastradas; senhas, códigos e
        chaves não são registrados neste relatório.
      </p>
    </section>
  );
}
