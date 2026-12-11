import type { PrismaClient } from "@prisma/client";
import { runApiHealthAndEndpointAudit, type ApiAuditSection } from "./api-registry";

/**
 * Orden topológico respetando claves foráneas (padres antes que hijos)
 * para garantizar que las sentencias INSERT de un respaldo SQL se restauren sin errores.
 */
const PREFERRED_TABLE_ORDER = [
  "roles",
  "permissions",
  "role_permissions",
  "users",
  "representatives",
  "appointments",
  "appointment_participants",
  "system_settings",
  "facultades",
  "carreras",
  "instituciones_destino",
  "programas_doctorales",
  "convenios",
  "doctorandos",
  "expedientes_doctorales",
  "adendas_contrato",
  "devengamientos",
];

const EXCLUDED_TABLES = new Set(["_prisma_migrations"]);
const REDACTED_PASSWORD_PLACEHOLDER = "!REDACTED_HASH_RESET_REQUIRED!";

interface PgColumnRow {
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: boolean;
  default_expr: string | null;
  ordinal_position: number;
}

interface PgConstraintRow {
  table_name: string;
  constraint_name: string;
  constraint_type: "p" | "u" | "f" | "c";
  definition: string;
}

interface PgIndexRow {
  table_name: string;
  index_name: string;
  index_def: string;
}

interface PgSequenceRow {
  table_name: string;
  column_name: string;
  sequence_name: string;
}

export interface BackupActor {
  id: string;
  name: string;
  email: string;
  roleCode?: string;
}

export interface TableInventoryItem {
  tableName: string;
  rowCount: number;
  columnCount: number;
  primaryKey: string;
  foreignKeysCount: number;
  indexesCount: number;
}

export interface AuditSnapshotPayload {
  metadata: {
    system: string;
    institution: string;
    generatedAt: string;
    generatedBy: {
      id: string;
      name: string;
      email: string;
      roleCode: string;
    };
    database: {
      engine: string;
      version: string;
      schema: string;
      tableCount: number;
      totalRecords: number;
    };
  };
  tableInventory: TableInventoryItem[];
  systemSettings: Array<{
    key: string;
    value: string;
    description: string | null;
    updatedAt: string;
  }>;
  rolesMatrix: Array<{
    code: string;
    name: string;
    description: string | null;
    userCount: number;
    permissionsCount: number;
    permissions: string[];
  }>;
  representatives: Array<{
    id: number;
    name: string;
    title: string;
    location: string;
    status: string;
    userEmail: string | null;
    userIsActive: boolean | null;
    appointmentsCount: number;
  }>;
  summaryMetrics: {
    users: {
      total: number;
      active: number;
      inactive: number;
      byRole: Record<string, number>;
    };
    appointments: {
      total: number;
      active: number;
      cancelled: number;
      completed: number;
      withNotes: number;
    };
    academic: {
      facultades: number;
      carreras: number;
      institucionesDestino: number;
      programasDoctorales: number;
      convenios: number;
      doctorandos: number;
      expedientes: number;
      adendas: number;
      devengamientos: number;
      alertasLegales: number;
      expedientesPorEstado: Record<string, number>;
    };
  };
  apiAudit: ApiAuditSection;
}

function quoteIdent(ident: string): string {
  return `"${ident.replace(/"/g, '""')}"`;
}

function escapeSqlLiteral(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "NULL";
  }
  if (typeof value === "bigint") {
    return value.toString();
  }
  if (value instanceof Date) {
    return `'${value.toISOString()}'`;
  }
  if (typeof value === "object") {
    const json = JSON.stringify(value);
    return escapeSqlString(json);
  }
  return escapeSqlString(String(value));
}

function escapeSqlString(str: string): string {
  if (str.includes("\\") || str.includes("\n") || str.includes("\r")) {
    const escaped = str
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "''")
      .replace(/\n/g, "\\n")
      .replace(/\r/g, "\\r");
    return `E'${escaped}'`;
  }
  return `'${str.replace(/'/g, "''")}'`;
}

