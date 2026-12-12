"use client";

import { useEffect, useState, useMemo } from "react";
import { AppointmentService, Representative, Appointment } from "@/services/appointment.service";
import { AuthService } from "@/services/auth.service";
import { UserCheck, CalendarCheck, ChevronLeft, ChevronRight, Clock, Plus, Calendar, CheckCircle2 } from "lucide-react";
import { getAppointmentStatusMeta } from "@/lib/appointment-status.helper";
import { CompactPagination } from "@/components/ui/compact-pagination";
import { parseMotivoCita } from "@/lib/motivos-cita";
import {
    getAppointmentRoleMeta,
    getRepresentativeRoleMeta,
    RoleMeta,
} from "@/lib/role-badge.helper";

const ROLE_DOT_ORDER = ["DIRECTOR", "ANALISTA_PROCESOS", "ANALISTA_TECNICO", "DESARROLLADOR"];

const PERIOD_PAGE_SIZE = 4;

function parseLocalDate(dateStr: unknown): Date {
    if (!dateStr) return new Date();
    const cleanDateStr = String(dateStr).split('T')[0];
    const [year, month, day] = cleanDateStr.split('-');
    return new Date(Number(year), Number(month) - 1, Number(day));
}

interface RightPanelProps {
    currentViewDate?: Date;
    setCurrentViewDate?: React.Dispatch<React.SetStateAction<Date>>;
    selectedRepId?: string;
    setSelectedRepId?: React.Dispatch<React.SetStateAction<string>>;
    onSelectAppointment?: (app: Appointment) => void;
    onRequestNewAppointment?: () => void;
}

