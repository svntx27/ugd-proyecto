"use client";

import React from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { ConfirmActionDialog } from "@/components/common/ConfirmActionDialog";
import { Representative } from "@/services/appointment.service";

export interface DeleteRepresentanteDialogProps {
    isOpen: boolean;
    representative: Representative | null;
    onClose: () => void;
    onConfirm: () => Promise<void> | void;
    isSubmitting: boolean;
}

export function DeleteRepresentanteDialog({
    isOpen,
    representative,
    onClose,
    onConfirm,
    isSubmitting,
}: DeleteRepresentanteDialogProps) {
    if (!representative) return null;

    return (
        <ConfirmActionDialog
            isOpen={isOpen}
            onClose={onClose}
            onConfirm={onConfirm}
            title="Eliminar Representante"
            description="Esta acción retirará al representante del directorio administrativo."
            icon={AlertTriangle}
            confirmIcon={Trash2}
            variant="danger"
            cancelText="Cancelar"
            confirmText="Eliminar Definitivamente"
            loadingText="Eliminando..."
            isSubmitting={isSubmitting}
        >
            <div className="bg-destructive-bg border border-destructive-border rounded-2xl p-4">
                <p className="text-xs font-bold text-destructive-hover uppercase tracking-wider mb-1">
                    Representante a retirar
                </p>
                <p className="text-sm sm:text-base font-bold text-foreground">
                    {representative.nombre || representative.name}
                </p>
                <p className="text-xs text-foreground-muted mt-0.5">
                    {representative.title || "Personal UGD"} {representative.email && `(${representative.email})`}
                </p>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
                ¿Estás seguro de continuar? Si este representante tiene citas presenciales asociadas, se mantendrán registradas para el historial, pero ya no estará disponible para nuevas asignaciones.
            </p>
        </ConfirmActionDialog>
    );
}
