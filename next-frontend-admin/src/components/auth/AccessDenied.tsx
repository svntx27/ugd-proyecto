"use client";

import Link from "next/link";
import { GraduationCap, Home, ShieldAlert } from "lucide-react";
import { AuthService } from "@/services/auth.service";
import { getRoleMeta } from "@/lib/role-badge.helper";

interface AccessDeniedProps {
    requiredRoles?: string[];
    requiredPermission?: string;
    moduleName?: string;
}

export function AccessDenied({
    requiredRoles = [],
    moduleName = "este módulo",
}: AccessDeniedProps) {
    const user = AuthService.getCurrentUser();
    const currentRoleMeta = getRoleMeta(user?.role_code);

    const authorizedLabels = requiredRoles
        .filter((code) => code !== "DESARROLLADOR")
        .map((code) => getRoleMeta(code).label);

    return (
        <main
            aria-labelledby="access-denied-title"
            className="fixed inset-0 z-[100] bg-background overflow-y-auto flex items-center justify-center px-6 py-12"
        >
            <article className="w-full max-w-lg space-y-8">
                <p className="inline-flex items-center gap-2.5 text-sm font-bold text-foreground">
                    <span className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-2xs">
                        <GraduationCap className="w-4 h-4 text-gold" aria-hidden="true" />
                    </span>
                    <span>UGD Admin · UCE</span>
                </p>

                <header className="space-y-4">
                    <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-text">
                        <ShieldAlert className="w-4 h-4 text-gold" aria-hidden="true" />
                        <span>Error 403 · Permisos insuficientes</span>
                    </p>

                    <h1
                        id="access-denied-title"
                        className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground"
                    >
                        Acceso restringido
                    </h1>

                    <p className="text-sm sm:text-base text-foreground-muted leading-relaxed">
                        Tu cuenta actual no tiene autorización para acceder a{" "}
                        <strong className="font-semibold text-foreground">{moduleName}</strong>.
                        Si requieres este permiso para tus funciones, solicita la habilitación a la
                        Dirección de la Unidad.
                    </p>
                </header>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-border text-sm">
                    <div className="space-y-1">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Sesión activa
                        </dt>
                        <dd className="flex items-center gap-2 font-semibold text-foreground">
                            <span
                                className={`w-2 h-2 rounded-full shrink-0 ${currentRoleMeta.dotClass}`}
                                aria-hidden="true"
                            />
                            <span>{currentRoleMeta.label}</span>
                        </dd>
                    </div>

                    <div className="space-y-1">
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Acceso autorizado
                        </dt>
                        <dd className="font-medium text-foreground-soft">
                            {authorizedLabels.length > 0
                                ? authorizedLabels.join(", ")
                                : "Dirección UGD"}
                        </dd>
                    </div>
                </dl>

                <nav aria-label="Acción principal">
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-semibold px-5 py-2.5 text-sm transition-colors shadow-2xs"
                    >
                        <Home className="w-4 h-4" aria-hidden="true" />
                        <span>Volver al Inicio</span>
                    </Link>
                </nav>
            </article>
        </main>
    );
}
