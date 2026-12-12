"use client";

import Link from "next/link";
import { Database, Server, Cpu, ShieldCheck, Download, Settings, Activity } from "lucide-react";

interface DeveloperSystemHealthWidgetProps {
    activeAppointmentsCount: number;
    totalRepresentatives: number;
}

export function DeveloperSystemHealthWidget({
    activeAppointmentsCount,
    totalRepresentatives,
}: DeveloperSystemHealthWidgetProps) {
    return (
        <div className="divide-y divide-border">
            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 bg-role-dev-bg rounded-xl border border-role-dev-border text-role-dev shrink-0">
                        <Cpu className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-bold text-foreground">
                            Diagnóstico y Servicios del Sistema
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            Supervisión de infraestructura backend, base de datos Neon PostgreSQL y utilidades técnicas.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                        href="/dashboard/ajustes"
                        className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold bg-card hover:bg-surface-hover text-foreground-soft border border-border transition-colors"
                    >
                        <Settings className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>Ajustes Globales</span>
                    </Link>
                    <Link
                        href="/dashboard/ajustes"
                        className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold bg-primary hover:bg-primary-hover text-primary-foreground transition-colors"
                    >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descargar Backup DB</span>
                    </Link>
                </div>
            </div>

            {/* Franja horizontal de Estado de Servicios */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
                <div className="px-5 py-3.5 space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5 font-semibold text-foreground-soft">
                            <Database className="w-3.5 h-3.5 text-primary" /> Neon PostgreSQL
                        </span>
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    </div>
                    <p className="text-sm font-bold text-foreground font-mono">Conectado / Saludable</p>
                    <p className="text-[11px] text-muted-subtle">Prisma ORM • Pooling activo</p>
                </div>

                <div className="px-5 py-3.5 space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5 font-semibold text-foreground-soft">
                            <Server className="w-3.5 h-3.5 text-role-process-dot" /> Express REST API
                        </span>
                        <span className="w-2 h-2 rounded-full bg-role-process-dot animate-pulse" />
                    </div>
                    <p className="text-sm font-bold text-foreground font-mono">Operando (v1.0)</p>
                    <p className="text-[11px] text-muted-subtle">JWT RBAC • CORS configurado</p>
                </div>

                <div className="px-5 py-3.5 space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5 font-semibold text-foreground-soft">
                            <Activity className="w-3.5 h-3.5 text-primary" /> Carga de Citas
                        </span>
                        <span className="text-xs font-bold text-role-dev font-mono">#{activeAppointmentsCount}</span>
                    </div>
                    <p className="text-sm font-bold text-foreground font-mono">{activeAppointmentsCount} Activas</p>
                    <p className="text-[11px] text-muted-subtle">{totalRepresentatives} Representantes UGD</p>
                </div>

                <div className="px-5 py-3.5 space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5 font-semibold text-foreground-soft">
                            <ShieldCheck className="w-3.5 h-3.5 text-role-tech-dot" /> Capa de Seguridad
                        </span>
                        <span className="w-2 h-2 rounded-full bg-role-tech-dot" />
                    </div>
                    <p className="text-sm font-bold text-foreground font-mono">Bcrypt + RBAC</p>
                    <p className="text-[11px] text-muted-subtle">Protección de rutas activa</p>
                </div>
            </div>
        </div>
    );
}
