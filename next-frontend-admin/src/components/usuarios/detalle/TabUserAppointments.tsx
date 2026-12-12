"use client";

import React, { useState, useMemo } from "react";
import {
    Calendar,
    CalendarCheck,
    Shield,
    ShieldCheck,
    Sparkles,
    FileText,
    Search,
    X,
    UserCheck,
    RotateCcw,
    Users,
} from "lucide-react";
import { UserDetail, UserAppointment } from "@/services/user.service";
import { getRoleMeta } from "@/lib/role-badge.helper";
import { getAppointmentStatusMeta } from "@/lib/appointment-status.helper";
import { parseMotivoCita } from "@/lib/motivos-cita";
import { CompactPagination } from "@/components/ui/compact-pagination";
import { FilterSelectDropdown, FilterOption } from "@/components/common/FilterSelectDropdown";

export interface TabUserAppointmentsProps {
    user: UserDetail;
    userId: string;
    roleCode: string;
    totalUserAppointments?: number;
    paginatedUserAppointments?: any[];
    safeAppointmentsPage?: number;
    pageSize?: number;
    onPageChange?: (nextPage: number) => void;
    formatDate: (dateString?: string | null) => string;
    onSelectAppointment?: (appointment: any) => void;
}

const APPOINTMENTS_PAGE_SIZE = 4;

