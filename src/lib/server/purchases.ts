/** Compras y solicitudes de los clientes con cuenta. Solo servidor. */
import { and, count, desc, eq, ilike, inArray, isNull, or, sql, type SQL } from 'drizzle-orm';
import { getDb, schema } from './db';
import { vipLinks } from './vip';
import type { Customer } from './auth';
import { isTempEmail } from '../account';
import { getOffers, offerId } from '../ofertas';
import { getProducts } from '../productos';
import { combo } from '../promo';
import { xQuoteApp, type VipLink } from '../vipLinks';
import { needOptions, requestProductOptions, labelOf } from '../quoteOptions';

export type PurchaseStatus = (typeof schema.purchaseStatus)[number];
export const purchaseStatuses = schema.purchaseStatus;

export const purchaseStatusLabels: Record<PurchaseStatus, string> = {
  pendiente: 'Pago por confirmar',
  pagado: 'Pago confirmado',
  en_proceso: 'En preparación',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

/** Estados que dan acceso a las apps compradas. */
const paid: readonly PurchaseStatus[] = ['pagado', 'en_proceso', 'entregado'];

/** Todo lo que se puede vender, con su nombre comercial. */
export async function purchaseCatalog(): Promise<{ id: string; label: string }[]> {
  const [offers, products] = await Promise.all([getOffers(), getProducts()]);
  return [
    { id: 'combo', label: 'Combo de Navidad' },
    ...offers.map((o) => ({ id: offerId(o) as string, label: o.data.name })),
    ...products.map((p) => ({ id: p.id, label: `${p.data.name} (app)` })),
  ];
}

/** Apps que entrega cada artículo comprado. */
const appsOf = (item: string): string[] =>
  item === 'combo' ? [combo.bonusOffer, ...combo.bonusApps] : [item];

/** Hoy en Lima (AAAA-MM-DD), para comparar con `accessUntil`. */
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

/**
 * Condición «este registro es del cliente»: ya vinculado, o sin dueño y con su correo o teléfono
 * VERIFICADO. Un dato sin verificar nunca muestra información de otra persona.
 */
function ownedBy(
  user: Customer,
  t: {
    customerId: typeof schema.purchases.customerId | typeof schema.leads.customerId;
    email: typeof schema.purchases.email | typeof schema.leads.email;
    phone: typeof schema.purchases.phone | typeof schema.leads.phone;
  },
): SQL {
  const proofs: SQL[] = [];
  if (user.emailVerified && !isTempEmail(user.email)) {
    proofs.push(eq(sql`lower(${t.email})`, user.email.toLowerCase()));
  }
  if (user.phoneNumber && user.phoneNumberVerified) proofs.push(eq(t.phone, user.phoneNumber));
  const unclaimed = proofs.length ? and(isNull(t.customerId), or(...proofs)) : undefined;
  return or(eq(t.customerId, user.id), unclaimed)!;
}

export interface CustomerApp {
  id: string;
  name: string;
  short: string;
  links: VipLink[];
  until: string | null;
}

/** Todo lo que el cliente ve en /cuenta. Vincula de paso lo que le pertenece. */
export async function customerOverview(user: Customer) {
  const db = getDb();
  if (!db) return null;
  const { purchases, leads } = schema;
  const minePurchases = ownedBy(user, purchases);
  const mineLeads = ownedBy(user, leads);
  // Queda fijo en la cuenta aunque después cambie su teléfono o su correo.
  await db
    .update(purchases)
    .set({ customerId: user.id })
    .where(and(isNull(purchases.customerId), minePurchases));
  await db
    .update(leads)
    .set({ customerId: user.id })
    .where(and(isNull(leads.customerId), mineLeads));

  const rows = await db
    .select({
      id: purchases.id,
      code: purchases.code,
      items: purchases.items,
      amount: purchases.amount,
      status: purchases.status,
      accessUntil: purchases.accessUntil,
      note: purchases.note,
      createdAt: purchases.createdAt,
    })
    .from(purchases)
    .where(eq(purchases.customerId, user.id))
    .orderBy(desc(purchases.createdAt))
    .limit(50);
  // Nunca se seleccionan `notes` ni `estimate_*`: son internos del equipo.
  const requests = await db
    .select({
      code: leads.code,
      createdAt: leads.createdAt,
      source: leads.source,
      needs: leads.needs,
      status: leads.status,
    })
    .from(leads)
    .where(eq(leads.customerId, user.id))
    .orderBy(desc(leads.createdAt))
    .limit(20);

  const catalog = await purchaseCatalog();
  const label = (id: string) => catalog.find((c) => c.id === id)?.label ?? id;
  return {
    purchases: rows.map((r) => ({ ...r, itemLabels: r.items.map(label) })),
    requests: requests.map((r) => ({
      ...r,
      title:
        r.needs.map((n) => labelOf([...requestProductOptions, ...needOptions], n)).join(', ') ||
        (r.source === 'diagnostico' ? 'Diagnóstico gratuito' : 'Consulta'),
    })),
    apps: await customerApps(rows),
  };
}

async function customerApps(
  rows: { items: string[]; status: PurchaseStatus; accessUntil: string | null }[],
): Promise<CustomerApp[]> {
  const now = today();
  /** Por app, el acceso más largo (`null` = sin vencimiento). */
  const access = new Map<string, string | null>();
  for (const r of rows) {
    if (!paid.includes(r.status) || (r.accessUntil && r.accessUntil < now)) continue;
    for (const app of r.items.flatMap(appsOf)) {
      const prev = access.get(app);
      if (prev === null) continue;
      const longest =
        prev === undefined || r.accessUntil === null || r.accessUntil > prev ? r.accessUntil : prev;
      access.set(app, longest);
    }
  }
  if (access.size === 0) return [];
  const [links, products] = await Promise.all([vipLinks(), getProducts()]);
  const info = [
    {
      id: xQuoteApp.id as string,
      name: xQuoteApp.name as string,
      short: xQuoteApp.short as string,
    },
    ...products.map((p) => ({ id: p.id, name: p.data.name, short: p.data.short })),
  ];
  return info.flatMap((i) => {
    const until = access.get(i.id);
    const list = links[i.id];
    return until === undefined || !list?.length ? [] : [{ ...i, links: list, until }];
  });
}

/* ---------- Panel /admin/clientes ---------- */

const randomCode = () =>
  `XC-${String(crypto.getRandomValues(new Uint32Array(1))[0]! % 100000).padStart(5, '0')}`;

export interface NewPurchase {
  buyerName: string;
  email: string | null;
  phone: string | null;
  items: string[];
  amount: number;
  status: PurchaseStatus;
  accessUntil: string | null;
  note: string | null;
  leadCode: string | null;
}

export async function createPurchase(input: NewPurchase): Promise<number | null> {
  const db = getDb();
  if (!db) return null;
  const { leadCode, ...values } = input;
  const lead = leadCode
    ? (
        await db
          .select({ id: schema.leads.id, customerId: schema.leads.customerId })
          .from(schema.leads)
          .where(eq(schema.leads.code, leadCode))
          .limit(1)
      )[0]
    : undefined;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const rows = await db
      .insert(schema.purchases)
      .values({
        ...values,
        code: randomCode(),
        leadId: lead?.id ?? null,
        // Si pidió la cotización con su sesión abierta, la compra ya sabe de quién es.
        customerId: lead?.customerId ?? null,
      })
      .onConflictDoNothing({ target: schema.purchases.code })
      .returning({ id: schema.purchases.id });
    if (rows[0]) return rows[0].id;
  }
  return null;
}

