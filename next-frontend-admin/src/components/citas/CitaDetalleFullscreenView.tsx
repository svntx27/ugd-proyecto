"use client";

import React, { useRef, useState } from "react";
import {
    Calendar,
    Clock,
    UserCheck,
    ArrowLeft,
    Printer,
    FileText,
    Save,
    Loader2,
    MapPin,
    Mail,
    IdCard,
    Edit3,
    History,
    Users,
    UserPlus,
    CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AppointmentService, Appointment, AppointmentParticipant } from "@/services/appointment.service";
import { UserAppointment, UserDetail } from "@/services/user.service";
import { AdminUser } from "@/services/auth.service";
import { getAppointmentStatusMeta } from "@/lib/appointment-status.helper";
import { parseMotivoCita } from "@/lib/motivos-cita";
import { CitaDetallePDF } from "./CitaDetallePDF";
import { ManageParticipantsSheet } from "./ManageParticipantsSheet";

type AppointmentLike = Partial<Appointment> & Partial<UserAppointment> & { id: number };

export interface CitaDetalleFullscreenViewProps<
    T extends UserAppointment | Appointment = UserAppointment | Appointment
> {
    appointment: T;
    user?: UserDetail | null;
    currentUser?: AdminUser | null;
    onBack: () => void;
    onAppointmentUpdated?: (updatedAppointment: T) => void;
    canEditNotes?: boolean;
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase() || "UG";
}

