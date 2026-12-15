"use client";
import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  CarFront,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  LockKeyhole,
  Menu,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Wallet,
  X,
  Users,
  ContactRound,
  Building2,
} from "lucide-react";
import { kinds, money, today } from "./domain";
import { csv, report } from "./reports";
import type { AdminData, Operation, Tab, AdminDialog } from "./types";
import {
  Modal,
  OperationForm,
  PaymentForm,
  Photos,
  VehicleForm,
  VoidPaymentForm,
} from "./Forms";
import { dateLabel, vehicleName, Empty } from "./ui";
import { DashboardPanel } from "./modules/DashboardPanel";
import { StockPanel } from "./modules/StockPanel";
import { OperationsPanel } from "./modules/OperationsPanel";
import { FinancePanel } from "./modules/FinancePanel";
import { ReportsPanel } from "./modules/ReportsPanel";
import { SettingsPanel } from "./modules/SettingsPanel";
import { ManagementLogo } from "@/components/ui/ManagementLogo";
import { canReadFinance, roleLabels } from "./roles";
import { TeamPanel } from "@/features/team/TeamPanel";
import { CustomersPanel } from "@/features/customers/CustomersPanel";
import { CustomerForm } from "@/features/customers/CustomerForm";
import { SecurityPanel } from "@/features/security/SecurityPanel";
import { AccountSecurity } from "@/features/security/AccountSecurity";
import { CompaniesPanel } from "@/features/companies/CompaniesPanel";
import styles from "./Admin.module.css";
const tabs = [
  { id: "companies", label: "Revendas", icon: Building2 },
  { id: "dashboard", label: "Visão geral", icon: LayoutDashboard },
  { id: "stock", label: "Veículos e estoque", icon: CarFront },
  { id: "customers", label: "Clientes", icon: ContactRound },
  { id: "purchases", label: "Compras", icon: ShoppingBag },
  { id: "sales", label: "Vendas", icon: Receipt },
  { id: "returns", label: "Devoluções", icon: RotateCcw },
  { id: "finance", label: "Financeiro", icon: Wallet },
  { id: "reports", label: "Relatórios", icon: BarChart3 },
  { id: "team", label: "Equipe e permissões", icon: Users },
  { id: "security", label: "Acessos e segurança", icon: ShieldCheck },
  { id: "account", label: "Segurança da minha conta", icon: LockKeyhole },
  { id: "settings", label: "Administração", icon: Settings2 },
] as const;
export function Admin({ initial }: { initial: AdminData }) {
  const [data, setData] = useState(initial),
    [tab, setTab] = useState<Tab>(
      initial.member.role === "support" ? "companies" : "dashboard",
    ),
    [menu, setMenu] = useState(false),
    [dialog, setDialog] = useState<AdminDialog | null>(null),
    [notice, setNotice] = useState(""),
    [error, setError] = useState("");
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState(""),
    [page, setPage] = useState(1),
    [direction, setDirection] = useState(""),
    [entryStatus, setEntryStatus] = useState("pending");
  const [from, setFrom] = useState(today().slice(0, 7) + "-01"),
    [to, setTo] = useState(today()),
    [stockMin, setStockMin] = useState(data.settings.stock_min);
  const financial = canReadFinance(data.member.role),
    owner = data.member.role === "owner",
    editStock = ["owner", "sales"].includes(data.member.role);
  const stats = useMemo(() => report(data, from, to), [data, from, to]);
  const available = data.vehicles.filter(
    (v) => v.status === "available",
  ).length;
  async function refresh() {
    const response = await fetch("/api/admin/data", { cache: "no-store" });
    if (response.status === 401) {
      window.location.assign("/admin/entrar");
      throw new Error("Entre novamente.");
    }
    const next = await response.json();
    if (!response.ok) throw new Error(next.error);
    setData(next);
    return next as AdminData;
  }
  useEffect(() => {
    if (dialog) return;
    let running = false;
    async function update() {
      if (document.visibilityState !== "visible" || running) return;
      running = true;
      try {
        await refresh();
      } catch {
        setError(
          "Não foi possível atualizar os dados. Confira a conexão e tente novamente.",
        );
      } finally {
        running = false;
      }
    }
    const timer = window.setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [dialog]);
  async function save(resource: string, body: unknown) {
    setError("");
    const response = await fetch(`/api/admin/${resource}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "Não foi possível concluir.");
    const next = await refresh();
    setNotice("Registro salvo. Os dados foram atualizados.");
    return { result, next };
  }
  function navigate(next: Tab) {
    setTab(next);
    setMenu(false);
    setQuery("");
    setPage(1);
    setError("");
    setNotice("");
  }
  async function logout() {
    try {
      const response = await fetch("/api/auth/sign-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!response.ok) throw new Error();
      window.location.assign("/admin/entrar");
    } catch {
      setError("Não foi possível encerrar a sessão. Tente novamente.");
    }
  }
  function download(rows: (string | number)[][]) {
    const url = URL.createObjectURL(
      new Blob([csv(rows)], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${data.member.company?.slug || "clarideias"}-${tab}-${today()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
  const vehicles = data.vehicles.filter(
    (v) =>
      (!status || v.status === status) &&
      `${vehicleName(v)} ${v.id} ${v.internal.plate || ""} ${v.internal.vin || ""}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const operationKind =
    tab === "purchases" ? "purchase" : tab === "sales" ? "sale" : null;
  const operations = data.operations.filter(
    (o) =>
      (operationKind
        ? o.kind === operationKind
        : tab === "returns"
          ? o.kind.endsWith("_return")
          : true) &&
      `${o.party} ${vehicleName(data.vehicles.find((v) => v.id === o.vehicle_id))}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const accounts = data.entries.filter((e) => {
    const op = data.operations.find((o) => o.id === e.operation_id);
    const pending = !e.cancelled && Number(e.amount) > Number(e.paid);
    return (
      (!direction || e.direction === direction) &&
      (entryStatus === "all" ||
        (entryStatus === "pending" && pending) ||
        (entryStatus === "paid" && !e.cancelled && !pending) ||
        (entryStatus === "cancelled" && e.cancelled)) &&
      `${op?.party} ${op?.note}`.toLowerCase().includes(query.toLowerCase())
    );
  });
  function renderOperations(items: Operation[]) {
    return items.length ? (
      <div className={styles.tableWrap}>
        <table className={`${styles.table} ${styles.operationsTable}`}>
          <thead>
            <tr>
              <th>Operação</th>
              <th>Cliente / fornecedor</th>
              <th>Veículo</th>
              <th>Valor</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {items.slice((page - 1) * 30, page * 30).map((o) => (
              <tr key={o.id}>
                <td>
                  <strong>{kinds[o.kind]}</strong>
                  <small>
                    {dateLabel(o.date)} · {o.id.slice(0, 8)}
                  </small>
                </td>
                <td>
                  <strong>{o.party}</strong>
                  <small title={o.note}>{o.note.slice(0, 65)}</small>
                </td>
                <td>
                  {vehicleName(
                    data.vehicles.find((v) => v.id === o.vehicle_id),
                  )}
                </td>
                <td className={styles.amount}>{money(o.amount)}</td>
                <td>
                  <span className={styles.badge}>
                    {data.operations.some((r) => r.parent_id === o.id)
                      ? "Devolvida"
                      : o.kind.endsWith("_return")
                        ? "Devolução integral"
                        : "Registrada"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <Empty
        title="Nenhuma operação registrada"
        text="Os registros aparecerão aqui conforme a equipe alimentar o sistema."
      />
    );
  }
  const pager = (count: number) => (
    <div className={styles.pagination}>
      <span className={styles.subtle}>
        {count} registros · página {page} de{" "}
        {Math.max(1, Math.ceil(count / 30))}
      </span>
      <button
        className={styles.smallButton}
        disabled={page === 1}
        onClick={() => setPage(page - 1)}
      >
        Anterior
      </button>
      <button
        className={styles.smallButton}
        disabled={page * 30 >= count}
        onClick={() => setPage(page + 1)}
      >
        Próxima
      </button>
    </div>
  );
  const period = (
    <div className={styles.filters}>
      <label>
        De
        <input
          aria-label="Início do período"
          type="date"
          value={from}
          max={to}
          onChange={(e) => setFrom(e.target.value)}
        />
      </label>
      <label>
        Até
        <input
          aria-label="Fim do período"
          type="date"
          value={to}
          min={from}
          onChange={(e) => setTo(e.target.value)}
        />
      </label>
    </div>
  );
  return (
    <div className={styles.app}>
      <aside className={`${styles.sidebar} ${menu ? styles.open : ""}`}>
        <a className={styles.wordmark} href="/admin">
          <ManagementLogo />
        </a>
        <nav aria-label="Módulos de gestão">
          {tabs
            .filter(
              (t) =>
                t.id === "account" ||
                (data.member.role === "support"
                  ? ["companies", "team", "security"].includes(t.id)
                  : ["companies", "security"].includes(t.id)
                    ? false
                    : t.id === "team"
                      ? owner
                      : financial ||
                        ["dashboard", "stock", "sales", "customers"].includes(
                          t.id,
                        )),
            )
            .filter((t) => t.id !== "settings" || owner)
            .map((t) => (
              <button
                key={t.id}
                className={`${styles.navButton} ${tab === t.id ? styles.active : ""}`}
                aria-current={tab === t.id ? "page" : undefined}
                onClick={() => navigate(t.id)}
              >
                <t.icon size={19} strokeWidth={1.6} />
                {t.label}
              </button>
            ))}
        </nav>
        <div className={styles.sidebarFoot}>
          <div>
            <strong>{data.member.name}</strong>
            {roleLabels[data.member.role]}
          </div>
          <button onClick={logout}>
            <LogOut size={16} />
            Sair com segurança
          </button>
        </div>
      </aside>
      <main className={styles.main} id="conteudo">
        <header className={styles.topbar}>
          <button
            className={styles.mobileToggle}
            aria-label={menu ? "Fechar navegação" : "Abrir navegação"}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          <span>
            <ShieldCheck size={16} />
            {data.member.company?.name ||
              "Clarideias · administração da plataforma"}
          </span>
          <button
            className={styles.smallButton}
            onClick={async () => {
              try {
                await refresh();
                setError("");
                setNotice("Dados atualizados.");
              } catch {
                setError("Falha ao atualizar. Confira sua conexão.");
              }
            }}
          >
            <RefreshCw size={14} />
            Atualizar
          </button>
          <a
            href={
              data.member.role === "support"
                ? "https://www.clarideias.com.br/"
                : data.member.company?.siteUrl || "/site"
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            {data.member.role === "support" ? "Clarideias" : "Ver site"}
            <ExternalLink size={14} />
          </a>
        </header>
        <div className={styles.heading}>
          <div>
            <p className={styles.kicker}>
              CLARIDEIAS DIGITAL / GESTÃO
              {data.member.company ? ` / ${data.member.company.name}` : ""}
            </p>
            <h1>{tabs.find((t) => t.id === tab)?.label}</h1>
            <p>
              {
                {
                  team: "Convites, permissões e acessos individuais da sua equipe.",
                  security:
                    "Relatório técnico exclusivo da administração de acessos.",
                  account:
                    "Autenticação em duas etapas e recuperação da sua conta.",
                  companies:
                    "Configuração das revendas e integração de seus sites.",
                  customers: "Cadastros, contatos e histórico de negociações.",
                  dashboard:
                    "Uma visão clara dos veículos e dos próximos compromissos.",
                  stock: "Cada veículo, cada detalhe e seu lugar no estoque.",
                  purchases:
                    "Aquisições e custos de entrada, organizados por veículo.",
                  sales:
                    "Negociações registradas, com seus valores e condições.",
                  returns:
                    "Devoluções integrais vinculadas à operação original.",
                  finance:
                    "Contas, pagamentos e recebimentos registrados pela equipe.",
                  reports: "Resultados com critérios de cálculo explícitos.",
                  settings: "Parâmetros da operação e histórico de alterações.",
                }[tab]
              }
            </p>
          </div>
          {tab === "stock" && editStock && (
            <button
              className={styles.primary}
              onClick={() => setDialog({ type: "vehicle" })}
            >
              <Plus size={17} />
              Cadastrar veículo
            </button>
          )}
          {tab === "sales" && (
            <button
              className={styles.primary}
              onClick={() => setDialog({ type: "operation", kind: "sale" })}
            >
              <Plus size={17} />
              Registrar venda
            </button>
          )}
          {tab === "purchases" && owner && (
            <button
              className={styles.primary}
              onClick={() => setDialog({ type: "vehicle" })}
            >
              <Plus size={17} />
              Comprar / cadastrar veículo
            </button>
          )}
          {tab === "finance" && (
            <button
              className={styles.primary}
              onClick={() => setDialog({ type: "operation", kind: "expense" })}
            >
              <Plus size={17} />
              Lançar despesa
            </button>
          )}
        </div>
        {notice && (
          <p className={styles.success} role="status">
            {notice}
          </p>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {tab === "team" && <TeamPanel member={data.member} />}
        {tab === "companies" && data.member.role === "support" && (
          <CompaniesPanel />
        )}
        {tab === "security" && data.member.role === "support" && (
          <SecurityPanel data={data} />
        )}
        {tab === "account" && <AccountSecurity />}
        {tab === "customers" && (
          <CustomersPanel
            data={data}
            onEdit={(customer) => setDialog({ type: "customer", customer })}
          />
        )}
        {tab === "dashboard" && (
          <DashboardPanel
            available={available}
            data={data}
            financial={financial}
            period={period}
            stats={stats}
            editStock={editStock}
            navigate={navigate}
          />
        )}
        {tab === "stock" && (
          <StockPanel
            vehicles={vehicles}
            query={query}
            status={status}
            page={page}
            setQuery={setQuery}
            setStatus={setStatus}
            setPage={setPage}
            editStock={editStock}
            setDialog={setDialog}
            pager={pager}
          />
        )}
        {["purchases", "sales", "returns"].includes(tab) && (
          <OperationsPanel
            tab={tab}
            setDialog={setDialog}
            query={query}
            setQuery={setQuery}
            setPage={setPage}
            download={download}
            operations={operations}
            data={data}
            renderOperations={renderOperations}
            pager={pager}
          />
        )}
        {tab === "finance" && (
          <FinancePanel
            stats={stats}
            data={data}
            query={query}
            setQuery={setQuery}
            setPage={setPage}
            direction={direction}
            setDirection={setDirection}
            entryStatus={entryStatus}
            setEntryStatus={setEntryStatus}
            accounts={accounts}
            page={page}
            setDialog={setDialog}
            pager={pager}
          />
        )}
        {tab === "reports" && (
          <ReportsPanel
            period={period}
            stats={stats}
            download={download}
            data={data}
          />
        )}
        {tab === "settings" && (
          <SettingsPanel
            stockMin={stockMin}
            setStockMin={setStockMin}
            save={save}
            setError={setError}
            data={data}
          />
        )}
      </main>
      {dialog && (
        <Modal
          title={
            dialog.type === "customer"
              ? dialog.customer
                ? "Editar cliente"
                : "Cadastrar cliente"
              : dialog.type === "vehicle"
                ? dialog.vehicle
                  ? "Editar veículo"
                  : "Cadastrar veículo"
                : dialog.type === "photos"
                  ? "Fotos do veículo"
                  : dialog.type === "payment"
                    ? "Conferir e registrar pagamento"
                    : dialog.type === "void"
                      ? "Anular lançamento incorreto"
                      : kinds[dialog.kind]
          }
          subtitle="Informações operacionais · salvamento no banco de dados"
          onClose={() => setDialog(null)}
        >
          {dialog.type === "customer" ? (
            <CustomerForm
              customer={dialog.customer}
              onClose={() => setDialog(null)}
              onSave={async (body) => {
                await save("customers", body);
                setDialog(null);
              }}
            />
          ) : dialog.type === "vehicle" ? (
            <VehicleForm
              vehicle={dialog.vehicle}
              onClose={() => setDialog(null)}
              onSave={async (body) => {
                const { result } = await save("vehicles", body);
                setDialog(
                  dialog.vehicle ? null : { type: "photos", id: result.id },
                );
              }}
            />
          ) : dialog.type === "photos" ? (
            <Photos
              vehicle={data.vehicles.find((v) => v.id === dialog.id)!}
              onChange={async () => {
                await refresh();
              }}
              onClose={() => setDialog(null)}
            />
          ) : dialog.type === "operation" ? (
            <OperationForm
              kind={dialog.kind}
              data={data}
              onClose={() => setDialog(null)}
              onSave={async (body) => {
                await save("operations", body);
                setDialog(null);
              }}
            />
          ) : dialog.type === "void" ? (
            <VoidPaymentForm
              onClose={() => setDialog(null)}
              onSave={async (body) => {
                await save("void-payment", {
                  ...(body as object),
                  id: dialog.id,
                });
                setDialog(null);
              }}
            />
          ) : (
            <PaymentForm
              entry={dialog.entry}
              operation={data.operations.find(
                (o) => o.id === dialog.entry.operation_id,
              )!}
              onClose={() => setDialog(null)}
              onSave={async (body) => {
                await save("payments", body);
                setDialog(null);
              }}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
