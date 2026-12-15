import { beginActor } from "@/features/companies/scope";
import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import {
  operationSchema,
  paymentSchema,
  today,
  vehicleSchema,
  type OperationInput,
  type PaymentInput,
  type VehicleInput,
} from "./domain";
export class BusinessError extends Error {}
async function transaction<T>(
  pool: Pool,
  actor: string,
  fn: (db: PoolClient) => Promise<T>,
): Promise<T> {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await beginActor(db, actor);
    const result = await fn(db);
    await db.query("COMMIT");
    return result;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}
export async function audit(
  db: Pick<PoolClient, "query">,
  actor: string,
  action: string,
  id: string,
  detail: unknown = {},
) {
  await db.query(
    "INSERT INTO erp_audit(id,actor,action,entity_id,detail) VALUES($1,$2,$3,$4,$5)",
    [randomUUID(), actor, action, id, JSON.stringify(detail)],
  );
}
export async function saveVehicle(
  pool: Pool,
  actor: string,
  raw: VehicleInput,
) {
  const input = vehicleSchema.parse(raw);
  return transaction(pool, actor, async (db) => {
    const {
      id: existing,
      revision,
      purchase,
      status,
      published,
      price,
      slug,
      internal,
      requestId,
      ...data
    } = input;
    const id = existing || requestId;
    if (existing) {
      const current = (
        await db.query("SELECT * FROM erp_vehicles WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (!current) throw new BusinessError("Veículo não encontrado.");
      if (current.revision !== revision)
        throw new BusinessError(
          "Este veículo foi alterado por outra pessoa. Atualize antes de salvar.",
        );
      if (["sold", "returned"].includes(current.status))
        throw new BusinessError(
          "Veículo encerrado: registre uma devolução para movimentar o estoque.",
        );
      if (current.slug !== slug)
        throw new BusinessError("O endereço do anúncio é permanente.");
      if (
        published &&
        !(
          await db.query(
            "SELECT id FROM erp_photos WHERE vehicle_id=$1 LIMIT 1",
            [id],
          )
        ).rowCount
      )
        throw new BusinessError("Adicione uma foto antes de publicar.");
      await db.query(
        "UPDATE erp_vehicles SET data=$2,price=$3,status=$4,published=$5,internal=$6,revision=revision+1,updated_at=now() WHERE id=$1",
        [
          id,
          JSON.stringify(data),
          price,
          status,
          published,
          JSON.stringify(internal),
        ],
      );
    } else {
      if (!purchase)
        throw new BusinessError("Informe o custo e o fornecedor da compra.");
      if (purchase.date > today())
        throw new BusinessError("A compra não pode ter data futura.");
      if (published)
        throw new BusinessError(
          "Cadastre o veículo, adicione fotos e depois publique.",
        );
      await db.query(
        "INSERT INTO erp_vehicles(id,slug,data,price,status,internal) VALUES($1,$2,$3,$4,$5,$6)",
        [
          id,
          slug,
          JSON.stringify(data),
          price,
          status,
          JSON.stringify(internal),
        ],
      );
      const op = randomUUID();
      await db.query(
        "INSERT INTO erp_operations(id,kind,vehicle_id,amount,party,occurred_on,actor,note) VALUES($1,'purchase',$2,$3,$4,$5,$6,'Aquisição do veículo')",
        [op, id, purchase.amount, purchase.party, purchase.date, actor],
      );
      await db.query(
        "INSERT INTO erp_entries(id,operation_id,direction,amount,due_on) VALUES($1,$2,'out',$3,$4)",
        [randomUUID(), op, purchase.amount, purchase.due],
      );
    }
    await audit(
      db,
      actor,
      existing ? "vehicle.updated" : "vehicle.created",
      id,
      { price, status, published },
    );
    return id;
  });
}
export async function recordOperation(
  pool: Pool,
  actor: string,
  raw: OperationInput,
) {
  const input = operationSchema.parse(raw);
  return transaction(pool, actor, async (db) => {
    const id = input.requestId;
    let vehicleId = input.vehicleId;
    let total = input.amount;
    let direction = "out";
    let customerId: string | null = null,
      customerSnapshot: unknown = null,
      party = input.party;
    if (input.kind === "sale") {
      if (!input.customerId)
        throw new BusinessError(
          "Selecione o cliente cadastrado para vincular a venda.",
        );
      const customer = (
        await db.query(
          `SELECT c.* FROM erp_customers c JOIN erp_members m ON m.user_id=$2 AND m.active=true WHERE c.id=$1 AND c.archived=false AND (m.role IN ('owner','finance') OR (m.role='sales' AND (c.created_by=$2 OR EXISTS(SELECT 1 FROM erp_operations o WHERE o.customer_id=c.id AND o.actor=$2 AND o.kind='sale')))) FOR SHARE OF c`,
          [input.customerId, actor],
        )
      ).rows[0];
      if (!customer)
        throw new BusinessError(
          "Cliente não encontrado, arquivado ou sem permissão de acesso.",
        );
      customerId = customer.id;
      party = customer.name;
      customerSnapshot = {
        name: customer.name,
        personType: customer.person_type,
        document: customer.document,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
      };
    }
    if (input.kind.endsWith("_return")) {
      if (!input.parentId)
        throw new BusinessError("Selecione a operação original.");
      const original = (
        await db.query(
          "SELECT *,occurred_on::text original_date FROM erp_operations WHERE id=$1 FOR UPDATE",
          [input.parentId],
        )
      ).rows[0];
      const expected = input.kind === "sale_return" ? "sale" : "purchase";
      if (!original || original.kind !== expected)
        throw new BusinessError("Operação original inválida.");
      if (input.date < original.original_date)
        throw new BusinessError(
          "A devolução não pode anteceder a operação original.",
        );
      if (
        (
          await db.query("SELECT id FROM erp_operations WHERE parent_id=$1", [
            input.parentId,
          ])
        ).rowCount
      )
        throw new BusinessError("Esta operação já foi devolvida.");
      vehicleId = original.vehicle_id;
      const vehicle = (
        await db.query(
          "SELECT status FROM erp_vehicles WHERE id=$1 FOR UPDATE",
          [vehicleId],
        )
      ).rows[0];
      if (input.kind === "sale_return" && vehicle?.status !== "sold")
        throw new BusinessError("O veículo não está vendido.");
      if (
        input.kind === "purchase_return" &&
        !["preparation", "available", "reserved"].includes(vehicle?.status)
      )
        throw new BusinessError(
          "O veículo precisa estar no estoque para devolver a compra.",
        );
      const paid = (
        await db.query(
          "SELECT COALESCE(sum(p.amount),0)::text total FROM erp_payments p JOIN erp_entries e ON e.id=p.entry_id WHERE e.operation_id=$1 AND p.voided=false",
          [input.parentId],
        )
      ).rows[0];
      total = Number(original.amount);
      direction = input.kind === "sale_return" ? "out" : "in";
      await db.query(
        "UPDATE erp_entries SET cancelled=true WHERE operation_id=$1",
        [input.parentId],
      );
      await db.query(
        "UPDATE erp_vehicles SET status=$2,published=false,revision=revision+1,updated_at=now() WHERE id=$1",
        [vehicleId, input.kind === "sale_return" ? "preparation" : "returned"],
      );
      await db.query(
        "INSERT INTO erp_operations(id,kind,vehicle_id,parent_id,amount,party,occurred_on,note,actor,customer_id,customer_snapshot) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
        [
          id,
          input.kind,
          vehicleId,
          input.parentId,
          total,
          input.party,
          input.date,
          input.note,
          actor,
          original.customer_id,
          original.customer_snapshot
            ? JSON.stringify(original.customer_snapshot)
            : null,
        ],
      );
      if (Number(paid.total) > 0)
        await db.query(
          "INSERT INTO erp_entries(id,operation_id,direction,amount,due_on) VALUES($1,$2,$3,$4,$5)",
          [randomUUID(), id, direction, paid.total, input.date],
        );
    } else {
      if (!total) throw new BusinessError("Informe o valor da operação.");
      if (vehicleId) {
        const vehicle = (
          await db.query(
            "SELECT status FROM erp_vehicles WHERE id=$1 FOR UPDATE",
            [vehicleId],
          )
        ).rows[0];
        if (!vehicle) throw new BusinessError("Veículo não encontrado.");
        if (
          input.kind === "sale" &&
          !["available", "reserved"].includes(vehicle.status)
        )
          throw new BusinessError("O veículo não está disponível para venda.");
        if (input.kind === "expense" && vehicle.status === "returned")
          throw new BusinessError("Este veículo foi devolvido ao fornecedor.");
        const purchase = (
          await db.query(
            "SELECT occurred_on::text date FROM erp_operations WHERE vehicle_id=$1 AND kind='purchase'",
            [vehicleId],
          )
        ).rows[0];
        if (purchase && input.date < purchase.date)
          throw new BusinessError("A operação não pode anteceder a compra.");
      } else if (input.kind === "sale")
        throw new BusinessError("Selecione o veículo vendido.");
      const installments = input.installments;
      if (
        !installments ||
        installments.reduce((sum, p) => sum + p.amount, 0) !== total
      )
        throw new BusinessError(
          "A soma das parcelas precisa ser igual ao valor da operação.",
        );
      direction = input.kind === "sale" ? "in" : "out";
      await db.query(
        "INSERT INTO erp_operations(id,kind,vehicle_id,amount,party,category,occurred_on,note,actor,customer_id,customer_snapshot) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
        [
          id,
          input.kind,
          vehicleId || null,
          total,
          party,
          input.category,
          input.date,
          input.note,
          actor,
          customerId,
          customerSnapshot ? JSON.stringify(customerSnapshot) : null,
        ],
      );
      for (const part of installments)
        await db.query(
          "INSERT INTO erp_entries(id,operation_id,direction,amount,due_on) VALUES($1,$2,$3,$4,$5)",
          [randomUUID(), id, direction, part.amount, part.due],
        );
      if (input.kind === "sale")
        await db.query(
          "UPDATE erp_vehicles SET status='sold',published=false,revision=revision+1,updated_at=now() WHERE id=$1",
          [vehicleId],
        );
    }
    await audit(db, actor, `operation.${input.kind}`, id, { vehicleId, total });
    return id;
  });
}
export async function recordPayment(
  pool: Pool,
  actor: string,
  raw: PaymentInput,
) {
  const input = paymentSchema.parse(raw);
  return transaction(pool, actor, async (db) => {
    // Lock the operation before the entry, matching the return workflow lock order.
    const ref = (
      await db.query("SELECT operation_id FROM erp_entries WHERE id=$1", [
        input.entryId,
      ])
    ).rows[0];
    if (!ref) throw new BusinessError("Conta não encontrada.");
    const operation = (
      await db.query(
        "SELECT occurred_on::text date FROM erp_operations WHERE id=$1 FOR UPDATE",
        [ref.operation_id],
      )
    ).rows[0];
    const entry = (
      await db.query("SELECT * FROM erp_entries WHERE id=$1 FOR UPDATE", [
        input.entryId,
      ])
    ).rows[0];
    if (entry.cancelled)
      throw new BusinessError("Esta conta foi cancelada por uma devolução.");
    if (input.date < operation.date)
      throw new BusinessError("O pagamento não pode anteceder a operação.");
    const total = Number(
      (
        await db.query(
          "SELECT COALESCE(sum(amount),0)::text total FROM erp_payments WHERE entry_id=$1 AND voided=false",
          [input.entryId],
        )
      ).rows[0].total,
    );
    if (total + input.amount > Number(entry.amount))
      throw new BusinessError("O valor ultrapassa o saldo da conta.");
    const id = input.requestId;
    await db.query(
      "INSERT INTO erp_payments(id,entry_id,amount,paid_on,method,note,actor) VALUES($1,$2,$3,$4,$5,$6,$7)",
      [
        id,
        input.entryId,
        input.amount,
        input.date,
        input.method,
        input.note,
        actor,
      ],
    );
    await audit(db, actor, "payment.created", id, {
      entryId: input.entryId,
      amount: input.amount,
    });
    return id;
  });
}
export async function voidPayment(
  pool: Pool,
  actor: string,
  paymentId: string,
  reason: string,
) {
  return transaction(pool, actor, async (db) => {
    const ref = (
      await db.query(
        "SELECT p.entry_id,e.operation_id FROM erp_payments p JOIN erp_entries e ON e.id=p.entry_id WHERE p.id=$1",
        [paymentId],
      )
    ).rows[0];
    if (!ref) throw new BusinessError("Pagamento não encontrado.");
    await db.query("SELECT id FROM erp_operations WHERE id=$1 FOR UPDATE", [
      ref.operation_id,
    ]);
    if (
      (
        await db.query("SELECT id FROM erp_operations WHERE parent_id=$1", [
          ref.operation_id,
        ])
      ).rowCount
    )
      throw new BusinessError(
        "Há uma devolução vinculada. A correção precisa ser conferida com o responsável financeiro antes de alterar os registros.",
      );
    await db.query("SELECT id FROM erp_entries WHERE id=$1 FOR UPDATE", [
      ref.entry_id,
    ]);
    const changed = await db.query(
      "UPDATE erp_payments SET voided=true,void_reason=$2 WHERE id=$1 AND voided=false",
      [paymentId, reason],
    );
    if (!changed.rowCount)
      throw new BusinessError("Este registro já foi anulado.");
    await audit(db, actor, "payment.voided", paymentId, { reason });
  });
}