function formatDateTime(iso?: string | null): string {
    if (!iso) return "";
    try {
        return new Date(iso).toLocaleString("es-EC", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return String(iso);
    }
}

export function CitaDetalleFullscreenView<
    T extends UserAppointment | Appointment = UserAppointment | Appointment
>({
    appointment,
    user,
    currentUser,
    onBack,
    onAppointmentUpdated,
    canEditNotes = true,
}: CitaDetalleFullscreenViewProps<T>) {
    const appt: AppointmentLike = appointment;
    const rawDate = appt.date || appt.fecha || "";
    const rawTime = String(appt.startTime || appt.hora_inicio || "08:00");
    const status = appt.status || appt.estado || "activa";
    const subject = appt.subject || appt.materia || "Atención Presencial UGD";
    const parsedSubject = parseMotivoCita(subject);
    const repName =
        appt.representative ||
        appt.representative_nombre ||
        appt.lab_nombre ||
        "Asesor UGD";
    const repTitle = appt.representativeTitle || "Analista UGD";
    const repLocation =
        appt.representativeLocation || "Unidad de Gestión de Doctorados (UGD)";

    // Datos del Doctorando / Solicitante
    const studentName =
        user?.full_name ||
        user?.name ||
        appt.usuario_nombre ||
        appt.user_nombre ||
        "Estudiante UGD";
    const studentEmail =
        user?.email ||
        appt.usuario_email ||
        appt.user_email ||
        "No registrado";
    const studentCedula =
        user?.demograficos?.cedula ||
        user?.cedula ||
        appt.usuario_cedula ||
        "No registrada";
    const studentProgram =
        user?.expedientes?.[0]?.programaDoctoral ||
        user?.academico?.carrera ||
        "Programa Doctoral UGD";
    const studentFacultad = user?.academico?.facultad || "Universidad Central del Ecuador";

    // Responsable institucional automático por sesión activa
    const currentUserFullName =
        currentUser?.full_name ||
        (currentUser as (AdminUser & { name?: string }) | null | undefined)?.name ||
        "Personal Técnico UGD";

    // Estado local para edición de notas/acuerdos
    const initialNotes = appt.notes || "";
    const [notes, setNotes] = useState<string>(initialNotes);
    const [saving, setSaving] = useState(false);
    const [isEditingNotes, setIsEditingNotes] = useState(!initialNotes);
    const saveNotesLockRef = useRef(false);

    // Estado local para acompañantes / reunión grupal
    const [participants, setParticipants] = useState<AppointmentParticipant[]>(
        appt.participants || []
    );
    const [participantsSheetOpen, setParticipantsSheetOpen] = useState(false);

    const titularUserId = String(appt.user_id || user?.id || "");

    const attendedBy =
        appt.attendedBy ||
        appt.attended_by ||
        currentUserFullName;

    const attendedAtStr =
        appt.attendedAt ||
        appt.attended_at;

    const notesUpdatedBy =
        appt.notesUpdatedBy ||
        appt.notes_updated_by;

    const notesUpdatedAtStr =
        appt.notesUpdatedAt ||
        appt.notes_updated_at;

    const statusMeta = getAppointmentStatusMeta(status);
    const hasSavedNotes = Boolean(notes.trim());

    const handleParticipantsSaved = (nextParticipants: AppointmentParticipant[], isGroup: boolean) => {
        setParticipants(nextParticipants);
        if (onAppointmentUpdated) {
            onAppointmentUpdated({
                ...appointment,
                participants: nextParticipants,
                is_group_appointment: isGroup,
                isGroupAppointment: isGroup,
            } as T);
        }
    };

    const handleSaveNotes = async () => {
        if (saveNotesLockRef.current || saving) return;
        if (!notes.trim()) {
            toast.error("Por favor, ingrese el detalle o acuerdos del turno");
            return;
        }

        saveNotesLockRef.current = true;
        setSaving(true);
        try {
            const res = await AppointmentService.updateAppointmentDetails(appointment.id, {
                notes: notes.trim(),
            });

            toast.success(res.message || "Acuerdos y notas de cita guardados exitosamente");
            setIsEditingNotes(false);

            if (onAppointmentUpdated) {
                const isFirstTime = !attendedAtStr;
                onAppointmentUpdated({
                    ...appointment,
                    notes: notes.trim(),
                    attendedBy: isFirstTime ? currentUserFullName : attendedBy,
                    attendedAt: isFirstTime ? new Date().toISOString() : attendedAtStr,
                    notesUpdatedBy: !isFirstTime ? currentUserFullName : notesUpdatedBy,
                    notesUpdatedAt: !isFirstTime ? new Date().toISOString() : notesUpdatedAtStr,
                } as T);
            }
        } catch (error: unknown) {
            console.error("Error al guardar acuerdos de cita:", error);
            toast.error(error instanceof Error ? error.message : "No se pudieron guardar las notas de la cita");
        } finally {
            setSaving(false);
            saveNotesLockRef.current = false;
        }
    };

    const handlePrint = () => {
        const originalTitle = document.title;
        const cleanCedula = String(studentCedula).trim().replace(/[^a-zA-Z0-9]/g, "") || "SIN_CEDULA";
        const cleanFecha = String(rawDate).trim().replace(/[^0-9-]/g, "") || "FECHA";

        document.title = `${cleanCedula}_${cleanFecha}_Detalle_Cita_UGD`;
        window.print();

        setTimeout(() => {
            document.title = originalTitle;
        }, 1500);
    };

    return (
        <div className="w-full max-w-6xl mx-auto pb-16 space-y-6 animate-fade-in">
            {/* CABECERA LIMPIA SIN CONTENEDOR PESADO */}
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-border">
                <div className="space-y-2.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={onBack}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground-muted hover:text-foreground transition-colors cursor-pointer mr-1"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Volver</span>
                        </button>
                        <span className="text-border-strong">/</span>
                        <span className="font-mono text-xs font-semibold text-foreground-muted">
                            Turno #{appointment.id}
                        </span>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badgeClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                            <span>{statusMeta.label}</span>
                        </span>
                        {participants.length > 0 && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border bg-info-bg text-info border-info-border">
                                <Users className="w-3 h-3" />
                                <span>Reunión grupal (+{participants.length})</span>
                            </span>
                        )}
                    </div>

                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                            Ficha de Cita Presencial
                        </h1>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                            Registro oficial de asistencia, participantes y acuerdos suscritos.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                    <Button
                        type="button"
                        onClick={handlePrint}
                        className="rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs px-4 py-2.5 shadow-2xs cursor-pointer w-full sm:w-auto"
                        title={`Imprimir constancia oficial: ${studentCedula}_${rawDate}_Detalle_Cita_UGD.pdf`}
                    >
                        <Printer className="w-4 h-4 mr-2" />
                        <span>Imprimir constancia</span>
                    </Button>
                </div>
            </header>

            {/* SUPERFICIE ÚNICA EDITORIAL: 2 COLUMNAS DIVIDIDAS POR LÍNEA SUTIL */}
            <section className="bg-card border border-border rounded-2xl shadow-2xs overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border-subtle">
                    {/* COLUMNA PRINCIPAL (8/12): MOTIVO + ACUERDOS Y NOTAS */}
                    <div className="lg:col-span-8 p-5 sm:p-8 flex flex-col gap-7">
                        {/* Motivo del Turno */}
                        <div className="space-y-2 pb-6 border-b border-border-subtle">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-subtle block">
                                Motivo o Trámite Registrado
                            </span>
                            {parsedSubject.hasCategoria && parsedSubject.categoria ? (
                                <div className="space-y-1.5">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-accent text-accent-foreground border border-border-strong">
                                        {parsedSubject.categoria}
                                    </span>
                                    <p className="text-base sm:text-lg font-semibold text-foreground leading-snug">
                                        {parsedSubject.detalle}
                                    </p>
                                </div>
                            ) : (
                                <p className="text-base sm:text-lg font-semibold text-foreground leading-snug">
                                    {parsedSubject.detalle || subject}
                                </p>
                            )}
                        </div>

                        {/* Conclusiones y Acuerdos */}
                        <div className="space-y-4 flex-1 flex flex-col">
                            <div className="flex items-center justify-between gap-3 flex-wrap">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-sm sm:text-base font-bold text-foreground">
                                        Conclusiones y Acuerdos
                                    </h2>
                                    {hasSavedNotes && !isEditingNotes && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-success-bg text-success border border-success-border">
                                            <CheckCircle2 className="w-3 h-3" />
                                            Registrado
                                        </span>
                                    )}
                                </div>

                                {canEditNotes && hasSavedNotes && !isEditingNotes && (
                                    <button
                                        type="button"
                                        onClick={() => setIsEditingNotes(true)}
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover transition-colors cursor-pointer"
                                    >
                                        <Edit3 className="w-3.5 h-3.5" />
                                        <span>Editar acuerdos</span>
                                    </button>
                                )}
                            </div>

                            {isEditingNotes && canEditNotes ? (
                                <div className="space-y-4 flex-1 flex flex-col">
                                    <textarea
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        rows={10}
                                        placeholder={`Detalle los acuerdos y compromisos de la reunión:\n1. Temas tratados y revisión de expediente doctoral.\n2. Documentación entregada o requerida.\n3. Compromisos, plazos y próximo seguimiento.`}
                                        className="w-full flex-1 min-h-[240px] rounded-xl bg-background/60 border border-input focus:border-primary focus:ring-2 focus:ring-ring/20 px-4 py-3.5 text-sm text-foreground placeholder:text-muted-subtle leading-relaxed outline-none transition-all resize-y"
                                    />

                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border-subtle">
                                        <p className="text-xs text-muted-foreground">
                                            Responsable de sesión:{" "}
                                            <span className="font-semibold text-foreground">{currentUserFullName}</span>
                                        </p>

                                        <div className="flex items-center justify-end gap-2">
                                            {initialNotes && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    disabled={saving}
                                                    onClick={() => {
                                                        setNotes(initialNotes);
                                                        setIsEditingNotes(false);
                                                    }}
                                                    className="rounded-xl border-border text-xs font-medium cursor-pointer"
                                                >
                                                    Cancelar
                                                </Button>
                                            )}
                                            <Button
                                                type="button"
                                                disabled={saving}
                                                onClick={handleSaveNotes}
                                                className="rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold px-4 cursor-pointer"
                                            >
                                                {saving ? (
                                                    <>
                                                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                                                        Guardando...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Save className="w-3.5 h-3.5 mr-1.5" />
                                                        Guardar Acuerdos
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ) : hasSavedNotes ? (
                                <div className="space-y-5 flex-1 flex flex-col justify-between">
                                    <div className="border-l-2 border-gold pl-4 sm:pl-5 py-1">
                                        <p className="text-sm text-foreground leading-7 whitespace-pre-wrap">
                                            {notes}
                                        </p>
                                    </div>

                                    <div className="pt-4 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
                                        <span className="inline-flex items-center gap-1.5">
                                            <UserCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                                            <span>
                                                Atendido por <strong className="text-foreground">{attendedBy}</strong>
                                                {attendedAtStr ? ` · ${formatDateTime(attendedAtStr)}` : ""}
                                            </span>
                                        </span>

                                        {notesUpdatedBy && notesUpdatedAtStr && (
                                            <span className="inline-flex items-center gap-1.5 text-[11px]">
                                                <History className="w-3.5 h-3.5 text-muted-subtle shrink-0" />
                                                <span>
                                                    Editado por {notesUpdatedBy} · {formatDateTime(notesUpdatedAtStr)}
                                                </span>
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="py-10 px-4 text-center space-y-3 border border-dashed border-border-strong rounded-xl bg-surface-subtle/40">
                                    <FileText className="w-7 h-7 text-muted-subtle mx-auto" />
                                    <div className="space-y-1">
                                        <p className="text-sm font-semibold text-foreground">
                                            Sin acuerdos registrados
                                        </p>
                                        <p className="text-xs text-muted-foreground max-w-md mx-auto">
                                            Registra los compromisos, documentación revisada y conclusiones de esta reunión para el expediente oficial.
                                        </p>
                                    </div>
                                    {canEditNotes && (
                                        <Button
                                            type="button"
                                            onClick={() => setIsEditingNotes(true)}
                                            className="rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold px-4 cursor-pointer"
                                        >
                                            <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                                            Registrar Acuerdos
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* COLUMNA LATERAL DE METADATOS (4/12): LIMPIA Y ESCANEABLE */}
                    <aside className="lg:col-span-4 bg-surface-subtle/35 p-5 sm:p-6 divide-y divide-border-subtle text-xs">
                        {/* 1. Datos de Agenda */}
                        <div className="pb-5 space-y-3">
                            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-subtle">
                                Agenda del Turno
                            </h3>

                            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                                <div>
                                    <dt className="text-[11px] text-muted-foreground flex items-center gap-1">
                                        <Calendar className="w-3 h-3 text-primary" /> Fecha
                                    </dt>
                                    <dd className="font-semibold text-foreground mt-0.5 font-mono">
                                        {rawDate}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-[11px] text-muted-foreground flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-primary" /> Hora
                                    </dt>
                                    <dd className="font-semibold text-foreground mt-0.5 font-mono">
                                        {rawTime} HS
                                    </dd>
                                </div>
                                <div className="col-span-2">
                                    <dt className="text-[11px] text-muted-foreground flex items-center gap-1">
                                        <UserCheck className="w-3 h-3 text-primary" /> Asesor UGD
                                    </dt>
                                    <dd className="font-semibold text-foreground mt-0.5">
                                        {repName}
                                        <span className="font-normal text-muted-foreground"> · {repTitle}</span>
                                    </dd>
                                </div>
                                <div className="col-span-2">
                                    <dt className="text-[11px] text-muted-foreground flex items-center gap-1">
                                        <MapPin className="w-3 h-3 text-primary" /> Sede
                                    </dt>
                                    <dd className="text-foreground-muted mt-0.5 leading-snug">
                                        {repLocation}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        {/* 2. Solicitante Titular */}
                        <div className="py-5 space-y-3">
                            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-subtle">
                                Doctorando Solicitante
                            </h3>

                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-accent border border-gold-border text-gold-text font-bold text-xs flex items-center justify-center shrink-0">
                                    {getInitials(studentName)}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-bold text-foreground truncate">
                                        {studentName}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground truncate" title={studentEmail}>
                                        {studentEmail}
                                    </p>
                                </div>
                            </div>

                            <dl className="space-y-2 pt-1">
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-muted-foreground inline-flex items-center gap-1">
                                        <IdCard className="w-3 h-3 text-primary" /> Cédula
                                    </dt>
                                    <dd className="font-mono font-semibold text-foreground">{studentCedula}</dd>
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <dt className="text-muted-foreground shrink-0">Programa</dt>
                                    <dd className="font-medium text-foreground text-right leading-snug">
                                        {studentProgram}
                                    </dd>
                                </div>
                                {studentFacultad && (
                                    <div className="flex items-start justify-between gap-3">
                                        <dt className="text-muted-foreground shrink-0">Facultad</dt>
                                        <dd className="text-foreground-muted text-right leading-snug">
                                            {studentFacultad}
                                        </dd>
                                    </div>
                                )}
                            </dl>
                        </div>

                        {/* 3. Acompañantes / Reunión Grupal */}
                        <div className="pt-5 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-subtle inline-flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5 text-info" />
                                    <span>Acompañantes ({participants.length})</span>
                                </h3>

                                {canEditNotes && (
                                    <button
                                        type="button"
                                        onClick={() => setParticipantsSheetOpen(true)}
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary-hover transition-colors cursor-pointer"
                                    >
                                        <UserPlus className="w-3.5 h-3.5" />
                                        <span>{participants.length > 0 ? "Gestionar" : "Agregar"}</span>
                                    </button>
                                )}
                            </div>

                            {participants.length === 0 ? (
                                <p className="text-[11px] text-muted-foreground leading-relaxed">
                                    Turno individual. Agrega acompañantes si asistieron otros doctorandos para anexar estas notas a sus historiales.
                                </p>
                            ) : (
                                <ul className="divide-y divide-border-subtle">
                                    {participants.map((p) => (
                                        <li
                                            key={p.user_id}
                                            className="py-2 first:pt-0 last:pb-0"
                                        >
                                            <p className="text-xs font-semibold text-foreground truncate">
                                                {p.nombre}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground truncate inline-flex items-center gap-1 max-w-full">
                                                <Mail className="w-2.5 h-2.5 shrink-0" />
                                                <span className="truncate">
                                                    {p.cedula ? `${p.cedula} · ` : ""}
                                                    {p.email || "Sin correo"}
                                                </span>
                                            </p>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </aside>
                </div>
            </section>

            {/* PANEL LATERAL PARA BUSCAR Y REGISTRAR ACOMPAÑANTES */}
            <ManageParticipantsSheet
                isOpen={participantsSheetOpen}
                onClose={() => setParticipantsSheetOpen(false)}
                appointmentId={appointment.id}
                titularUserId={titularUserId}
                titularEmail={studentEmail}
                titularCedula={studentCedula}
                currentParticipants={participants}
                onSaved={handleParticipantsSaved}
            />

            {/* DOCUMENTO OFICIAL A4 PARA IMPRESIÓN (OCULTO EN PANTALLA) */}
            <CitaDetallePDF
                appointment={appointment}
                user={user}
                studentName={studentName}
                studentCedula={studentCedula}
                studentEmail={studentEmail}
                studentProgram={studentProgram}
                studentFacultad={studentFacultad}
                rawDate={rawDate}
                rawTime={rawTime}
                status={status}
                subject={subject}
                repName={repName}
                repTitle={repTitle}
                repLocation={repLocation}
                notes={notes}
                attendedBy={attendedBy}
                attendedAtStr={attendedAtStr}
                participants={participants}
            />
        </div>
    );
}
