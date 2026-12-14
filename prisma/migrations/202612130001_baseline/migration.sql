-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMPTZ(6),
    "refreshTokenExpiresAt" TIMESTAMPTZ(6),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_audit" (
    "id" UUID NOT NULL,
    "actor" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "detail" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erp_audit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_entries" (
    "id" UUID NOT NULL,
    "operation_id" UUID NOT NULL,
    "direction" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "due_on" DATE NOT NULL,
    "cancelled" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "erp_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_members" (
    "user_id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "erp_members_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "erp_operations" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "vehicle_id" UUID,
    "parent_id" UUID,
    "amount" BIGINT NOT NULL,
    "party" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT '',
    "occurred_on" DATE NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "actor" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erp_operations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_payments" (
    "id" UUID NOT NULL,
    "entry_id" UUID NOT NULL,
    "amount" BIGINT NOT NULL,
    "paid_on" DATE NOT NULL,
    "method" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "actor" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voided" BOOLEAN NOT NULL DEFAULT false,
    "void_reason" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "erp_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_photos" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "storage_key" TEXT NOT NULL,
    "storage_url" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erp_photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_settings" (
    "id" INTEGER NOT NULL,
    "stock_min" INTEGER NOT NULL DEFAULT 3,

    CONSTRAINT "erp_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_vehicles" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "price" BIGINT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'preparation',
    "published" BOOLEAN NOT NULL DEFAULT false,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "internal" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "erp_vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rateLimit" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "lastRequest" BIGINT NOT NULL,

    CONSTRAINT "rateLimit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL,
    "image" TEXT,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "account_userId_idx" ON "account"("userId");

-- CreateIndex
CREATE INDEX "erp_entry_operation" ON "erp_entries"("operation_id");

-- CreateIndex
CREATE UNIQUE INDEX "erp_one_purchase" ON "erp_operations"("vehicle_id") WHERE (kind = 'purchase'::text);

-- CreateIndex
CREATE UNIQUE INDEX "erp_operations_parent_id_key" ON "erp_operations"("parent_id");

-- CreateIndex
CREATE INDEX "erp_operation_date" ON "erp_operations"("occurred_on");

-- CreateIndex
CREATE INDEX "erp_operation_vehicle" ON "erp_operations"("vehicle_id");

-- CreateIndex
CREATE INDEX "erp_payment_entry" ON "erp_payments"("entry_id");

-- CreateIndex
CREATE INDEX "erp_photo_vehicle" ON "erp_photos"("vehicle_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "erp_vehicles_slug_key" ON "erp_vehicles"("slug");

-- CreateIndex
CREATE INDEX "erp_vehicle_status" ON "erp_vehicles"("status", "published");

-- CreateIndex
CREATE UNIQUE INDEX "rateLimit_key_key" ON "rateLimit"("key");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");

-- CreateIndex
CREATE INDEX "verification_identifier_idx" ON "verification"("identifier");

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "erp_audit" ADD CONSTRAINT "erp_audit_actor_fkey" FOREIGN KEY ("actor") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "erp_entries" ADD CONSTRAINT "erp_entries_operation_id_fkey" FOREIGN KEY ("operation_id") REFERENCES "erp_operations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "erp_members" ADD CONSTRAINT "erp_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "erp_operations" ADD CONSTRAINT "erp_operations_actor_fkey" FOREIGN KEY ("actor") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "erp_operations" ADD CONSTRAINT "erp_operations_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "erp_operations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "erp_operations" ADD CONSTRAINT "erp_operations_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "erp_vehicles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "erp_payments" ADD CONSTRAINT "erp_payments_actor_fkey" FOREIGN KEY ("actor") REFERENCES "user"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "erp_payments" ADD CONSTRAINT "erp_payments_entry_id_fkey" FOREIGN KEY ("entry_id") REFERENCES "erp_entries"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "erp_photos" ADD CONSTRAINT "erp_photos_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "erp_vehicles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- Regras SQL preservadas da base anterior ao Prisma.
ALTER TABLE "erp_entries" ADD CONSTRAINT "erp_entries_amount_check" CHECK ((amount > 0));
ALTER TABLE "erp_entries" ADD CONSTRAINT "erp_entries_direction_check" CHECK ((direction = ANY (ARRAY['in'::text, 'out'::text])));
ALTER TABLE "erp_members" ADD CONSTRAINT "erp_members_role_check" CHECK ((role = ANY (ARRAY['owner'::text, 'sales'::text, 'finance'::text])));
ALTER TABLE "erp_operations" ADD CONSTRAINT "erp_operations_amount_check" CHECK (((amount > 0) AND (amount <= '100000000000'::bigint)));
ALTER TABLE "erp_operations" ADD CONSTRAINT "erp_operations_kind_check" CHECK ((kind = ANY (ARRAY['purchase'::text, 'sale'::text, 'expense'::text, 'sale_return'::text, 'purchase_return'::text])));
ALTER TABLE "erp_payments" ADD CONSTRAINT "erp_payments_amount_check" CHECK ((amount > 0));
ALTER TABLE "erp_settings" ADD CONSTRAINT "erp_settings_id_check" CHECK ((id = 1));
ALTER TABLE "erp_settings" ADD CONSTRAINT "erp_settings_stock_min_check" CHECK (((stock_min >= 0) AND (stock_min <= 10000)));
ALTER TABLE "erp_vehicles" ADD CONSTRAINT "erp_vehicles_price_check" CHECK (((price > 0) AND (price <= '100000000000'::bigint)));
ALTER TABLE "erp_vehicles" ADD CONSTRAINT "erp_vehicles_status_check" CHECK ((status = ANY (ARRAY['preparation'::text, 'available'::text, 'reserved'::text, 'sold'::text, 'returned'::text])));
CREATE UNIQUE INDEX erp_unique_plate ON public.erp_vehicles USING btree (((internal ->> 'plate'::text))) WHERE ((internal ->> 'plate'::text) <> ''::text);
CREATE UNIQUE INDEX erp_unique_vin ON public.erp_vehicles USING btree (((internal ->> 'vin'::text))) WHERE ((internal ->> 'vin'::text) <> ''::text);
INSERT INTO erp_settings(id) VALUES(1) ON CONFLICT DO NOTHING;