async function getPublicTableNames(prisma: PrismaClient): Promise<string[]> {
  const rows = await prisma.$queryRawUnsafe<Array<{ tablename: string }>>(
    `SELECT tablename
     FROM pg_tables
     WHERE schemaname = 'public'
     ORDER BY tablename ASC;`
  );

  const existing = rows
    .map((r) => r.tablename)
    .filter((name) => !EXCLUDED_TABLES.has(name));

  const existingSet = new Set(existing);
  const ordered: string[] = [];

  for (const preferred of PREFERRED_TABLE_ORDER) {
    if (existingSet.has(preferred)) {
      ordered.push(preferred);
      existingSet.delete(preferred);
    }
  }

  for (const remaining of existing) {
    if (existingSet.has(remaining)) {
      ordered.push(remaining);
    }
  }

  return ordered;
}

async function getPostgresMetadata(prisma: PrismaClient) {
  const [versionRows, columns, constraints, indexes, sequences] = await Promise.all([
    prisma.$queryRawUnsafe<Array<{ version: string }>>(`SELECT version() AS version;`),
    prisma.$queryRawUnsafe<PgColumnRow[]>(
      `SELECT
         c.relname AS table_name,
         a.attname AS column_name,
         pg_catalog.format_type(a.atttypid, a.atttypmod) AS data_type,
         NOT a.attnotnull AS is_nullable,
         pg_catalog.pg_get_expr(d.adbin, d.adrelid) AS default_expr,
         a.attnum::int AS ordinal_position
       FROM pg_catalog.pg_attribute a
       JOIN pg_catalog.pg_class c ON a.attrelid = c.oid
       JOIN pg_catalog.pg_namespace n ON c.relnamespace = n.oid
       LEFT JOIN pg_catalog.pg_attrdef d ON a.attrelid = d.adrelid AND a.attnum = d.adnum
       WHERE n.nspname = 'public'
         AND c.relkind = 'r'
         AND a.attnum > 0
         AND NOT a.attisdropped
       ORDER BY c.relname ASC, a.attnum ASC;`
    ),
    prisma.$queryRawUnsafe<PgConstraintRow[]>(
      `SELECT
         c.relname AS table_name,
         con.conname AS constraint_name,
         con.contype::text AS constraint_type,
         pg_catalog.pg_get_constraintdef(con.oid, true) AS definition
       FROM pg_catalog.pg_constraint con
       JOIN pg_catalog.pg_class c ON con.conrelid = c.oid
       JOIN pg_catalog.pg_namespace n ON c.relnamespace = n.oid
       WHERE n.nspname = 'public'
         AND c.relkind = 'r'
       ORDER BY c.relname ASC, con.contype ASC, con.conname ASC;`
    ),
    prisma.$queryRawUnsafe<PgIndexRow[]>(
      `SELECT
         tablename AS table_name,
         indexname AS index_name,
         indexdef AS index_def
       FROM pg_indexes
       WHERE schemaname = 'public'
       ORDER BY tablename ASC, indexname ASC;`
    ),
    prisma.$queryRawUnsafe<PgSequenceRow[]>(
      `SELECT
         c.relname AS table_name,
         a.attname AS column_name,
         pg_get_serial_sequence(format('%I.%I', n.nspname, c.relname), a.attname) AS sequence_name
       FROM pg_catalog.pg_attribute a
       JOIN pg_catalog.pg_class c ON a.attrelid = c.oid
       JOIN pg_catalog.pg_namespace n ON c.relnamespace = n.oid
       WHERE n.nspname = 'public'
         AND c.relkind = 'r'
         AND a.attnum > 0
         AND NOT a.attisdropped
         AND pg_get_serial_sequence(format('%I.%I', n.nspname, c.relname), a.attname) IS NOT NULL;`
    ),
  ]);

  return {
    version: versionRows[0]?.version || "PostgreSQL",
    columns,
    constraints,
    indexes,
    sequences,
  };
}

