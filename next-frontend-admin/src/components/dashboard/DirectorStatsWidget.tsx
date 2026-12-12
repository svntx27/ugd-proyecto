"use client";

import Link from "next/link";
import { TrendingUp, Users, Calendar, ShieldCheck, ArrowRight, Award } from "lucide-react";
import { Appointment } from "@/services/appointment.service";

interface DirectorStatsWidgetProps {
    appointments: Appointment[];
    representativesCount: number;
}

export function DirectorStatsWidget({
    appointments,
    representativesCount,
}: DirectorStatsWidgetProps) {
    const activeAppointments = appointments.filter((a) => a.estado === "active" || (a as any).status === "activa").length;
    const totalAppointments = appointments.length;

    return (
        <div className="divide-y divide-border">
            <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 bg-role-director-bg rounded-xl border border-role-director-border text-role-director shrink-0">
                        <Award className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-bold text-foreground">
                            Balance Ejecutivo de Gestión UGD
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            Supervisión de demanda académica, cobertura de personal y capacidad instalada de atención.
                        </p>
                    </div>
                </div>

                <Link
                    href="/dashboard/calendario"
                    className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-semibold bg-role-director-bg hover:bg-role-director-bg-hover text-role-director border border-role-director-border transition-colors shrink-0 self-start sm:self-center"
                >
                    <span>Supervisar Agenda</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                </Link>
            </div>

            {/* Franja horizontal de KPIs de Dirección */}
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
                <div className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Citas Presenciales Activas
                        </p>
                        <p className="text-xl font-bold text-foreground font-mono mt-0.5">{activeAppointments}</p>
                        <p className="text-[11px] text-accent-foreground font-medium flex items-center gap-1 mt-0.5">
                            <TrendingUp className="w-3 h-3" /> En curso institucional
                        </p>
                    </div>
                    <div className="p-2 bg-role-dev-bg rounded-lg text-role-dev shrink-0">
                        <Calendar className="w-4 h-4" />
                    </div>
                </div>

                <div className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Personal Asignado
                        </p>
                        <p className="text-xl font-bold text-foreground font-mono mt-0.5">{representativesCount}</p>
                        <p className="text-[11px] text-muted-subtle mt-0.5">Representantes en servicio</p>
                    </div>
                    <div className="p-2 bg-role-process-bg rounded-lg text-role-process shrink-0">
                        <Users className="w-4 h-4" />
                    </div>
                </div>

                <div className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Historial Global de Turnos
                        </p>
                        <p className="text-xl font-bold text-foreground font-mono mt-0.5">{totalAppointments}</p>
                        <p className="text-[11px] text-role-director font-medium mt-0.5">Registros consolidados</p>
                    </div>
                    <div className="p-2 bg-role-director-bg rounded-lg text-role-director shrink-0">
                        <ShieldCheck className="w-4 h-4" />
                    </div>
                </div>
            </div>
        </div>
    );
}
