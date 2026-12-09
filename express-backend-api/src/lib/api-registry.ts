import type { Express, Router } from "express";
import type { PrismaClient } from "@prisma/client";
import { sseManager } from "./sse";

export interface ApiModuleDefinition {
  name: string;
  basePath: string;
  aliases?: string[];
  router: Router;
  /** Sonda ligera de solo lectura para verificar operatividad del módulo. */
  healthCheck?: () => Promise<unknown>;
}

export interface AuditedEndpointItem {
  module: string;
  method: string;
  path: string;
  access: "Protegido (JWT/RBAC)" | "Público";
  moduleStatus: "OPERATIVO" | "ERROR" | "REGISTRADO";
}

export interface AuditedModuleItem {
  name: string;
  basePath: string;
  endpointCount: number;
  methods: string[];
  status: "OPERATIVO" | "ERROR" | "REGISTRADO";
  latencyMs: number | null;
  error?: string;
}

export interface RuntimeHealthSummary {
  nodeEnv: string;
  uptimeSeconds: number;
  dbStatus: "OPERATIVO" | "ERROR";
  dbPingMs: number;
  sseActiveConnections: number;
  envChecks: Array<{
    variable: string;
    configured: boolean;
  }>;
}

export interface ApiAuditSection {
  runtime: RuntimeHealthSummary;
  totals: {
    modules: number;
    operationalModules: number;
    failingModules: number;
    endpoints: number;
    protectedEndpoints: number;
    publicEndpoints: number;
  };
  modules: AuditedModuleItem[];
  endpoints: AuditedEndpointItem[];
}

interface ExpressLayerLike {
  name?: string;
  route?: {
    path?: string | string[];
    methods?: Record<string, boolean>;
    stack?: Array<{ name?: string; handle?: { name?: string } }>;
  };
  handle?: {
    name?: string;
    stack?: ExpressLayerLike[];
  };
}

let registeredModules: ApiModuleDefinition[] = [];

/**
 * Monta todos los módulos en Express y los registra en una única fuente de verdad
 * para la auditoría dinámica de endpoints y sondas de salud.
 */
export function registerApiModules(app: Express, modules: ApiModuleDefinition[]): void {
  registeredModules = modules;

  for (const mod of modules) {
    const mountPaths = [mod.basePath, ...(mod.aliases || [])];
    for (const path of mountPaths) {
      app.use(path, mod.router);
    }
  }
}

function isAuthMiddlewareName(name?: string): boolean {
  if (!name) return false;
  const lower = name.toLowerCase();
  return (
    lower.includes("authenticat") ||
    lower.includes("requirerole") ||
    lower.includes("requirepermission") ||
    lower.includes("authmiddleware")
  );
}

function joinPaths(basePath: string, routePath: string): string {
  const cleanBase = basePath.endsWith("/") ? basePath.slice(0, -1) : basePath;
  if (!routePath || routePath === "/") return cleanBase || "/";
  const cleanRoute = routePath.startsWith("/") ? routePath : `/${routePath}`;
  return `${cleanBase}${cleanRoute}`;
}

function introspectRouter(
  basePath: string,
  router: Router
): Array<{ method: string; path: string; access: "Protegido (JWT/RBAC)" | "Público" }> {
  const stack = ((router as unknown as { stack?: ExpressLayerLike[] }).stack || []);
  const results: Array<{ method: string; path: string; access: "Protegido (JWT/RBAC)" | "Público" }> = [];
  let routerHasGlobalAuth = false;

  for (const layer of stack) {
    if (!layer.route) {
      if (isAuthMiddlewareName(layer.name) || isAuthMiddlewareName(layer.handle?.name)) {
        routerHasGlobalAuth = true;
      }
      continue;
    }

    const rawPaths = Array.isArray(layer.route.path)
      ? layer.route.path
      : [layer.route.path || "/"];
    const methods = Object.entries(layer.route.methods || {})
      .filter(([, enabled]) => Boolean(enabled))
      .map(([m]) => m.toUpperCase())
      .filter((m) => m !== "_ALL");

    const routeHasAuth =
      routerHasGlobalAuth ||
      (layer.route.stack || []).some(
        (fn) => isAuthMiddlewareName(fn.name) || isAuthMiddlewareName(fn.handle?.name)
      );

    for (const rawPath of rawPaths) {
      const fullPath = joinPaths(basePath, rawPath);
      for (const method of methods) {
        results.push({
          method,
          path: fullPath,
          access: routeHasAuth ? "Protegido (JWT/RBAC)" : "Público",
        });
      }
    }
  }

  return results;
}