function buildSchemaDdlLines(
  tables: string[],
  columns: PgColumnRow[],
  constraints: PgConstraintRow[],
  indexes: PgIndexRow[]
): string[] {
  const lines: string[] = [];

  const colsByTable = new Map<string, PgColumnRow[]>();
  for (const col of columns) {
    const arr = colsByTable.get(col.table_name) || [];
    arr.push(col);
    colsByTable.set(col.table_name, arr);
  }

  const consByTable = new Map<string, PgConstraintRow[]>();
  const constraintNames = new Set<string>();
  for (const con of constraints) {
    const arr = consByTable.get(con.table_name) || [];
    arr.push(con);
    consByTable.set(con.table_name, arr);
    constraintNames.add(con.constraint_name);
  }

  lines.push("-- =============================================================================");
  lines.push("-- 1. DEFINICION DE TABLAS (DDL)");
  lines.push("-- =============================================================================");
  lines.push("");

  for (const table of tables) {
    const tableCols = colsByTable.get(table) || [];
    const tableCons = consByTable.get(table) || [];
    const pkCons = tableCons.filter((c) => c.constraint_type === "p");

    lines.push(`-- Tabla: ${table}`);
    lines.push(`CREATE TABLE IF NOT EXISTS ${quoteIdent(table)} (`);

    const colDefs: string[] = [];
    for (const col of tableCols) {
      const parts = [quoteIdent(col.column_name), col.data_type];
      if (!col.is_nullable) parts.push("NOT NULL");
      if (col.default_expr) parts.push(`DEFAULT ${col.default_expr}`);
      colDefs.push(`  ${parts.join(" ")}`);
    }

    for (const pk of pkCons) {
      colDefs.push(`  CONSTRAINT ${quoteIdent(pk.constraint_name)} ${pk.definition}`);
    }

    lines.push(colDefs.join(",\n"));
    lines.push(");");
    lines.push("");
  }

  const nonPkConstraints = constraints.filter(
    (c) => tables.includes(c.table_name) && c.constraint_type !== "p"
  );

  if (nonPkConstraints.length > 0) {
    lines.push("-- =============================================================================");
    lines.push("-- 2. RESTRICCIONES UNICAS, CHECK Y CLAVES FORANEAS");
    lines.push("-- =============================================================================");
    lines.push("");

    for (const con of nonPkConstraints) {
      lines.push(
        `ALTER TABLE ${quoteIdent(con.table_name)} ADD CONSTRAINT ${quoteIdent(con.constraint_name)} ${con.definition};`
      );
    }
    lines.push("");
  }

  const standaloneIndexes = indexes.filter(
    (idx) => tables.includes(idx.table_name) && !constraintNames.has(idx.index_name)
  );

  if (standaloneIndexes.length > 0) {
    lines.push("-- =============================================================================");
    lines.push("-- 3. INDICES");
    lines.push("-- =============================================================================");
    lines.push("");

    for (const idx of standaloneIndexes) {
      const safeDef = idx.index_def
        .replace(/^CREATE UNIQUE INDEX /, "CREATE UNIQUE INDEX IF NOT EXISTS ")
        .replace(/^CREATE INDEX /, "CREATE INDEX IF NOT EXISTS ");
      lines.push(`${safeDef};`);
    }
    lines.push("");
  }

  return lines;
}

export async function generateSchemaSql(
  prisma: PrismaClient,
  actor: BackupActor
): Promise<string> {
  const [tables, meta] = await Promise.all([
    getPublicTableNames(prisma),
    getPostgresMetadata(prisma),
  ]);

  const header = [
    "-- =============================================================================",
    "-- ESQUEMA DE BASE DE DATOS (DDL) - SISTEMA UGD / UCE",
    "-- Unidad de Gestion de Doctorados - Universidad Central del Ecuador",
    `-- Generado: ${new Date().toISOString()}`,
    `-- Emitido por: ${actor.name} (${actor.email}) [${actor.roleCode || "DESARROLLADOR"}]`,
    `-- Motor: ${meta.version}`,
    `-- Tablas incluidas (${tables.length}): ${tables.join(", ")}`,
    "-- =============================================================================",
    "",
  ];

  const ddl = buildSchemaDdlLines(tables, meta.columns, meta.constraints, meta.indexes);
  return [...header, ...ddl].join("\n");
}

