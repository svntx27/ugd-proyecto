"use client";

import React from "react";
import { UserX, UserCheck } from "lucide-react";
import { ConfirmActionDialog } from "@/components/common/ConfirmActionDialog";
import { User } from "@/services/user.service";

interface UserToggleStatusDialogProps {
    user: User | null;
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
    isSubmitting: boolean;
}

export function UserToggleStatusDialog({
    user,
    onClose,
    onConfirm,
    isSubmitting,
}: UserToggleStatusDialogProps) {
    if (!user) return null;

    const isActive = user.estado === "activo" || user.isActive === true;

    return (
        <ConfirmActionDialog
            isOpen={!!user}
            onClose={onClose}
            onConfirm={onConfirm}
            title={isActive ? "Inhabilitar Cuenta de Estudiante" : "Activar Cuenta de Estudiante"}
            description="Confirma el cambio de privilegios de acceso para esta cuenta."
            icon={isActive ? UserX : UserCheck}
            variant={isActive ? "danger" : "primary"}
            cancelText="Cancelar"
            confirmText={isActive ? "Inhabilitar Cuenta" : "Activar Cuenta"}
            loadingText="Procesando..."
            isSubmitting={isSubmitting}
        >
            <div className="bg-white border border-border rounded-2xl p-4 space-y-1 shadow-2xs">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                    Estudiante Seleccionado
                </span>
                <p className="text-sm sm:text-base font-bold text-foreground">
                    {user.full_name || user.name || "Estudiante"}
                </p>
                <p className="text-xs text-foreground-muted font-mono">{user.email}</p>
                {user.cedula && (
                    <p className="text-[11px] text-muted-foreground font-mono pt-0.5">
                        CI: {user.cedula}
                    </p>
                )}
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
                {isActive
                    ? "Al inhabilitar la cuenta, el estudiante no podrá iniciar sesión ni agendar turnos hasta que sea reactivado por un administrador."
                    : "Al activar la cuenta, el estudiante recuperará el acceso inmediato a la plataforma y sus trámites."}
            </p>
        </ConfirmActionDialog>
    );
}
