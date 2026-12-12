"use client";

import React from "react";
import { Award, Copy, Layers } from "lucide-react";
import { UserDetail } from "@/services/user.service";

export interface TabDevengamientoProps {
    user: UserDetail;
    formatDate: (dateString?: string | null) => string;
    copyToClipboard: (text: string, label: string) => void;
}

export function TabDevengamiento({
    user,
    formatDate,
    copyToClipboard,
}: TabDevengamientoProps) {
    const dev = user.expedientes?.[0]?.devengamiento;
    const adendas = user.expedientes?.[0]?.adendas || [];

    return (
        <div className="space-y-6">
            {/* Subsección 1: Devengamiento Institucional */}
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-primary shrink-0" />
                        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Compromiso de Devengamiento Institucional
                        </h2>
                    </div>

                    {dev && (
                        <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border self-start sm:self-auto ${
                                dev.estado === "EN_CURSO"
                                    ? "bg-success-bg text-success border-success-border"
                                    : dev.estado === "FINALIZADO"
                                    ? "bg-info-bg text-info border-info-border"
                                    : "bg-warning-bg text-warning border-warning-border"
                            }`}
                        >
                            {dev.estado === "EN_CURSO" && (
                                <span className="w-1.5 h-1.5 rounded-full bg-success-dot animate-pulse"></span>
                            )}
                            {dev.estado.replace(/_/g, " ")}
                        </span>
                    )}
                </div>

                {dev ? (
                    <div className="divide-y divide-border">
                        {/* Resumen Senescyt, Duración y Fechas sobre fondo blanco */}
                        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 pb-5 text-xs">
                            <div>
                                <dt className="text-muted-foreground font-medium">Registro Senescyt</dt>
                                <dd className="flex items-center gap-2 mt-0.5">
                                    <span className="font-mono font-bold text-sm text-foreground">
                                        {dev.registroSenescyt || "En trámite"}
                                    </span>
                                    {dev.registroSenescyt && (
                                        <button
                                            type="button"
                                            onClick={() => copyToClipboard(dev.registroSenescyt!, "Código Senescyt")}
                                            className="text-muted-foreground hover:text-accent-foreground p-0.5 rounded cursor-pointer"
                                            title="Copiar código Senescyt"
                                        >
                                            <Copy className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </dd>
                            </div>

                            <div>
                                <dt className="text-muted-foreground font-medium">Tiempo a Devengar</dt>
                                <dd className="font-semibold text-foreground text-sm mt-0.5">
                                    {dev.tiempoTexto || "No calculado"}
                                </dd>
                            </div>

                            <div>
                                <dt className="text-muted-foreground font-medium">Fecha de Inicio</dt>
                                <dd className="font-semibold text-foreground text-sm mt-0.5">
                                    {formatDate(dev.fechaInicio)}
                                </dd>
                            </div>

                            <div>
                                <dt className="text-muted-foreground font-medium">Fecha Fin Estimada</dt>
                                <dd className="font-semibold text-foreground text-sm mt-0.5">
                                    {formatDate(dev.fechaFinEstimada)}
                                </dd>
                            </div>
                        </dl>

                        {/* Respaldo Documental de Oficios sobre fondo blanco */}
                        <div className="pt-5 space-y-3">
                            <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                                Respaldo Documental y Oficios UGD
                            </h3>
                            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4 text-xs">
                                <div>
                                    <dt className="text-muted-foreground font-medium">Oficio de Notificación</dt>
                                    <dd className="font-mono font-semibold text-foreground text-sm mt-0.5 truncate" title={dev.oficioNotificacion || "—"}>
                                        {dev.oficioNotificacion || "—"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground font-medium">Oficio Acta de Terminación</dt>
                                    <dd className="font-mono font-semibold text-foreground text-sm mt-0.5 truncate" title={dev.oficioActaTerminacion || "—"}>
                                        {dev.oficioActaTerminacion || "—"}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground font-medium">Oficio Cierre de Proyecto</dt>
                                    <dd className="font-mono font-semibold text-foreground text-sm mt-0.5 truncate" title={dev.oficioCierreProyecto || "—"}>
                                        {dev.oficioCierreProyecto || "—"}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    </div>
                ) : (
                    <p className="py-4 text-xs text-muted-foreground italic">
                        No se registra compromiso de devengamiento activo para este estudiante (en período formativo o sin beca de retribución).
                    </p>
                )}
            </div>

            {/* Subsección 2: Adendas Contractuales sin borde exterior redundante */}
            <div className="space-y-3 pt-5 border-t border-border">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary shrink-0" />
                        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Historial de Adendas y Modificaciones
                        </h2>
                    </div>

                    <span className="text-[11px] font-mono text-muted-subtle">
                        {adendas.length} registrada(s)
                    </span>
                </div>

                {adendas.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left border-collapse">
                            <thead className="bg-surface-subtle/60 text-muted-foreground font-bold uppercase text-[10px] tracking-wider border-y border-border">
                                <tr>
                                    <th className="py-2.5 px-3 text-center w-24">Adenda</th>
                                    <th className="py-2.5 px-3">Tipo de Modificación</th>
                                    <th className="py-2.5 px-3 text-center w-32">Plazo Agregado</th>
                                    <th className="py-2.5 px-3">Período de Vigencia Aprobado</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-subtle">
                                {adendas.map((adenda) => (
                                    <tr key={adenda.id || adenda.numeroAdenda} className="hover:bg-surface-subtle/40 transition-colors">
                                        <td className="py-2.5 px-3 text-center">
                                            <span className="font-mono font-bold text-primary bg-accent px-2 py-0.5 rounded-md border border-border-strong text-[11px]">
                                                N° {adenda.numeroAdenda}
                                            </span>
                                        </td>
                                        <td className="py-2.5 px-3 font-semibold text-foreground">
                                            {adenda.tipoModificacion || "Ampliación de Plazo"}
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-mono font-semibold text-foreground">
                                            {adenda.meses ? `+${adenda.meses} meses` : "—"}
                                        </td>
                                        <td className="py-2.5 px-3 text-foreground-muted">
                                            {formatDate(adenda.fechaInicio)} al {formatDate(adenda.fechaFin)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="py-4 text-xs text-muted-foreground italic">
                        El contrato original no registra adendas ni prórrogas formalizadas en el archivo de la UGD.
                    </p>
                )}
            </div>
        </div>
    );
}