export async function generateFullSqlBackup(
  prisma: PrismaClient,
  actor: BackupActor,
  options: { includePasswordHashes: boolean }
): Promise<string> {
  const [tables, meta] = await Promise.all([
    getPublicTableNames(prisma),
    getPostgresMetadata(prisma),
  ]);

  const lines: string[] = [
    "-- =============================================================================",
    "-- RESPALDO COMPLETO DE BASE DE DATOS (SCHEMA + DATOS) - SISTEMA UGD / UCE",
    "-- Unidad de Gestion de Doctorados - Universidad Central del Ecuador",
    `-- Generado: ${new Date().toISOString()}`,
    `-- Emitido por: ${actor.name} (${actor.email}) [${actor.roleCode || "DESARROLLADOR"}]`,
    `-- Motor: ${meta.version}`,
    `-- Hashes de contrasena: ${options.includePasswordHashes ? "INCLUIDOS (bcrypt - restauracion 1:1)" : "REDACTADOS (requiere restablecer credenciales)"}`,
    `-- Tablas incluidas (${tables.length}): ${tables.join(", ")}`,
    "-- =============================================================================",
    "",
    "BEGIN;",
    "",
  ];

  lines.push(...buildSchemaDdlLines(tables, meta.columns, meta.constraints, meta.indexes));

  lines.push("-- =============================================================================");
  lines.push("-- 4. DATOS DE TABLAS (INSERT EN ORDEN TOPOLOGICO DE CLAVES FORANEAS)");
  lines.push("-- =============================================================================");
  lines.push("");

  const colsByTable = new Map<string, string[]>();
  for (const col of meta.columns) {
    const arr = colsByTable.get(col.table_name) || [];
    arr.push(col.column_name);
    colsByTable.set(col.table_name, arr);
  }

  for (const table of tables) {
    const tableCols = colsByTable.get(table) || [];
    if (tableCols.length === 0) continue;

    const orderClause = tableCols.includes("id") ? ` ORDER BY ${quoteIdent("id")} ASC` : "";
    const rows = await prisma.$queryRawUnsafe<Array<Record<string, unknown>>>(
      `SELECT * FROM ${quoteIdent(table)}${orderClause};`
    );

    lines.push(`-- Datos de "${table}" (${rows.length} registros)`);

    if (rows.length > 0) {
      const colList = tableCols.map(quoteIdent).join(", ");
      for (const row of rows) {
        const values = tableCols.map((colName) => {
          if (table === "users" && colName === "password" && !options.includePasswordHashes) {
            return escapeSqlString(REDACTED_PASSWORD_PLACEHOLDER);
          }
          return escapeSqlLiteral(row[colName]);
        });
        lines.push(
          `INSERT INTO ${quoteIdent(table)} (${colList}) VALUES (${values.join(", ")}) ON CONFLICT DO NOTHING;`
        );
      }
    }
    lines.push("");
  }

  const relevantSequences = meta.sequences.filter((s) => tables.includes(s.table_name));
  if (relevantSequences.length > 0) {
    lines.push("-- =============================================================================");
    lines.push("-- 5. SINCRONIZACION DE SECUENCIAS AUTOINCREMENTALES");
    lines.push("-- =============================================================================");
    lines.push("");

    for (const seq of relevantSequences) {
      lines.push(
        `SELECT setval(pg_get_serial_sequence('${seq.table_name}', '${seq.column_name}'), COALESCE((SELECT MAX(${quoteIdent(seq.column_name)}) FROM ${quoteIdent(seq.table_name)}), 1), true);`
      );
    }
    lines.push("");
  }

  lines.push("COMMIT;");
  lines.push("");

  return lines.join("\n");
}