export function TabUserAppointments({
    user,
    userId,
    roleCode,
    formatDate,
    onSelectAppointment,
}: TabUserAppointmentsProps) {
    const roleMeta = getRoleMeta(roleCode);

    // Lista completa de turnos del usuario
    const allAppointments = useMemo(() => user.appointments || [], [user.appointments]);
    const totalAppointments = allAppointments.length;

    // Estados de filtros internos
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedRep, setSelectedRep] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);

    // Opciones para el selector de asesor UGD
    const repOptions: FilterOption[] = useMemo(() => {
        const map = new Map<string, number>();
        allAppointments.forEach((a) => {
            const rep = (a.representative || "Sin Asesor").trim();
            map.set(rep, (map.get(rep) || 0) + 1);
        });
        return Array.from(map.entries()).map(([key, count]) => ({
            key,
            label: key,
            count,
        }));
    }, [allAppointments]);

    // Filtrado dinámico por búsqueda de texto y asesor
    const filteredAppointments = useMemo(() => {
        return allAppointments.filter((a) => {
            // Filtro por Asesor UGD
            if (selectedRep !== "all") {
                const rep = (a.representative || "Sin Asesor").trim();
                if (rep !== selectedRep) return false;
            }

            // Filtro de texto (fecha, motivo, notas, asesor)
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const matchDate = (a.date || "").toLowerCase().includes(q);
                const matchTime = (a.startTime || "").toLowerCase().includes(q);
                const matchSubject = (a.subject || "").toLowerCase().includes(q);
                const matchNotes = (a.notes || "").toLowerCase().includes(q);
                const matchRep = (a.representative || "").toLowerCase().includes(q);
                return matchDate || matchTime || matchSubject || matchNotes || matchRep;
            }

            return true;
        });
    }, [allAppointments, selectedRep, searchQuery]);

    // Paginación de resultados filtrados
    const totalFiltered = filteredAppointments.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / APPOINTMENTS_PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedList = useMemo(() => {
        const start = (safePage - 1) * APPOINTMENTS_PAGE_SIZE;
        return filteredAppointments.slice(start, start + APPOINTMENTS_PAGE_SIZE);
    }, [filteredAppointments, safePage]);

    const hasActiveFilters = searchQuery.trim() !== "" || selectedRep !== "all";

    const handleClearFilters = () => {
        setSearchQuery("");
        setSelectedRep("all");
        setCurrentPage(1);
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-0">
            {/* Columna Izquierda: Citas Presenciales con Filtros y Paginación */}
            <div className="space-y-4 lg:pr-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <CalendarCheck className="w-4 h-4 text-primary shrink-0" />
                        <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Citas Presenciales
                        </h2>
                    </div>

                    {totalAppointments > 0 && (
                        <span className="text-[11px] font-mono text-muted-subtle">
                            {totalAppointments} {totalAppointments === 1 ? "cita" : "citas"}
                        </span>
                    )}
                </div>

                {totalAppointments > 0 ? (
                    <div className="space-y-3">
                        {/* Barra de Filtros Compacta */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            <div className="relative flex-1">
                                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    placeholder="Buscar por fecha, motivo o acuerdos..."
                                    className="w-full h-9 pl-8 pr-7 text-xs bg-surface-subtle/60 focus:bg-card rounded-xl border border-border focus:border-primary focus:outline-none transition-colors placeholder:text-muted-foreground text-foreground"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchQuery("");
                                            setCurrentPage(1);
                                        }}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
                                        title="Borrar búsqueda"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>

                            {repOptions.length > 1 && (
                                <FilterSelectDropdown
                                    title="Filtrar por Asesor"
                                    icon={UserCheck}
                                    selectedKey={selectedRep}
                                    onSelect={(key) => {
                                        setSelectedRep(key);
                                        setCurrentPage(1);
                                    }}
                                    allOptionLabel="Todos los Asesores"
                                    allOptionCount={totalAppointments}
                                    options={repOptions}
                                    selectedLabel={selectedRep === "all" ? "Todos los asesores" : selectedRep}
                                    selectedCount={selectedRep === "all" ? totalAppointments : repOptions.find((o) => o.key === selectedRep)?.count}
                                    className="w-full sm:w-auto"
                                    menuWidthClassName="w-64"
                                />
                            )}
                        </div>

                        {hasActiveFilters && (
                            <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                                <span>
                                    Mostrando {totalFiltered} de {totalAppointments} {totalAppointments === 1 ? "cita" : "citas"}
                                </span>
                                <button
                                    type="button"
                                    onClick={handleClearFilters}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                                >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Limpiar filtros</span>
                                </button>
                            </div>
                        )}

                        {/* Lista plana de citas */}
                        {totalFiltered > 0 ? (
                            <div className="space-y-3">
                                <div className="divide-y divide-border-subtle border-y border-border">
                                    {paginatedList.map((a: UserAppointment) => {
                                        const statusMeta = getAppointmentStatusMeta(a.status);
                                        const motivo = parseMotivoCita(a.subject);

                                        return (
                                            <div
                                                key={a.id}
                                                className="py-3 px-2 -mx-2 rounded-lg hover:bg-surface-subtle/50 transition-colors text-xs space-y-1.5"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="font-mono font-bold text-foreground flex items-center gap-1.5">
                                                        <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                                                        {a.date} ({a.startTime})
                                                    </span>
                                                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                                        {a.participationRole === "ACOMPANANTE" ? (
                                                            <span
                                                                title={a.titularName ? `Solicitante titular: ${a.titularName}` : "Participación en reunión grupal"}
                                                                className="inline-flex items-center gap-1 text-[10px] font-semibold bg-info-bg text-info border border-info-border px-1.5 py-0.5 rounded-md"
                                                            >
                                                                <Users className="w-3 h-3" />
                                                                <span>Grupal</span>
                                                            </span>
                                                        ) : a.participants && a.participants.length > 0 ? (
                                                            <span
                                                                title={`Acompañantes: ${a.participants.map((p) => p.nombre).join(", ")}`}
                                                                className="inline-flex items-center gap-1 text-[10px] font-semibold bg-info-bg text-info border border-info-border px-1.5 py-0.5 rounded-md"
                                                            >
                                                                <Users className="w-3 h-3" />
                                                                <span>+{a.participants.length}</span>
                                                            </span>
                                                        ) : null}

                                                        {a.notes && (
                                                            <span
                                                                title="Esta cita cuenta con acuerdos y notas registradas"
                                                                className="inline-flex items-center gap-1 text-[10px] font-medium text-foreground-soft bg-surface-subtle px-1.5 py-0.5 rounded-md border border-border"
                                                            >
                                                                <FileText className="w-3 h-3 text-primary" />
                                                                <span>Con acuerdos</span>
                                                            </span>
                                                        )}

                                                        <span
                                                            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusMeta.badgeClass}`}
                                                        >
                                                            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                                                            <span>{statusMeta.label}</span>
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="space-y-0.5">
                                                    {motivo.hasCategoria && motivo.categoria ? (
                                                        <div className="space-y-0.5" title={a.subject}>
                                                            <span className="inline-block max-w-full truncate px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-accent text-accent-foreground border border-border-strong">
                                                                {motivo.categoria}
                                                            </span>
                                                            <p className="text-foreground font-medium line-clamp-2 leading-snug">
                                                                {motivo.detalle}
                                                            </p>
                                                        </div>
                                                    ) : (
                                                        <p className="text-foreground-soft font-medium truncate" title={a.subject}>
                                                            {motivo.detalle || a.subject}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex items-center justify-between gap-2 pt-0.5">
                                                    <div className="min-w-0 flex items-center gap-2 text-[11px] text-muted-foreground">
                                                        <span className="truncate">Asesor: {a.representative}</span>
                                                        <span className="text-border-strong">·</span>
                                                        <span className="font-mono text-[10px] shrink-0">#{a.id}</span>
                                                    </div>

                                                    {onSelectAppointment && (
                                                        <button
                                                            type="button"
                                                            onClick={() => onSelectAppointment(a)}
                                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer shrink-0"
                                                        >
                                                            <FileText className="w-3 h-3" />
                                                            <span>Ver detalles</span>
                                                        </button>
                                                    )}
                                                </div>

                                                {a.participationRole === "ACOMPANANTE" && a.titularName && (
                                                    <p className="text-[11px] text-info">
                                                        Titular del turno: {a.titularName}
                                                    </p>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                <CompactPagination
                                    currentPage={safePage}
                                    totalItems={totalFiltered}
                                    pageSize={APPOINTMENTS_PAGE_SIZE}
                                    onPageChange={setCurrentPage}
                                    itemLabel="citas"
                                />
                            </div>
                        ) : (
                            <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                                <p>No se encontraron citas que coincidan con los filtros aplicados.</p>
                                <button
                                    type="button"
                                    onClick={handleClearFilters}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border text-foreground hover:bg-surface-hover text-xs font-semibold cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5 text-primary" />
                                    <span>Restablecer búsqueda</span>
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <p className="py-6 text-xs text-muted-foreground italic">
                        Este usuario no registra citas ni turnos presenciales agendados.
                    </p>
                )}
            </div>

            {/* Columna Derecha: Seguridad y Privilegios RBAC (secciones planas con divide-y) */}
            <div className="space-y-4 pt-6 lg:pt-0 border-t lg:border-t-0 lg:border-l border-border lg:pl-6">
                <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Seguridad y Privilegios
                    </h2>
                </div>

                <div className="divide-y divide-border text-xs">
                    <div className="pb-4 space-y-1.5">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                            Rol del Sistema
                        </span>
                        <div className="flex items-center gap-2 pt-0.5">
                            <span
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-md border ${roleMeta.bgClass} ${roleMeta.borderClass} ${roleMeta.textClass}`}
                            >
                                <Shield className="w-3 h-3" />
                                {roleMeta.label}
                            </span>
                        </div>
                        {user.role_description && (
                            <p className="text-xs text-muted-foreground pt-1">{user.role_description}</p>
                        )}
                    </div>

                    <div className="py-4 space-y-2">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                            Permisos Activos ({user.permissionsDetailed?.length || (user.permissions?.length ?? 0)})
                        </span>
                        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                            {roleCode === "DESARROLLADOR" ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success bg-success-bg px-2 py-0.5 rounded-md border border-success-border">
                                    <Sparkles className="w-3 h-3 text-success-dot" />
                                    Acceso Total Superadministrador
                                </span>
                            ) : user.permissionsDetailed && user.permissionsDetailed.length > 0 ? (
                                user.permissionsDetailed.map((p) => (
                                    <span
                                        key={p.code}
                                        title={p.description || p.name}
                                        className="inline-flex items-center text-[10px] font-mono text-foreground-soft bg-surface-subtle px-2 py-0.5 rounded border border-border"
                                    >
                                        {p.code}
                                    </span>
                                ))
                            ) : user.permissions && user.permissions.length > 0 ? (
                                user.permissions.map((code: string) => (
                                    <span
                                        key={code}
                                        className="inline-flex items-center text-[10px] font-mono text-foreground-soft bg-surface-subtle px-2 py-0.5 rounded border border-border"
                                    >
                                        {code}
                                    </span>
                                ))
                            ) : (
                                <span className="text-xs text-muted-subtle italic">Sin permisos especiales configurados</span>
                            )}
                        </div>
                    </div>

                    <div className="pt-4 space-y-2 text-xs text-foreground-muted">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                            Auditoría de Cuenta
                        </span>
                        <div className="flex justify-between">
                            <span>ID Interno:</span>
                            <span className="font-mono text-foreground">{String(user.id)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Fecha Creación:</span>
                            <span className="text-foreground">{formatDate(user.created_at)}</span>
                        </div>
                        {user.updated_at && (
                            <div className="flex justify-between">
                                <span>Última Actualización:</span>
                                <span className="text-foreground">{formatDate(user.updated_at)}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}