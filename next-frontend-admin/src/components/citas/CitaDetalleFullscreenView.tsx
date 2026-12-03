"use client";

import React, { useState } from "react";
import {
    Calendar,
    Clock,
    UserCheck,
    ArrowLeft,
    Printer,
    FileText,
    Save,
    Loader2,
    Shield,
    MapPin,
    GraduationCap,
    Mail,
    IdCard,
    FileSignature,
    Info,
    Edit3,
    History
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AppointmentService, Appointment } from "@/services/appointment.service";
import { UserAppointment, UserDetail } from "@/services/user.service";
import { AdminUser } from "@/services/auth.service";
import { getAppointmentStatusMeta } from "@/lib/appointment-status.helper";
import { CitaDetallePDF } from "./CitaDetallePDF";

export interface CitaDetalleFullscreenViewProps {
    appointment: UserAppointment | Appointment;
    user?: UserDetail | null;
    currentUser?: AdminUser | null;
    onBack: () => void;
    onAppointmentUpdated?: (updatedAppointment: any) => void;
    canEditNotes?: boolean;
}

export function CitaDetalleFullscreenView({
    appointment,
    user,
    currentUser,
    onBack,
    onAppointmentUpdated,
    canEditNotes = true,
}: CitaDetalleFullscreenViewProps) {
    const rawDate = (appointment as any).date || (appointment as any).fecha || "";
    const rawTime = (appointment as any).startTime || (appointment as any).hora_inicio || "08:00";
    const status = (appointment as any).status || (appointment as any).estado || "activa";
    const subject = (appointment as any).subject || (appointment as any).materia || "Atención Presencial UGD";
    const repName =
        (appointment as any).representative ||
        (appointment as any).representative_nombre ||
        (appointment as any).lab_nombre ||
        "Asesor UGD";
    const repTitle = (appointment as any).representativeTitle || "Analista UGD";
    const repLocation =
        (appointment as any).representativeLocation || "Unidad de Gestión de Doctorados (UGD)";

    // Datos del Doctorando / Estudiante
    const studentName =
        user?.full_name ||
        user?.name ||
        (appointment as any).usuario_nombre ||
        (appointment as any).user_nombre ||
        "Estudiante UGD";
    const studentEmail =
        user?.email ||
        (appointment as any).usuario_email ||
        (appointment as any).user_email ||
        "No registrado";
    const studentCedula =
        user?.demograficos?.cedula ||
        user?.cedula ||
        (appointment as any).usuario_cedula ||
        "No registrada";
    const studentProgram =
        user?.expedientes?.[0]?.programaDoctoral ||
        user?.academico?.carrera ||
        "Programa Doctoral UGD";
    const studentFacultad = user?.academico?.facultad || "Universidad Central del Ecuador";

    // Responsable institucional automático por sesión activa (no falsificable)
    const currentUserFullName =
        currentUser?.full_name ||
        (currentUser as any)?.name ||
        "Personal Técnico UGD";

    // Estado local para edición de notas/acuerdos
    const [notes, setNotes] = useState<string>((appointment as any).notes || "");
    const [saving, setSaving] = useState(false);
    const [isEditingNotes, setIsEditingNotes] = useState(!notes);

    const attendedBy =
        (appointment as any).attendedBy ||
        (appointment as any).attended_by ||
        currentUserFullName;

    const attendedAtStr =
        (appointment as any).attendedAt ||
        (appointment as any).attended_at;

    const notesUpdatedBy =
        (appointment as any).notesUpdatedBy ||
        (appointment as any).notes_updated_by;

    const notesUpdatedAtStr =
        (appointment as any).notesUpdatedAt ||
        (appointment as any).notes_updated_at;

    // Estado visual del turno con tokens de globals.css
    const statusMeta = getAppointmentStatusMeta(status);

    // Manejo de guardado de notas con trazabilidad automática
    const handleSaveNotes = async () => {
        if (!notes.trim()) {
            toast.error("Por favor, ingrese el detalle o acuerdos del turno");
            return;
        }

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
                });
            }
        } catch (error: any) {
            console.error("Error al guardar acuerdos de cita:", error);
            toast.error(error.message || "No se pudieron guardar las notas de la cita");
        } finally {
            setSaving(false);
        }
    };

    // Impresión en PDF con nomenclatura oficial: [cedula]_[fecha]_Detalle_Cita_UGD.pdf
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
        <div className="space-y-6 animate-fade-in w-full max-w-7xl mx-auto pb-16">
            {/* BARRA SUPERIOR DE NAVEGACIÓN Y ACCIONES */}
            <div className="bg-card border border-border rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onBack}
                        className="rounded-xl border-border text-xs font-semibold shrink-0 cursor-pointer hover:bg-surface-hover"
                        title="Volver a la vista anterior"
                    >
                        <ArrowLeft className="w-4 h-4 mr-1.5" />
                        <span>Volver</span>
                    </Button>

                    <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${statusMeta.badgeClass}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                                <span>{statusMeta.label}</span>
                                <span className="opacity-40">·</span>
                                <span className="font-mono">Turno #{appointment.id}</span>
                            </span>
                        </div>
                        <h1 className="text-lg sm:text-2xl font-bold text-foreground truncate">
                            Ficha de Cita Presencial y Acuerdos
                        </h1>
                        <p className="text-xs text-muted-foreground truncate">
                            Gestión de acuerdos, compromisos e impresión de constancia oficial.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    <Button
                        type="button"
                        onClick={handlePrint}
                        className="rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-xs shadow-xs cursor-pointer px-4 py-2"
                        title={`Imprimir constancia oficial: ${studentCedula}_${rawDate}_Detalle_Cita_UGD.pdf`}
                    >
                        <Printer className="w-4 h-4 mr-2" />
                        <span>Imprimir detalle cita</span>
                    </Button>
                </div>
            </div>

            {/* CONTENIDO PRINCIPAL EN PANTALLA COMPLETA */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* COLUMNA IZQUIERDA: RESUMEN DE LA CITA Y ESTUDIANTE */}
                <div className="space-y-6 lg:col-span-1">
                    {/* Tarjeta del Estudiante / Doctorando */}
                    <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-4">
                        <div className="flex items-center gap-2.5 pb-3 border-b border-border-subtle">
                            <div className="p-2 rounded-xl bg-accent text-accent-foreground border border-border-strong">
                                <GraduationCap className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                                <h2 className="text-sm font-bold text-foreground">Datos del Integrante</h2>
                                <p className="text-[11px] text-muted-foreground">Doctorando / Solicitante</p>
                            </div>
                        </div>

                        <div className="space-y-3 text-xs">
                            <div>
                                <span className="text-[11px] font-medium text-muted-foreground block">Nombre Completo</span>
                                <span className="font-semibold text-foreground text-sm">{studentName}</span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border-subtle">
                                <div>
                                    <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                                        <IdCard className="w-3 h-3 text-primary" /> Cédula
                                    </span>
                                    <span className="font-semibold text-foreground font-mono">{studentCedula}</span>
                                </div>
                                <div>
                                    <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                                        <Mail className="w-3 h-3 text-primary" /> Correo
                                    </span>
                                    <span className="font-medium text-foreground truncate block" title={studentEmail}>
                                        {studentEmail}
                                    </span>
                                </div>
                            </div>

                            <div className="pt-1 border-t border-border-subtle">
                                <span className="text-[11px] font-medium text-muted-foreground block">Programa Doctoral</span>
                                <span className="font-medium text-foreground">{studentProgram}</span>
                            </div>

                            {studentFacultad && (
                                <div className="pt-1 border-t border-border-subtle">
                                    <span className="text-[11px] font-medium text-muted-foreground block">Facultad</span>
                                    <span className="text-muted-foreground">{studentFacultad}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Tarjeta de Datos del Turno y Asesoría */}
                    <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-4">
                        <div className="flex items-center gap-2.5 pb-3 border-b border-border-subtle">
                            <div className="p-2 rounded-xl bg-accent text-accent-foreground border border-border-strong">
                                <Calendar className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                                <h2 className="text-sm font-bold text-foreground">Detalle del Turno</h2>
                                <p className="text-[11px] text-muted-foreground">Información de agenda y asesor UGD</p>
                            </div>
                        </div>

                        <div className="space-y-3 text-xs">
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                                        <Calendar className="w-3 h-3 text-primary" /> Fecha
                                    </span>
                                    <span className="font-semibold text-foreground">{rawDate}</span>
                                </div>
                                <div>
                                    <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-primary" /> Hora
                                    </span>
                                    <span className="font-semibold text-foreground">{rawTime}</span>
                                </div>
                            </div>

                            <div className="pt-1 border-t border-border-subtle">
                                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                                    <UserCheck className="w-3 h-3 text-primary" /> Asesor UGD Asignado
                                </span>
                                <span className="font-semibold text-foreground">{repName}</span>
                                <span className="text-[11px] text-muted-foreground block">{repTitle}</span>
                            </div>

                            <div className="pt-1 border-t border-border-subtle">
                                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-primary" /> Ubicación
                                </span>
                                <span className="text-foreground">{repLocation}</span>
                            </div>

                            <div className="pt-1 border-t border-border-subtle">
                                <span className="text-[11px] font-medium text-muted-foreground block">Motivo Inicial de la Cita</span>
                                <p className="font-medium text-foreground bg-surface-subtle p-2.5 rounded-xl border border-border mt-1">
                                    {subject}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* COLUMNA DERECHA: REGISTRO Y EDICIÓN DE ACUERDOS / NOTAS */}
                <div className="space-y-6 lg:col-span-2">
                    <div className="bg-card border border-border rounded-2xl sm:rounded-3xl p-6 sm:p-7 shadow-xs space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-border-subtle gap-3">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-accent text-accent-foreground border border-border-strong">
                                    <FileSignature className="w-5 h-5 text-primary" />
                                </div>
                                <div>
                                    <h2 className="text-base font-bold text-foreground">
                                        Conclusiones y Acuerdos de la Cita
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Registro oficial de lo tratado y acordado en la reunión presencial.
                                    </p>
                                </div>
                            </div>

                            {canEditNotes && !isEditingNotes && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setIsEditingNotes(true)}
                                    className="rounded-xl border-border hover:bg-surface-hover text-xs font-semibold cursor-pointer shrink-0"
                                >
                                    <Edit3 className="w-3.5 h-3.5 mr-1.5 text-primary" />
                                    <span>Editar Acuerdos</span>
                                </Button>
                            )}
                        </div>

                        {/* Estado: Edición de las Notas con Trazabilidad Automática */}
                        {isEditingNotes && canEditNotes ? (
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                                        <span>Detalles, Acuerdos y Compromisos Suscritos</span>
                                        <span className="text-[10px] text-muted-foreground font-normal">
                                            (Texto oficial para constancia institucional)
                                        </span>
                                    </label>
                                    <textarea
                                        rows={8}
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="Ingrese detalladamente:&#10;1. Temas tratados y revisión de expediente doctoral.&#10;2. Documentación entregada o requerida.&#10;3. Acuerdos y plazos acordados con el doctorando.&#10;4. Próxima fecha o estado del trámite."
                                        className="w-full rounded-2xl border border-border bg-surface-subtle/50 p-4 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-y leading-relaxed font-sans shadow-2xs"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-semibold text-foreground">
                                                Responsable / Asesor que Atendió
                                            </label>
                                            <span className="text-[10px] text-muted-foreground font-medium">
                                                (Automático por sesión)
                                            </span>
                                        </div>
                                        <input
                                            type="text"
                                            disabled
                                            value={currentUserFullName}
                                            className="w-full rounded-xl border border-border bg-surface-subtle px-3.5 py-2 text-xs font-medium text-foreground cursor-not-allowed shadow-2xs"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-foreground">
                                            Fecha y Hora de Registro
                                        </label>
                                        <input
                                            type="text"
                                            disabled
                                            value={new Date().toLocaleString("es-EC")}
                                            className="w-full rounded-xl border border-border bg-surface-subtle px-3.5 py-2 text-xs text-muted-foreground cursor-not-allowed"
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center justify-end gap-3 pt-3 border-t border-border-subtle">
                                    {notes && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            onClick={() => setIsEditingNotes(false)}
                                            disabled={saving}
                                            className="rounded-xl text-xs font-semibold cursor-pointer"
                                        >
                                            Cancelar
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        onClick={handleSaveNotes}
                                        disabled={saving}
                                        className="rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-xs px-5 shadow-xs cursor-pointer"
                                    >
                                        {saving ? (
                                            <>
                                                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                                                <span>Guardando...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Save className="w-3.5 h-3.5 mr-1.5" />
                                                <span>Guardar Acuerdos y Notas</span>
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>
                        ) : notes ? (
                            /* Estado: Visualización con Trazabilidad de Creación y Edición */
                            <div className="space-y-4">
                                <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
                                    {/* Cabecera del Acta */}
                                    <div className="bg-surface-subtle/80 px-5 py-3.5 border-b border-border flex items-center justify-between flex-wrap gap-2">
                                        <div className="flex items-center gap-2.5">
                                            <span className="w-2 h-2 rounded-full bg-primary" />
                                            <span className="text-xs font-bold uppercase tracking-wider text-primary">
                                                Acta de Acuerdos y Resoluciones
                                            </span>
                                        </div>
                                        {attendedAtStr && (
                                            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
                                                <Clock className="w-3.5 h-3.5 text-primary" />
                                                {new Date(attendedAtStr).toLocaleString("es-EC", {
                                                    day: "2-digit",
                                                    month: "short",
                                                    year: "numeric",
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                })}
                                            </span>
                                        )}
                                    </div>

                                    {/* Cuerpo del Acta con acento visual UCE */}
                                    <div className="p-5 sm:p-6 bg-white dark:bg-card">
                                        <div className="border-l-3 border-primary/80 pl-4 sm:pl-5 py-1">
                                            <div className="text-[13px] text-foreground font-sans leading-relaxed whitespace-pre-wrap selection:bg-primary/15">
                                                {notes}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Pie del Acta con trazabilidad completa */}
                                    <div className="bg-surface-subtle/40 px-5 py-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <UserCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                                                <span>
                                                    Registrado por:{" "}
                                                    <strong className="text-foreground font-semibold">
                                                        {attendedBy || repName}
                                                    </strong>
                                                </span>
                                            </div>
                                            {notesUpdatedBy && (
                                                <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
                                                    <History className="w-3.5 h-3.5 text-primary shrink-0" />
                                                    <span>
                                                        Última edición por:{" "}
                                                        <strong className="text-foreground font-semibold">
                                                            {notesUpdatedBy}
                                                        </strong>
                                                        {notesUpdatedAtStr && ` el ${new Date(notesUpdatedAtStr).toLocaleString("es-EC")}`}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground shrink-0">
                                            <Shield className="w-3.5 h-3.5 text-primary" />
                                            <span>Unidad de Gestión de Doctorados · UCE</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Banner Informativo Institucional */}
                                <div className="rounded-xl border border-primary/15 bg-primary/5 p-3.5 flex items-start gap-3 text-xs text-foreground-soft">
                                    <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                                    <p className="leading-relaxed">
                                        Estos acuerdos forman parte del registro oficial del expediente doctoral del integrante y se incorporan automáticamente en la constancia para impresión oficial.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="p-8 sm:p-10 text-center rounded-2xl border border-dashed border-border bg-surface-subtle/40 space-y-3">
                                <div className="w-12 h-12 rounded-2xl bg-accent text-accent-foreground border border-border-strong flex items-center justify-center mx-auto shadow-2xs">
                                    <FileText className="w-6 h-6 text-primary" />
                                </div>
                                <h3 className="text-sm font-bold text-foreground">Aún no se han registrado acuerdos</h3>
                                <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                                    Durante o al finalizar el turno presencial, el asesor UGD puede registrar los compromisos, documentación recibida o pendientes acordados con el doctorando.
                                </p>
                                {canEditNotes && (
                                    <Button
                                        type="button"
                                        onClick={() => setIsEditingNotes(true)}
                                        className="rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold cursor-pointer mt-2 px-4 shadow-xs"
                                    >
                                        <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                                        <span>Registrar Acuerdos Ahora</span>
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* DOCUMENTO OFICIAL A4 MODULAR PARA IMPRESIÓN (OCULTO EN PANTALLA) */}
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
            />
        </div>
    );
}
