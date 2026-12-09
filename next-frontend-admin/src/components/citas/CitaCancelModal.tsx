"use client";

import React from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { ConfirmActionDialog } from "@/components/common/ConfirmActionDialog";
import { Appointment } from "@/services/appointment.service";

export interface CitaCancelModalProps {
    isOpen: boolean;
    appointment: Appointment | null;
    onClose: () => void;
    onConfirm: () => Promise<void> | void;
    isSubmitting: boolean;
    getNormalizedDate: (fecha?: string) => string;
}

export function CitaCancelModal({
    isOpen,
    appointment,
    onClose,
    onConfirm,
    isSubmitting,
    getNormalizedDate,
}: CitaCancelModalProps) {
    if (!appointment) return null;

    return (
        <ConfirmActionDialog
            isOpen={isOpen}
            onClose={onClose}
            onConfirm={onConfirm}
            title="Cancelar Cita Presencial"
            description="Esta acción liberará el turno y notificará la anulación."
            icon={AlertTriangle}
            confirmIcon={Trash2}
            variant="danger"
            cancelText="Volver"
            confirmText="Confirmar Cancelación"
            loadingText="Cancelando..."
            isSubmitting={isSubmitting}
        >
            <div className="bg-destructive-bg border border-destructive-border rounded-2xl p-4 space-y-1">
                <span className="text-[10px] font-bold text-destructive-hover uppercase tracking-wider block">
                    Turno a Cancelar
                </span>
                <p className="text-sm sm:text-base font-bold text-foreground">
                    {appointment.materia}
                </p>
                <p className="text-xs text-foreground-muted">
                    {appointment.usuario_nombre || appointment.user_nombre || "Estudiante"} •{" "}
                    {appointment.representative_nombre || appointment.lab_nombre}
                </p>
                <p className="text-xs font-mono font-semibold text-destructive-hover pt-1">
                    {appointment.fecha ? getNormalizedDate(appointment.fecha) : ""} a las{" "}
                    {appointment.hora_inicio} HS
                </p>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
                ¿Estás seguro de continuar? El horario quedará liberado inmediatamente para que otro estudiante pueda solicitarlo.
            </p>
        </ConfirmActionDialog>
    );
}