export function RightPanel({
    currentViewDate = new Date(),
    setCurrentViewDate,
    selectedRepId = "all",
    setSelectedRepId,
    onSelectAppointment,
    onRequestNewAppointment
}: RightPanelProps) {
    const [labs, setLabs] = useState<Representative[]>([]);
    const [reservations, setReservations] = useState<Appointment[]>([]);
    const [periodPagination, setPeriodPagination] = useState<{ scopeKey: string; page: number }>({
        scopeKey: "",
        page: 1,
    });

    const today = new Date();
    const days = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sa"];
    const monthNames = [
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];

    useEffect(() => {
        if (!AuthService.isAuthenticated()) return;

        const fetchData = async () => {
            if (!AuthService.isAuthenticated()) return;
            try {
                const [labsData, resData] = await Promise.all([
                    AppointmentService.listRepresentatives(),
                    AppointmentService.getAppointments()
                ]);
                setLabs(labsData);
                setReservations(resData);
            } catch (error) {
                console.error("Error fetching right panel data", error);
            }
        };

        fetchData();

        const handleSync = (event: Event) => {
            const customEvent = event as CustomEvent<Appointment[]>;
            if (customEvent.detail) {
                setReservations(customEvent.detail);
            }
        };

        window.addEventListener("ugd:appointments-synced", handleSync);
        return () => window.removeEventListener("ugd:appointments-synced", handleSync);
    }, []);

    const year = currentViewDate.getFullYear();
    const month = currentViewDate.getMonth();

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const miniDates = Array.from({ length: 42 }, (_, i) => {
        if (i < firstDayOfMonth) {
            return {
                day: prevMonthDays - firstDayOfMonth + i + 1,
                type: "prev",
                dateObj: new Date(year, month - 1, prevMonthDays - firstDayOfMonth + i + 1)
            };
        }
        if (i >= firstDayOfMonth + daysInMonth) {
            return {
                day: i - firstDayOfMonth - daysInMonth + 1,
                type: "next",
                dateObj: new Date(year, month + 1, i - firstDayOfMonth - daysInMonth + 1)
            };
        }
        return {
            day: i - firstDayOfMonth + 1,
            type: "current",
            dateObj: new Date(year, month, i - firstDayOfMonth + 1)
        };
    });

    const representativesById = useMemo(() => {
        const map = new Map<string, Representative>();
        labs.forEach((rep) => map.set(String(rep.id), rep));
        return map;
    }, [labs]);

    // Roles únicos con citas por fecha (dinámico según el filtro de representante activo)
    const dateRoleMetasMap = useMemo(() => {
        const map = new Map<string, Map<string, RoleMeta>>();
        reservations.forEach((r) => {
            if (!r.fecha) return;
            if (selectedRepId !== "all" && String(r.representative_id || r.lab_id) !== selectedRepId) {
                return;
            }
            const dateKey = String(r.fecha).split("T")[0];
            const roleMeta = getAppointmentRoleMeta(r, representativesById);
            let rolesForDay = map.get(dateKey);
            if (!rolesForDay) {
                rolesForDay = new Map<string, RoleMeta>();
                map.set(dateKey, rolesForDay);
            }
            if (!rolesForDay.has(roleMeta.code)) {
                rolesForDay.set(roleMeta.code, roleMeta);
            }
        });

        const result = new Map<string, RoleMeta[]>();
        map.forEach((rolesMap, dateKey) => {
            const sorted = Array.from(rolesMap.values())
                .sort((a, b) => {
                    const idxA = ROLE_DOT_ORDER.indexOf(a.code);
                    const idxB = ROLE_DOT_ORDER.indexOf(b.code);
                    const rankA = idxA === -1 ? 99 : idxA;
                    const rankB = idxB === -1 ? 99 : idxB;
                    return rankA - rankB;
                })
                .slice(0, 4);
            result.set(dateKey, sorted);
        });
        return result;
    }, [reservations, selectedRepId, representativesById]);

    // Citas filtradas del mes activo
    const currentMonthReservations = useMemo(() => {
        return reservations
            .filter(r => {
                if (!r.fecha) return false;
                const resDate = parseLocalDate(r.fecha);
                const matchesMonth = resDate.getMonth() === month && resDate.getFullYear() === year;
                if (!matchesMonth) return false;

                if (selectedRepId !== "all") {
                    return String(r.representative_id || r.lab_id) === selectedRepId;
                }
                return true;
            })
            .sort((a, b) => {
                const dA = parseLocalDate(a.fecha).getTime();
                const dB = parseLocalDate(b.fecha).getTime();
                if (dA !== dB) return dA - dB;
                return String(a.hora_inicio).localeCompare(String(b.hora_inicio));
            });
    }, [reservations, month, year, selectedRepId]);

    const periodScopeKey = `${year}-${month}-${selectedRepId}`;
    const totalPeriodPages = Math.max(1, Math.ceil(currentMonthReservations.length / PERIOD_PAGE_SIZE));
    const rawPeriodPage = periodPagination.scopeKey === periodScopeKey ? periodPagination.page : 1;
    const safePeriodPage = Math.min(rawPeriodPage, totalPeriodPages);
    const paginatedMonthReservations = currentMonthReservations.slice(
        (safePeriodPage - 1) * PERIOD_PAGE_SIZE,
        safePeriodPage * PERIOD_PAGE_SIZE
    );

    const handleMiniDayClick = (dateObj: Date) => {
        setCurrentViewDate?.(new Date(dateObj));
    };

    const handlePrevMonth = () => {
        setCurrentViewDate?.(new Date(year, month - 1, 1));
    };

    const handleNextMonth = () => {
        setCurrentViewDate?.(new Date(year, month + 1, 1));
    };

    return (
        <aside className="w-full lg:w-80 xl:w-[336px] shrink-0 border-t lg:border-t-0 lg:border-l border-border bg-surface-subtle/25 flex flex-col divide-y divide-border overflow-y-auto no-scrollbar">
            {/* 1. Minicalendario dinámico por rol */}
            <section className="p-4">
                <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={handlePrevMonth}
                            className="p-1 hover:bg-surface-hover rounded-md text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            title="Mes anterior"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <h3 className="font-serif font-bold text-foreground text-sm capitalize px-1">
                            {monthNames[month]} {year}
                        </h3>
                        <button
                            type="button"
                            onClick={handleNextMonth}
                            className="p-1 hover:bg-surface-hover rounded-md text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            title="Mes siguiente"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>

                    <span className="text-[11px] font-medium text-foreground-muted">
                        {currentMonthReservations.length} {currentMonthReservations.length === 1 ? "cita" : "citas"}
                    </span>
                </div>

                <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
                    {days.map(d => (
                        <div key={d} className="text-muted-subtle font-bold text-[10px] uppercase py-1 select-none">
                            {d}
                        </div>
                    ))}
                    {miniDates.map((item, i) => {
                        const isTodayDate = item.type === 'current' &&
                            item.day === today.getDate() &&
                            month === today.getMonth() &&
                            year === today.getFullYear();

                        const isSelectedDate = item.type === 'current' &&
                            item.day === currentViewDate.getDate() &&
                            month === currentViewDate.getMonth() &&
                            year === currentViewDate.getFullYear();

                        const dateKey = `${item.dateObj.getFullYear()}-${String(item.dateObj.getMonth() + 1).padStart(2, '0')}-${String(item.day).padStart(2, '0')}`;
                        const dayRoleMetas = dateRoleMetasMap.get(dateKey) || [];

                        return (
                            <button
                                key={i}
                                type="button"
                                onClick={() => handleMiniDayClick(item.dateObj)}
                                title={
                                    dayRoleMetas.length > 0
                                        ? `Citas: ${dayRoleMetas.map((rm) => rm.shortLabel).join(", ")}`
                                        : undefined
                                }
                                className={`flex flex-col justify-center items-center w-8 h-9 mx-auto rounded-lg text-xs transition-colors relative cursor-pointer
                                    ${isTodayDate
                                        ? 'bg-primary text-white font-bold'
                                        : isSelectedDate
                                        ? 'bg-accent text-foreground font-bold'
                                        : item.type === 'current'
                                        ? 'text-foreground-soft hover:bg-surface-hover font-medium'
                                        : 'text-muted-subtle/50 hover:bg-surface-hover/50'
                                    }
                                `}
                            >
                                <span className="leading-none">{item.day}</span>
                                <span className="flex items-center justify-center gap-0.5 mt-1 h-1.5">
                                    {dayRoleMetas.map((roleMeta) => (
                                        <span
                                            key={roleMeta.code}
                                            className={`w-1.5 h-1.5 rounded-full ${roleMeta.dotClass} ${
                                                isTodayDate
                                                    ? "ring-1 ring-white/55"
                                                    : isSelectedDate
                                                    ? "ring-1 ring-white/75"
                                                    : ""
                                            }`}
                                        />
                                    ))}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* 2. Equipo UGD & Filtro Rápido (ítems planos sin bordes) */}
            <section className="p-4 space-y-2">
                <div className="flex justify-between items-center px-1">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Equipo UGD
                    </h3>
                    <span className="text-[11px] text-muted-subtle font-mono">
                        {labs.length}
                    </span>
                </div>

                <div className="flex flex-col gap-0.5">
                    <button
                        type="button"
                        onClick={() => setSelectedRepId?.("all")}
                        className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors text-left cursor-pointer ${
                            selectedRepId === "all"
                                ? "bg-accent/70 text-foreground font-semibold"
                                : "text-foreground-muted hover:bg-surface-hover/70 hover:text-foreground font-medium"
                        }`}
                    >
                        <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-md bg-surface-hover flex items-center justify-center text-foreground-soft font-bold text-[9px] shrink-0">
                                ALL
                            </span>
                            <span className="truncate">Todos los Representantes</span>
                        </div>
                        <span className="text-[11px] font-mono font-semibold text-foreground-muted shrink-0 ml-2">
                            {reservations.length}
                        </span>
                    </button>

                    {labs.map((rep) => {
                        const repCount = reservations.filter(r => String(r.representative_id || r.lab_id) === String(rep.id)).length;
                        const isSelected = selectedRepId === String(rep.id);
                        const roleMeta = getRepresentativeRoleMeta(rep);

                        return (
                            <button
                                key={rep.id}
                                type="button"
                                onClick={() => setSelectedRepId?.(isSelected ? "all" : String(rep.id))}
                                className={`flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors text-left cursor-pointer ${
                                    isSelected
                                        ? "bg-accent/70 text-foreground font-semibold"
                                        : "text-foreground-muted hover:bg-surface-hover/70 hover:text-foreground font-medium"
                                }`}
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                        className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-[11px] shrink-0 relative ${roleMeta.bgClass} ${roleMeta.textClass}`}
                                        title={roleMeta.label}
                                    >
                                        {rep.nombre.charAt(0).toUpperCase()}
                                        <span className={`w-2 h-2 rounded-full absolute -bottom-0.5 -right-0.5 ring-1 ring-white ${roleMeta.dotClass}`} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="truncate text-foreground leading-tight">{rep.nombre}</p>
                                        <p className="text-[10px] text-muted-foreground truncate leading-tight mt-0.5">
                                            {rep.title || roleMeta.label}
                                        </p>
                                    </div>
                                </div>
                                <span className={`text-[11px] font-mono font-semibold shrink-0 ml-2 ${roleMeta.textClass}`}>
                                    {repCount}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* 3. Citas de la Agenda del Periodo (ítems planos con barra de rol) */}
            <section className="p-4 flex-1 flex flex-col min-h-[220px]">
                <div className="flex justify-between items-center mb-2.5 px-1">
                    <div>
                        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Citas del Periodo
                        </h3>
                        <p className="text-[11px] text-muted-subtle capitalize">
                            {monthNames[month]} {year}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => onRequestNewAppointment?.()}
                        className="p-1.5 hover:bg-surface-hover rounded-lg text-primary transition-colors cursor-pointer"
                        title="Agendar nueva cita"
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                </div>

                {currentMonthReservations.length === 0 ? (
                    <div className="text-center py-8 flex flex-col items-center justify-center space-y-2 my-auto">
                        <Calendar className="w-5 h-5 text-muted-subtle" />
                        <p className="text-xs font-semibold text-foreground">Sin citas en este mes</p>
                        <p className="text-[11px] text-muted-subtle max-w-[190px]">
                            No hay citas agendadas para el filtro actual.
                        </p>
                        <button
                            type="button"
                            onClick={() => onRequestNewAppointment?.()}
                            className="text-xs font-semibold text-primary hover:underline pt-1 cursor-pointer"
                        >
                            + Agendar Cita
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="flex flex-col divide-y divide-border-subtle">
                            {paginatedMonthReservations.map((res) => {
                                const dateParsed = parseLocalDate(res.fecha);
                                const dayNum = dateParsed.getDate();
                                const monthAbbr = dateParsed.toLocaleDateString('es-ES', { month: 'short' });
                                const statusMeta = getAppointmentStatusMeta(res.estado);
                                const roleMeta = getAppointmentRoleMeta(res, representativesById);
                                const motivo = parseMotivoCita(res.materia);

                                return (
                                    <button
                                        key={res.id}
                                        type="button"
                                        onClick={() => onSelectAppointment?.(res)}
                                        className="w-full py-2.5 px-2 -mx-1 rounded-lg hover:bg-surface-hover/70 transition-colors cursor-pointer flex items-center gap-2.5 text-left group"
                                    >
                                        <span
                                            className={`w-1 self-stretch rounded-full shrink-0 ${roleMeta.dotClass}`}
                                            title={roleMeta.label}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[11px] font-mono font-semibold text-foreground-muted">
                                                    {dayNum} {monthAbbr} · {res.hora_inicio}
                                                </span>
                                                <span
                                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusMeta.dotClass}`}
                                                    title={statusMeta.label}
                                                />
                                            </div>
                                            <h4
                                                className="font-semibold text-xs text-foreground truncate group-hover:text-primary-deep mt-0.5"
                                                title={res.materia}
                                            >
                                                {motivo.detalle || res.materia}
                                            </h4>
                                            <p className={`text-[11px] truncate mt-0.5 ${roleMeta.textClass}`}>
                                                {res.representative_nombre || `UGD ID: ${res.representative_id || res.lab_id}`}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        <CompactPagination
                            currentPage={safePeriodPage}
                            totalItems={currentMonthReservations.length}
                            pageSize={PERIOD_PAGE_SIZE}
                            onPageChange={(nextPage) =>
                                setPeriodPagination({ scopeKey: periodScopeKey, page: nextPage })
                            }
                            itemLabel="citas"
                            className="mt-3 pt-2"
                        />
                    </>
                )}
            </section>
        </aside>
    );
}
