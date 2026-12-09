"use client";

import React from "react";
import { UserCheck, UserX } from "lucide-react";
import { ConfirmActionDialog } from "@/components/common/ConfirmActionDialog";

export interface UserStatusModalProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    isActive: boolean;
    fullName: string;
    email: string;
    toggling: boolean;
    onConfirm: () => void;
}

export function UserStatusModal({
    isOpen,
    onOpenChange,
    isActive,
    fullName,
    email,
    toggling,
    onConfirm,
}: UserStatusModalProps) {
    return (
        <ConfirmActionDialog
            isOpen={isOpen}
            onClose={() => onOpenChange(false)}
            onConfirm={onConfirm}
            title={isActive ? "Inhabilitar Cuenta de Usuario" : "Activar Cuenta de Usuario"}
            description="Confirma la modificación de acceso para este usuario."
            icon={isActive ? UserX : UserCheck}
            variant={isActive ? "danger" : "primary"}
            cancelText="Cancelar"
            confirmText={isActive ? "Confirmar Inhabilitación" : "Confirmar Activación"}
            loadingText="Procesando..."
            isSubmitting={toggling}
        >
            <div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
                <p>
                    Estás a punto de <strong>{isActive ? "inhabilitar" : "activar"}</strong> la cuenta de{" "}
                    <strong>{fullName}</strong> ({email}).
                </p>
                <p>
                    {isActive
                        ? "Al inhabilitarla, el usuario no podrá iniciar sesión en ninguna plataforma de la UGD hasta ser habilitado nuevamente."
                        : "Al activarla, el usuario recuperará el acceso inmediato a la plataforma y sus trámites."}
                </p>
            </div>
        </ConfirmActionDialog>
    );
}