export async function buildAuditSnapshot(
  prisma: PrismaClient,
  actor: BackupActor
): Promise<AuditSnapshotPayload> {
  const [tables, meta] = await Promise.all([
    getPublicTableNames(prisma),
    getPostgresMetadata(prisma),
  ]);

  const countPromises = tables.map(async (tableName) => {
    const res = await prisma.$queryRawUnsafe<Array<{ total: bigint | number }>>(
      `SELECT COUNT(*)::bigint AS total FROM ${quoteIdent(tableName)};`
    );
    return { tableName, count: Number(res[0]?.total ?? 0) };
  });

  const [
    tableCounts,
    settings,
    roles,
    users,
    representatives,
    appointments,
    expedientes,
    apiAudit,
  ] = await Promise.all([
    Promise.all(countPromises),
    prisma.systemSetting.findMany({ orderBy: { key: "asc" } }),
    prisma.role.findMany({
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
      orderBy: { code: "asc" },
    }),
    prisma.user.findMany({
      select: {
        isActive: true,
        role: { select: { code: true } },
      },
    }),
    prisma.representative.findMany({
      include: {
        user: { select: { email: true, isActive: true } },
        _count: { select: { appointments: true } },
      },
      orderBy: { id: "asc" },
    }),
    prisma.appointment.findMany({
      select: { status: true, notes: true },
    }),
    prisma.expedienteDoctoral.findMany({
      select: { estado: true, tieneAlertaLegal: true },
    }),
    runApiHealthAndEndpointAudit(prisma),
  ]);

  const countMap = new Map(tableCounts.map((t) => [t.tableName, t.count]));
  const totalRecords = tableCounts.reduce((acc, item) => acc + item.count, 0);

  const tableInventory: TableInventoryItem[] = tables.map((tableName) => {
    const cols = meta.columns.filter((c) => c.table_name === tableName);
    const cons = meta.constraints.filter((c) => c.table_name === tableName);
    const idxs = meta.indexes.filter((i) => i.table_name === tableName);
    const pk = cons.find((c) => c.constraint_type === "p");
    const fkCount = cons.filter((c) => c.constraint_type === "f").length;

    return {
      tableName,
      rowCount: countMap.get(tableName) ?? 0,
      columnCount: cols.length,
      primaryKey: pk ? pk.definition.replace(/^PRIMARY KEY\s*/i, "") : "-",
      foreignKeysCount: fkCount,
      indexesCount: idxs.length,
    };
  });

  const usersByRole: Record<string, number> = {};
  let activeUsers = 0;
  let inactiveUsers = 0;
  for (const u of users) {
    if (u.isActive) activeUsers += 1;
    else inactiveUsers += 1;
    const code = u.role?.code || "SIN_ROL";
    usersByRole[code] = (usersByRole[code] || 0) + 1;
  }

  let activeApps = 0;
  let cancelledApps = 0;
  let completedApps = 0;
  let appsWithNotes = 0;
  for (const a of appointments) {
    const st = (a.status || "").toLowerCase();
    if (st === "cancelada" || st === "cancelled") cancelledApps += 1;
    else if (st === "completada" || st === "finalizada" || st === "completed") completedApps += 1;
    else activeApps += 1;
    if (a.notes && a.notes.trim().length > 0) appsWithNotes += 1;
  }

  const expedientesPorEstado: Record<string, number> = {};
  let alertasLegales = 0;
  for (const exp of expedientes) {
    const st = exp.estado || "SIN_ESTADO";
    expedientesPorEstado[st] = (expedientesPorEstado[st] || 0) + 1;
    if (exp.tieneAlertaLegal) alertasLegales += 1;
  }

  return {
    metadata: {
      system: "Sistema de Agendamiento Presencial y Gestión Doctoral (UGD)",
      institution: "Universidad Central del Ecuador (UCE)",
      generatedAt: new Date().toISOString(),
      generatedBy: {
        id: actor.id,
        name: actor.name,
        email: actor.email,
        roleCode: actor.roleCode || "DESARROLLADOR",
      },
      database: {
        engine: "PostgreSQL (Neon)",
        version: meta.version.split(",")[0] || meta.version,
        schema: "public",
        tableCount: tables.length,
        totalRecords,
      },
    },
    tableInventory,
    systemSettings: settings.map((s) => ({
      key: s.key,
      value: s.value,
      description: s.description,
      updatedAt: s.updatedAt.toISOString(),
    })),
    rolesMatrix: roles.map((r) => ({
      code: r.code,
      name: r.name,
      description: r.description,
      userCount: r._count.users,
      permissionsCount: r.rolePermissions.length,
      permissions: r.rolePermissions.map((rp) => rp.permission.code).sort(),
    })),
    representatives: representatives.map((rep) => ({
      id: rep.id,
      name: rep.name,
      title: rep.title,
      location: rep.location,
      status: rep.status,
      userEmail: rep.user?.email ?? null,
      userIsActive: rep.user?.isActive ?? null,
      appointmentsCount: rep._count.appointments,
    })),
    summaryMetrics: {
      users: {
        total: users.length,
        active: activeUsers,
        inactive: inactiveUsers,
        byRole: usersByRole,
      },
      appointments: {
        total: appointments.length,
        active: activeApps,
        cancelled: cancelledApps,
        completed: completedApps,
        withNotes: appsWithNotes,
      },
      academic: {
        facultades: countMap.get("facultades") ?? 0,
        carreras: countMap.get("carreras") ?? 0,
        institucionesDestino: countMap.get("instituciones_destino") ?? 0,
        programasDoctorales: countMap.get("programas_doctorales") ?? 0,
        convenios: countMap.get("convenios") ?? 0,
        doctorandos: countMap.get("doctorandos") ?? 0,
        expedientes: countMap.get("expedientes_doctorales") ?? 0,
        adendas: countMap.get("adendas_contrato") ?? 0,
        devengamientos: countMap.get("devengamientos") ?? 0,
        alertasLegales,
        expedientesPorEstado,
      },
    },
    apiAudit,
  };
}
