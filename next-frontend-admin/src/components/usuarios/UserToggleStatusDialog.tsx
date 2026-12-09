"use client";

import React from "react";
import { UserX, UserCheck } from "lucide-react";
import { ConfirmActionDialog } from "@/components/common/ConfirmActionDialog";
import { User } from "@/services/user.service";
import { getRoleMeta } from "@/lib/role-badge.helper";

interface UserToggleStatusDialogProps {
    user: User | null;
    onClose: () => void;
    onConfirm: () => void | Promise<void>;
    isSubmitting: boolean;
    getUserRoleCode: (u: User) => string;
}

export function UserToggleStatusDialog({
    user,
    onClose,
    onConfirm,
    isSubmitting,
    getUserRoleCode,
}: UserToggleStatusDialogProps) {
    if (!user) return null;

    const isActive = user.estado === "activo" || user.isActive === true;
    const roleCode = getUserRoleCode(user);
    const roleMeta = getRoleMeta(roleCode);

    return (
        <ConfirmActionDialog
            isOpen={!!user}
            onClose={onClose}
            onConfirm={onConfirm}
            title={isActive ? "Inhabilitar Cuenta de Usuario" : "Activar Cuenta de Usuario"}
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
                    Usuario Seleccionado
                </span>
                <p className="text-sm sm:text-base font-bold text-foreground">
                    {user.full_name || user.name || "Usuario"}
                </p>
                <p className="text-xs text-foreground-muted font-mono">{user.email}</p>
                <div className="pt-1">
                    <span className="text-[11px] font-medium text-foreground-soft bg-surface-hover px-2 py-0.5 rounded border border-border">
                        Rol: {roleMeta.shortLabel}
                    </span>
                </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
                {isActive
                    ? "Al inhabilitar la cuenta, el usuario no podrá iniciar sesión ni agendar turnos hasta que sea reactivado por un administrador."
                    : "Al activar la cuenta, el usuario recuperará el acceso inmediato a la plataforma y sus trámites."}
            </p>
        </ConfirmActionDialog>
    );
}