export async function updatePurchase(
  id: number,
  values: Pick<NewPurchase, 'email' | 'phone' | 'status' | 'accessUntil' | 'note'>,
): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  const rows = await db
    .update(schema.purchases)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(schema.purchases.id, id))
    .returning({ id: schema.purchases.id });
  return rows.length > 0;
}

/** Datos de un lead para prellenar el registro de la venta. */
export async function leadForPurchase(code: string) {
  const db = getDb();
  if (!db || !/^XP-\d{4}$/.test(code)) return null;
  const rows = await db
    .select({
      code: schema.leads.code,
      name: schema.leads.name,
      email: schema.leads.email,
      phone: schema.leads.phone,
      needs: schema.leads.needs,
    })
    .from(schema.leads)
    .where(eq(schema.leads.code, code))
    .limit(1);
  return rows[0] ?? null;
}

export async function adminOverview(search: string | null) {
  const db = getDb();
  if (!db) return null;
  const q = search?.trim().slice(0, 80);
  const like = q ? `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%` : null;
  const { purchases, customers, customerAccounts } = schema;
  const sales = await db
    .select({
      purchase: purchases,
      customerName: customers.name,
      customerEmail: customers.email,
    })
    .from(purchases)
    .leftJoin(customers, eq(customers.id, purchases.customerId))
    .where(
      like
        ? or(
            ilike(purchases.code, like),
            ilike(purchases.buyerName, like),
            ilike(purchases.email, like),
            ilike(purchases.phone, like),
            ilike(customers.email, like),
          )
        : undefined,
    )
    .orderBy(desc(purchases.createdAt))
    .limit(100);
  const people = await db
    .select({
      id: customers.id,
      name: customers.name,
      email: customers.email,
      emailVerified: customers.emailVerified,
      phoneNumber: customers.phoneNumber,
      contactPhone: customers.contactPhone,
      company: customers.company,
      createdAt: customers.createdAt,
    })
    .from(customers)
    .where(
      like
        ? or(
            ilike(customers.name, like),
            ilike(customers.email, like),
            ilike(customers.phoneNumber, like),
            ilike(customers.contactPhone, like),
            ilike(customers.company, like),
          )
        : undefined,
    )
    .orderBy(desc(customers.createdAt))
    .limit(100);
  const methods = people.length
    ? await db
        .select({ userId: customerAccounts.userId, provider: customerAccounts.providerId })
        .from(customerAccounts)
        .where(
          inArray(
            customerAccounts.userId,
            people.map((p) => p.id),
          ),
        )
    : [];
  const [total] = await db.select({ n: count() }).from(customers);
  return {
    sales: sales.map((s) => ({
      ...s.purchase,
      customerName: s.customerName,
      customerEmail: s.customerEmail,
    })),
    customers: people.map((p) => ({
      ...p,
      methods: methods.filter((m) => m.userId === p.id).map((m) => m.provider),
    })),
    totalCustomers: Number(total?.n ?? 0),
  };
}
