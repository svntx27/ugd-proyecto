"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    Users,
    Search,
    X,
    Check,
    UserPlus,
    Loader2,
    Trash2,
} from "lucide-react";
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
import { toast } from "sonner";
import { AppointmentService, AppointmentParticipant } from "@/services/appointment.service";
import { UserService, User } from "@/services/user.service";

export interface ManageParticipantsSheetProps {
    isOpen: boolean;
    onClose: () => void;
    appointmentId: number;
    titularUserId: string;
    titularEmail?: string;
    titularCedula?: string;
    currentParticipants: AppointmentParticipant[];
    onSaved: (participants: AppointmentParticipant[], isGroup: boolean) => void;
}

interface DraftParticipantItem {
    id: string;
    nombre: string;
    email: string;
    cedula: string | null;
    isPreRegistered: boolean;
}

function normalizeText(value?: string | null): string {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

export function ManageParticipantsSheet({
    isOpen,
    onClose,
    appointmentId,
    titularUserId,
    titularEmail,
    titularCedula,
    currentParticipants,
    onSaved,
}: ManageParticipantsSheetProps) {
    const [allStudents, setAllStudents] = useState<User[]>([]);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [draftList, setDraftList] = useState<DraftParticipantItem[]>(() =>
        currentParticipants.map((p) => ({
            id: p.user_id,
            nombre: p.nombre,
            email: p.email || "",
            cedula: p.cedula || null,
            isPreRegistered: Boolean(p.is_pre_registered),
        }))
    );
    const [isSaving, setIsSaving] = useState(false);

    // Bloqueo sincrónico para impedir envíos duplicados por doble clic rápido
    const submitLockRef = useRef(false);

    // Cargar catálogo completo al abrir el panel
    useEffect(() => {
        if (!isOpen) return;

        let cancelled = false;
        const fetchAll = async () => {
            setLoadingStudents(true);
            setSearchQuery("");
            setDraftList(
                currentParticipants.map((p) => ({
                    id: p.user_id,
                    nombre: p.nombre,
                    email: p.email || "",
                    cedula: p.cedula || null,
                    isPreRegistered: Boolean(p.is_pre_registered),
                }))
            );
            try {
                const users = await UserService.listUsers();
                if (cancelled) return;
                const students = users
                    .filter((u) => u.role_code === "ESTUDIANTE" || u.role === "student")
                    .sort((a, b) =>
                        (a.full_name || a.name || "").localeCompare(b.full_name || b.name || "", "es")
                    );
                setAllStudents(students);
            } catch {
                if (!cancelled) {
                    toast.error("No se pudo cargar el padrón completo de doctorandos.");
                }
            } finally {
                if (!cancelled) setLoadingStudents(false);
            }
        };

        void fetchAll();
        return () => {
            cancelled = true;
        };
    }, [isOpen, currentParticipants]);

    const selectedIdsSet = useMemo(() => new Set(draftList.map((d) => d.id)), [draftList]);

    const eligibleStudents = useMemo(() => {
        const normTitularEmail = normalizeText(titularEmail);
        const normTitularCedula = normalizeText(titularCedula);

        return allStudents.filter((u) => {
            const uid = String(u.id);
            if (titularUserId && uid === titularUserId) return false;
            if (normTitularEmail && normalizeText(u.email) === normTitularEmail) return false;
            if (normTitularCedula && normTitularCedula !== "no registrada" && normalizeText(u.cedula) === normTitularCedula) {
                return false;
            }
            return true;
        });
    }, [allStudents, titularUserId, titularEmail, titularCedula]);

    const filteredStudents = useMemo(() => {
        const q = normalizeText(searchQuery);
        if (!q) return eligibleStudents;

        const terms = q.split(/\s+/).filter(Boolean);
        return eligibleStudents.filter((u) => {
            const haystack = normalizeText(
                `${u.full_name || ""} ${u.name || ""} ${u.cedula || ""} ${u.email || ""}`
            );
            return terms.every((term) => haystack.includes(term));
        });
    }, [eligibleStudents, searchQuery]);

    const toggleStudent = (student: User) => {
        if (isSaving) return;
        const id = String(student.id);
        if (selectedIdsSet.has(id)) {
            setDraftList((prev) => prev.filter((item) => item.id !== id));
        } else {
            setDraftList((prev) => [
                ...prev,
                {
                    id,
                    nombre: student.full_name || student.name || "Doctorando UGD",
                    email: student.email || "",
                    cedula: student.cedula || null,
                    isPreRegistered: Boolean(student.isPreRegistered || student.hasAccount === false),
                },
            ]);
        }
    };

    const removeFromDraft = (id: string) => {
        if (isSaving) return;
        setDraftList((prev) => prev.filter((item) => item.id !== id));
    };

    const handleConfirmSave = async () => {
        if (submitLockRef.current || isSaving) return;
        submitLockRef.current = true;
        setIsSaving(true);

        try {
            const participantIds = draftList.map((d) => d.id);
            const res = await AppointmentService.syncParticipants(appointmentId, participantIds);
            toast.success(res.message || "Acompañantes actualizados correctamente.");
            onSaved(res.participants, res.is_group_appointment);
            onClose();
        } catch (error: unknown) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "No se pudo guardar la lista de acompañantes."
            );
        } finally {
            setIsSaving(false);
            submitLockRef.current = false;
        }
    };

    return (
        <Sheet
            open={isOpen}
            onOpenChange={(open) => {
                if (!open && !isSaving) onClose();
            }}
            preventClose={isSaving}
            closeOnOverlayClick={false}
        >
            <SheetContent size="lg" className="p-0 overflow-hidden">
                <SheetHeader className="px-5 sm:px-6 pt-5 sm:pt-6 pb-4 mb-0 border-b border-border-subtle pr-12">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-2xl bg-info-bg border border-info-border text-info shrink-0">
                            <Users className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <SheetTitle className="text-lg font-bold text-foreground tracking-tight">
                                Gestionar Acompañantes
                            </SheetTitle>
                            <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                                Busca y selecciona los doctorandos que asistieron a esta reunión grupal.
                            </SheetDescription>
                        </div>
                    </div>
                </SheetHeader>

                {/* Buscador y lista seleccionada fija arriba del scroll */}
                <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-border-subtle space-y-3 bg-surface-subtle/40 shrink-0">
                    <div className="relative">
                        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            disabled={isSaving}
                            placeholder="Buscar por nombre, apellido, cédula o correo..."
                            className="w-full pl-9 pr-9 py-2.5 text-xs sm:text-sm bg-card border border-input rounded-xl text-foreground placeholder:text-muted-subtle outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-all"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                aria-label="Limpiar búsqueda"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-subtle hover:text-foreground cursor-pointer"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    {/* Lista de seleccionados (borrador editable antes de confirmar) */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold uppercase tracking-wider text-muted-subtle">
                                Seleccionados ({draftList.length})
                            </span>
                            {draftList.length > 0 && (
                                <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() => setDraftList([])}
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-destructive hover:text-destructive-hover cursor-pointer disabled:opacity-50"
                                >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Quitar todos</span>
                                </button>
                            )}
                        </div>

                        {draftList.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground">
                                Ningún acompañante seleccionado (la cita quedará como individual).
                            </p>
                        ) : (
                            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                                {draftList.map((item) => (
                                    <span
                                        key={item.id}
                                        className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg text-[11px] font-semibold bg-info-bg text-info border border-info-border"
                                    >
                                        <span className="truncate max-w-[180px]">{item.nombre}</span>
                                        <button
                                            type="button"
                                            disabled={isSaving}
                                            onClick={() => removeFromDraft(item.id)}
                                            aria-label={`Quitar a ${item.nombre}`}
                                            className="p-0.5 rounded hover:bg-destructive-bg hover:text-destructive transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Catálogo completo scrolleable de doctorandos */}
                <SheetBody className="px-5 sm:px-6 py-3">
                    {loadingStudents ? (
                        <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                            <Loader2 className="w-5 h-5 animate-spin text-primary" />
                            <span>Cargando padrón completo de doctorandos...</span>
                        </div>
                    ) : filteredStudents.length === 0 ? (
                        <div className="py-12 text-center space-y-1">
                            <p className="text-sm font-semibold text-foreground">Sin coincidencias</p>
                            <p className="text-xs text-muted-foreground">
                                No se encontraron doctorandos para &ldquo;{searchQuery}&rdquo;.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <p className="text-[11px] text-muted-subtle font-medium">
                                Mostrando {filteredStudents.length} de {eligibleStudents.length} doctorandos registrados
                            </p>

                            <ul className="divide-y divide-border-subtle border border-border rounded-xl bg-card overflow-hidden">
                                {filteredStudents.map((student) => {
                                    const sid = String(student.id);
                                    const isSelected = selectedIdsSet.has(sid);
                                    const isPreReg = Boolean(
                                        student.isPreRegistered || student.hasAccount === false
                                    );

                                    return (
                                        <li key={sid}>
                                            <button
                                                type="button"
                                                disabled={isSaving}
                                                onClick={() => toggleStudent(student)}
                                                className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer disabled:opacity-50 ${
                                                    isSelected
                                                        ? "bg-info-bg/50 hover:bg-info-bg"
                                                        : "hover:bg-surface-hover"
                                                }`}
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <p className="text-xs sm:text-sm font-semibold text-foreground truncate">
                                                            {student.full_name || student.name}
                                                        </p>
                                                        {isPreReg && (
                                                            <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-warning-bg text-warning border border-warning-border shrink-0">
                                                                Pre-registrado
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                                        {student.cedula ? `C.I. ${student.cedula} · ` : ""}
                                                        {student.email || "Sin correo"}
                                                    </p>
                                                </div>

                                                <span
                                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border shrink-0 transition-colors ${
                                                        isSelected
                                                            ? "bg-primary text-primary-foreground border-primary"
                                                            : "bg-surface-subtle text-foreground-soft border-border"
                                                    }`}
                                                >
                                                    {isSelected ? (
                                                        <>
                                                            <Check className="w-3 h-3" />
                                                            <span>En lista</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <UserPlus className="w-3 h-3" />
                                                            <span>Agregar</span>
                                                        </>
                                                    )}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    )}
                </SheetBody>

                <SheetFooter className="px-5 sm:px-6 py-4 mt-0 border-t border-border-subtle bg-card flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isSaving}
                        onClick={onClose}
                        className="rounded-xl border-border text-xs font-medium w-full sm:w-auto cursor-pointer"
                    >
                        Cancelar
                    </Button>
                    <Button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleConfirmSave()}
                        className="rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold px-5 py-2.5 inline-flex items-center justify-center gap-2 shadow-xs w-full sm:w-auto cursor-pointer"
                    >
                        {isSaving ? (
                            <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Registrando...</span>
                            </>
                        ) : (
                            <>
                                <Users className="w-3.5 h-3.5" />
                                <span>
                                    {draftList.length > 0
                                        ? `Registrar acompañantes (${draftList.length})`
                                        : "Guardar sin acompañantes"}
                                </span>
                            </>
                        )}
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}
