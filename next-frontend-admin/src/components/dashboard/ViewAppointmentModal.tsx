"use client";

import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetBody,
    SheetTitle,
    SheetDescription,
    SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Appointment } from "@/services/appointment.service";
import { Eye, Trash2, Mail, Building2, Calendar, Clock, User, Loader2, FileText, CheckCircle2 } from "lucide-react";
import { getAppointmentStatusMeta } from "@/lib/appointment-status.helper";

interface ViewAppointmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    appointment: Appointment | null;
    onDelete: (id: number) => void;
    isDeleting?: boolean;
    onOpenFullscreen?: (app: Appointment) => void;
}

const getInitials = (name?: string | null) => {
    if (!name) return "UG";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
};

export function ViewAppointmentModal({
    isOpen,
    onClose,
    appointment,
    onDelete,
    isDeleting = false,
    onOpenFullscreen,
}: ViewAppointmentModalProps) {
    if (!appointment) return null;

    const statusMeta = getAppointmentStatusMeta(appointment.estado);

    // Solo se permite cancelar si la cita está confirmada/vigente (no finalizada)
    const canCancel = statusMeta.code === 'ACTIVE';

    // Descripción contextual
    let descriptionText = "Registro oficial de atención presencial en la UGD.";
    if (canCancel) {
        descriptionText = "Revisa la información de la cita presencial o cancélala si es necesario.";
    } else if (statusMeta.code === 'COMPLETED') {
        descriptionText = "Registro histórico de cita presencial finalizada.";
    }

    // Formateo de fecha sin desfase de zona horaria
    const formattedDate = (() => {
        if (!appointment.fecha) return "No especificada";
        const cleanDate = String(appointment.fecha).split('T')[0];
        const parts = cleanDate.split('-');
        if (parts.length === 3) {
            const [y, m, d] = parts;
            return new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString('es-ES', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }
        return cleanDate;
    })();

    const solicitanteNombre = appointment.usuario_nombre || appointment.user_nombre || null;
    const solicitanteEmail = appointment.usuario_email || appointment.user_email || null;
    const repNombre = appointment.representative_nombre || appointment.lab_nombre || `ID: ${appointment.representative_id || appointment.lab_id}`;

    return (
        <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()} preventClose={isDeleting}>
            <SheetContent size="lg" className="p-0 overflow-hidden">
                <SheetHeader className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 mb-0 border-b border-border-subtle pr-12">
                    <div className="flex items-start gap-3">
                        <div className="p-2.5 sm:p-3 rounded-2xl bg-gold-light border border-gold-border text-gold shadow-2xs shrink-0">
                            <Eye className="w-5 h-5 sm:w-6 sm:h-6 text-gold" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center flex-wrap gap-2">
                                <SheetTitle className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
                                    Ficha de Cita Presencial
                                </SheetTitle>
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusMeta.badgeClass} shrink-0`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                                    {statusMeta.label}
                                </span>
                            </div>
                            <SheetDescription className="text-xs text-muted-foreground">
                                {descriptionText}
                            </SheetDescription>
                        </div>
                    </div>
                </SheetHeader>

                <SheetBody className="px-5 sm:px-6 py-4 space-y-4 text-sm">
                    {/* Ficha del Solicitante (Doctorando) */}
                    <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-border shadow-2xs space-y-2.5">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                            Información del Solicitante
                        </span>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-accent border border-border-strong text-accent-foreground font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                                {getInitials(solicitanteNombre)}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="font-bold text-sm sm:text-base text-foreground truncate">
                                        {solicitanteNombre || "Estudiante UCE"}
                                    </p>
                                    <span className="text-[10px] font-mono font-medium text-foreground-muted bg-surface-hover px-1.5 py-0.5 rounded border border-border shrink-0">
                                        ID #{appointment.id}
                                    </span>
                                </div>
                                <p className="text-xs text-foreground-muted flex items-center gap-1.5 mt-0.5 truncate">
                                    <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                    <span className="truncate">{solicitanteEmail || "Correo no registrado"}</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Detalles de la Atención y Agenda */}
                    <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-border shadow-2xs space-y-3">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                            Detalles del Turno
                        </span>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle space-y-1">
                                <span className="text-[10px] text-muted-foreground font-medium block">Representante Asignado</span>
                                <p className="font-semibold text-foreground flex items-center gap-1.5 truncate">
                                    <User className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span className="truncate">{repNombre}</span>
                                </p>
                            </div>

                            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle space-y-1">
                                <span className="text-[10px] text-muted-foreground font-medium block">Sede Institucional</span>
                                <p className="font-semibold text-foreground flex items-center gap-1.5 truncate">
                                    <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span>Unidad de Gestión de Doctorados</span>
                                </p>
                            </div>

                            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle space-y-1">
                                <span className="text-[10px] text-muted-foreground font-medium block">Fecha del Turno</span>
                                <p className="font-semibold text-foreground flex items-center gap-1.5 capitalize truncate">
                                    <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span>{formattedDate}</span>
                                </p>
                            </div>

                            <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-subtle space-y-1">
                                <span className="text-[10px] text-muted-foreground font-medium block">Horario Asignado</span>
                                <p className="font-mono font-bold text-role-dev flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                                    <span>{appointment.hora_inicio} (30 min)</span>
                                </p>
                            </div>
                        </div>

                        {/* Motivo / Trámite */}
                        {appointment.materia && (
                            <div className="space-y-1 pt-1">
                                <span className="text-[10px] text-muted-foreground font-medium block">Motivo o Trámite Registrado</span>
                                <div className="p-3 rounded-xl bg-card border border-border text-xs sm:text-sm text-foreground leading-relaxed">
                                    {appointment.materia}
                                </div>
                            </div>
                        )}

                        {/* Acuerdos y Notas si existen */}
                        {appointment.notes && (
                            <div className="space-y-1 pt-1">
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" /> Acuerdos Registrados Oficialmente
                                </span>
                                <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 text-xs text-foreground leading-relaxed whitespace-pre-wrap">
                                    {appointment.notes}
                                </div>
                            </div>
                        )}
                    </div>
                </SheetBody>

                <SheetFooter className="px-5 sm:px-6 py-4 mt-0 gap-2 border-t border-border-subtle bg-card flex-col sm:flex-row sm:justify-between sm:items-center">
                    <div className="w-full sm:w-auto flex items-center gap-2 flex-wrap">
                        {onOpenFullscreen && (
                            <Button
                                onClick={() => onOpenFullscreen(appointment)}
                                className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                            >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Ver detalles de cita</span>
                            </Button>
                        )}
                        {canCancel && (
                            <Button
                                onClick={() => onDelete(appointment.id)}
                                disabled={isDeleting}
                                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-destructive hover:bg-destructive-hover text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-all shadow-xs"
                            >
                                {isDeleting ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Cancelando...
                                    </>
                                ) : (
                                    <>
                                        <Trash2 className="w-3.5 h-3.5" /> Cancelar Cita
                                    </>
                                )}
                            </Button>
                        )}
                    </div>

                    <Button
                        onClick={onClose}
                        disabled={isDeleting}
                        variant="outline"
                        className="rounded-xl border-border hover:bg-surface-hover text-xs font-medium w-full sm:w-auto"
                    >
                        Cerrar
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}

export const ViewReservationModal = ViewAppointmentModal;
