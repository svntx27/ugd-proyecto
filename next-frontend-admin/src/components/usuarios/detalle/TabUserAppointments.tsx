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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Columna Izquierda: Citas Presenciales con Filtros y Paginación */}
            <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-accent text-accent-foreground border border-border-strong">
                            <CalendarCheck className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-foreground">Citas Presenciales</h2>
                            <p className="text-xs text-muted-foreground">Historial y seguimiento de turnos presenciales</p>
                        </div>
                    </div>

                    {totalAppointments > 0 && (
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-surface-subtle text-foreground-soft border border-border">
                            {totalAppointments} {totalAppointments === 1 ? "cita" : "citas"}
                        </span>
                    )}
                </div>

                {totalAppointments > 0 ? (
                    <div className="space-y-3.5">
                        {/* Barra de Filtros Compacta Reutilizable */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                            {/* Buscador por fecha, motivo o acuerdos */}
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
                                    className="w-full pl-8 pr-7 py-2 text-xs bg-surface-subtle hover:bg-card focus:bg-card rounded-xl border border-border focus:border-primary focus:outline-none transition-colors shadow-2xs placeholder:text-muted-foreground text-foreground"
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

                            {/* Dropdown reutilizable de Asesor UGD */}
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

                        {/* Mensaje de conteo o filtros activos */}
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

                        {/* Lista de citas */}
                        {totalFiltered > 0 ? (
                            <div className="space-y-2.5">
                                {paginatedList.map((a: UserAppointment) => {
                                    const statusMeta = getAppointmentStatusMeta(a.status);

                                    return (
                                        <div
                                            key={a.id}
                                            className="p-3.5 bg-surface-subtle hover:bg-card transition-colors rounded-xl border border-border text-xs space-y-2 shadow-2xs"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-foreground flex items-center gap-1.5">
                                                    <Calendar className="w-3.5 h-3.5 text-primary" />
                                                    {a.date} ({a.startTime})
                                                </span>
                                                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                                    {a.participationRole === "ACOMPANANTE" ? (
                                                        <span
                                                            title={a.titularName ? `Solicitante titular: ${a.titularName}` : "Participación en reunión grupal"}
                                                            className="inline-flex items-center gap-1 text-[10px] font-semibold bg-info-bg text-info border border-info-border px-2 py-0.5 rounded-md"
                                                        >
                                                            <Users className="w-3 h-3" />
                                                            <span>Reunión grupal</span>
                                                        </span>
                                                    ) : a.participants && a.participants.length > 0 ? (
                                                        <span
                                                            title={`Acompañantes: ${a.participants.map((p) => p.nombre).join(", ")}`}
                                                            className="inline-flex items-center gap-1 text-[10px] font-semibold bg-info-bg text-info border border-info-border px-2 py-0.5 rounded-md"
                                                        >
                                                            <Users className="w-3 h-3" />
                                                            <span>Grupal (+{a.participants.length})</span>
                                                        </span>
                                                    ) : null}

                                                    {/* Indicador sutil de Acuerdos sin abuso de píldoras */}
                                                    {a.notes && (
                                                        <span
                                                            title="Esta cita cuenta con acuerdos y notas registradas"
                                                            className="inline-flex items-center gap-1 text-[10px] font-medium text-foreground-soft bg-surface-hover px-2 py-0.5 rounded-md border border-border"
                                                        >
                                                            <FileText className="w-3 h-3 text-primary" />
                                                            <span>Con acuerdos</span>
                                                        </span>
                                                    )}

                                                    {/* Badge de estado con tokens institucionales de globals.css */}
                                                    <span
                                                        className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md border ${statusMeta.badgeClass}`}
                                                    >
                                                        <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                                                        <span>{statusMeta.label}</span>
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="space-y-0.5">
                                                <p className="text-foreground-muted truncate">Motivo: {a.subject}</p>
                                                <p className="text-[11px] text-muted-foreground">Asesor: {a.representative}</p>
                                                {a.participationRole === "ACOMPANANTE" && a.titularName && (
                                                    <p className="text-[11px] text-info">
                                                        Titular del turno: {a.titularName}
                                                    </p>
                                                )}
                                            </div>

                                            {onSelectAppointment && (
                                                <div className="pt-2 border-t border-border/50 flex items-center justify-between">
                                                    <span className="text-[10px] text-muted-foreground font-mono">Turno #{a.id}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => onSelectAppointment(a)}
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-semibold transition-colors cursor-pointer"
                                                    >
                                                        <FileText className="w-3.5 h-3.5" />
                                                        <span>Ver detalles</span>
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}

                                <CompactPagination
                                    currentPage={safePage}
                                    totalItems={totalFiltered}
                                    pageSize={APPOINTMENTS_PAGE_SIZE}
                                    onPageChange={setCurrentPage}
                                    itemLabel="citas"
                                />
                            </div>
                        ) : (
                            <div className="p-8 text-center rounded-2xl border border-dashed border-border bg-surface-subtle/50 text-xs text-muted-foreground space-y-2">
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
                    <div className="p-8 text-center rounded-2xl border border-dashed border-border bg-surface-subtle/50 text-xs text-muted-foreground">
                        Este usuario no registra citas ni turnos presenciales agendados.
                    </div>
                )}
            </div>

            {/* Columna Derecha: Seguridad y Privilegios RBAC */}
            <div className="space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-border-subtle">
                    <div className="p-2 rounded-xl bg-accent text-accent-foreground border border-border-strong">
                        <ShieldCheck className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-foreground">Seguridad y Privilegios</h2>
                        <p className="text-xs text-muted-foreground">Modelo RBAC y auditoría de cuenta</p>
                    </div>
                </div>

                <div className="space-y-4 text-xs">
                    <div className="p-4 bg-surface-subtle rounded-xl border border-border space-y-1">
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

                    <div className="p-4 bg-surface-subtle rounded-xl border border-border space-y-2">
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
                                        className="inline-flex items-center text-[10px] font-mono text-foreground-soft bg-card px-2 py-0.5 rounded border border-border"
                                    >
                                        {p.code}
                                    </span>
                                ))
                            ) : user.permissions && user.permissions.length > 0 ? (
                                user.permissions.map((code: string) => (
                                    <span
                                        key={code}
                                        className="inline-flex items-center text-[10px] font-mono text-foreground-soft bg-card px-2 py-0.5 rounded border border-border"
                                    >
                                        {code}
                                    </span>
                                ))
                            ) : (
                                <span className="text-xs text-muted-subtle italic">Sin permisos especiales configurados</span>
                            )}
                        </div>
                    </div>

                    <div className="p-4 bg-surface-subtle rounded-xl border border-border space-y-1.5 text-xs text-foreground-muted">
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