export async function runApiHealthAndEndpointAudit(
  prisma: PrismaClient
): Promise<ApiAuditSection> {
  // 1. Sonda de latencia directa a PostgreSQL
  let dbStatus: "OPERATIVO" | "ERROR" = "OPERATIVO";
  let dbPingMs = 0;
  const dbStart = performance.now();
  try {
    await prisma.$queryRawUnsafe("SELECT 1;");
    dbPingMs = Math.max(1, Math.round(performance.now() - dbStart));
  } catch {
    dbStatus = "ERROR";
    dbPingMs = Math.round(performance.now() - dbStart);
  }

  const runtime: RuntimeHealthSummary = {
    nodeEnv: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.floor(process.uptime()),
    dbStatus,
    dbPingMs,
    sseActiveConnections: sseManager.getActiveClientCount(),
    envChecks: [
      { variable: "DATABASE_URL", configured: Boolean(process.env.DATABASE_URL) },
      { variable: "JWT_SECRET", configured: Boolean(process.env.JWT_SECRET) },
      { variable: "CORS_ORIGIN", configured: Boolean(process.env.CORS_ORIGIN) },
    ],
  };

  // 2. Sondas de solo lectura + introspección dinámica por módulo
  const moduleResults = await Promise.all(
    registeredModules.map(async (mod) => {
      const introspected = introspectRouter(mod.basePath, mod.router);
      const uniqueMethods = Array.from(new Set(introspected.map((e) => e.method))).sort();

      let status: "OPERATIVO" | "ERROR" | "REGISTRADO" = "REGISTRADO";
      let latencyMs: number | null = null;
      let errorMsg: string | undefined;

      if (mod.healthCheck) {
        const start = performance.now();
        try {
          await mod.healthCheck();
          status = "OPERATIVO";
          latencyMs = Math.max(1, Math.round(performance.now() - start));
        } catch (err: unknown) {
          status = "ERROR";
          latencyMs = Math.round(performance.now() - start);
          errorMsg = err instanceof Error ? err.message : "Error de verificación";
        }
      }

      const auditedModule: AuditedModuleItem = {
        name: mod.name,
        basePath: mod.basePath,
        endpointCount: introspected.length,
        methods: uniqueMethods,
        status,
        latencyMs,
        ...(errorMsg ? { error: errorMsg } : {}),
      };

      const auditedEndpoints: AuditedEndpointItem[] = introspected.map((e) => ({
        module: mod.name,
        method: e.method,
        path: e.path,
        access: e.access,
        moduleStatus: status,
      }));

      return { auditedModule, auditedEndpoints };
    })
  );

  // Incluir también endpoints base del servidor (/ y /health)
  const coreEndpoints: AuditedEndpointItem[] = [
    { module: "Core / Health", method: "GET", path: "/", access: "Público", moduleStatus: "OPERATIVO" },
    { module: "Core / Health", method: "GET", path: "/health", access: "Público", moduleStatus: "OPERATIVO" },
  ];

  const modules = moduleResults.map((r) => r.auditedModule);
  const endpoints = [
    ...coreEndpoints,
    ...moduleResults.flatMap((r) => r.auditedEndpoints),
  ];

  const operationalModules = modules.filter((m) => m.status === "OPERATIVO").length;
  const failingModules = modules.filter((m) => m.status === "ERROR").length;
  const protectedEndpoints = endpoints.filter((e) => e.access !== "Público").length;
  const publicEndpoints = endpoints.length - protectedEndpoints;

  return {
    runtime,
    totals: {
      modules: modules.length,
      operationalModules,
      failingModules,
      endpoints: endpoints.length,
      protectedEndpoints,
      publicEndpoints,
    },
    modules,
    endpoints,
  };
}
