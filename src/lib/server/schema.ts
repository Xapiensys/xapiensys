import {
  pgTable,
  serial,
  text,
  timestamp,
  integer,
  jsonb,
  uuid,
  varchar,
  primaryKey,
  numeric,
  index,
  boolean,
  date,
} from 'drizzle-orm/pg-core';

export const leadStatus = ['nuevo', 'contactado', 'propuesta', 'ganado', 'perdido'] as const;

/** Contactos (leads) de todos los formularios: contacto, diagnóstico, cotizador y chat. Tabla `contacts`. */
export const leads = pgTable(
  'contacts',
  {
    id: serial('id').primaryKey(),
    code: varchar('code', { length: 12 }).notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    source: varchar('source', { length: 16 }).notNull(),
    name: text('name').notNull(),
    company: text('company'),
    phone: varchar('phone', { length: 32 }).notNull(),
    email: text('email'),
    needs: text('needs').array().notNull().default([]),
    sector: varchar('sector', { length: 32 }),
    timeline: varchar('timeline', { length: 32 }),
    message: text('message'),
    /** Web actual del prospecto (diagnóstico). */
    siteUrl: text('site_url'),
    estimateMin: integer('estimate_min'),
    estimateMax: integer('estimate_max'),
    utmSource: text('utm_source'),
    utmMedium: text('utm_medium'),
    utmCampaign: text('utm_campaign'),
    landingPath: text('landing_path'),
    userAgent: text('user_agent'),
    status: varchar('status', { length: 16, enum: leadStatus }).notNull().default('nuevo'),
    notes: text('notes'),
  },
  (t) => [index('contacts_created_at_idx').on(t.createdAt)],
);

export const quotes = pgTable('quotes', {
  id: serial('id').primaryKey(),
  leadId: integer('lead_id').references(() => leads.id, { onDelete: 'cascade' }),
  answers: jsonb('answers').notNull(),
  result: jsonb('result').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const chatSessions = pgTable(
  'chat_sessions',
  {
    id: uuid('id').primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    ipHash: varchar('ip_hash', { length: 64 }).notNull(),
    messageCount: integer('message_count').notNull().default(0),
    leadId: integer('lead_id').references(() => leads.id, { onDelete: 'set null' }),
  },
  (t) => [index('chat_sessions_ip_idx').on(t.ipHash, t.createdAt)],
);

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: serial('id').primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => chatSessions.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 12 }).notNull(),
    content: text('content').notNull(),
    tokensIn: integer('tokens_in').notNull().default(0),
    tokensOut: integer('tokens_out').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('chat_messages_session_idx').on(t.sessionId, t.createdAt)],
);

export const rateLimits = pgTable('rate_limits', {
  key: varchar('key', { length: 128 }).primaryKey(),
  windowStart: timestamp('window_start', { withTimezone: true }).notNull(),
  count: integer('count').notNull().default(0),
});

export const usageMonthly = pgTable(
  'usage_monthly',
  {
    month: varchar('month', { length: 7 }).notNull(),
    tokensIn: integer('tokens_in').notNull().default(0),
    tokensOut: integer('tokens_out').notNull().default(0),
    costEstimate: numeric('cost_estimate', { precision: 10, scale: 4 }).notNull().default('0'),
  },
  (t) => [primaryKey({ columns: [t.month] })],
);

/**
 * Visitas propias (sin cookies ni IP guardada). `visitor` es un hash diario de IP+navegador con sal:
 * cuenta visitantes únicos del día, pero no permite seguir a nadie entre días.
 */
export const pageViews = pgTable(
  'page_views',
  {
    id: serial('id').primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    path: varchar('path', { length: 200 }).notNull(),
    referrer: varchar('referrer', { length: 120 }),
    device: varchar('device', { length: 8 }).notNull(),
    visitor: varchar('visitor', { length: 16 }).notNull(),
    utmSource: varchar('utm_source', { length: 60 }),
  },
  (t) => [index('page_views_created_at_idx').on(t.createdAt)],
);

export const agendaEstados = ['candidato', 'elegido', 'descartado'] as const;

/**
 * Decisiones del equipo sobre la agenda de reels. Las ideas viven en videos-agencia (agenda/*.md);
 * aquí solo se guarda lo que se cambió en el admin: estado, día, orden y si ya se hizo.
 * Sin fila, manda lo que dice el archivo.
 */
export const agendaPicks = pgTable(
  'agenda_picks',
  {
    ideaId: varchar('idea_id', { length: 40 }).primaryKey(),
    canal: varchar('canal', { length: 16 }).notNull(),
    dia: date('dia', { mode: 'string' }).notNull(),
    estado: varchar('estado', { length: 12, enum: agendaEstados }).notNull(),
    orden: integer('orden').notNull().default(0),
    hecho: boolean('hecho').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('agenda_picks_dia_idx').on(t.dia)],
);
