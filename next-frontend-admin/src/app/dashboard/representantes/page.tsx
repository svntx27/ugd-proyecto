"use client";

import { useEffect, useState, useMemo } from "react";
import { AppointmentService, Representative } from "@/services/appointment.service";
import { AuthService, AdminUser } from "@/services/auth.service";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { UserCheck, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

import { RepresentantesStats } from "@/components/representantes/RepresentantesStats";
import { RepresentantesFilterBar } from "@/components/representantes/RepresentantesFilterBar";
import { RepresentantesTable } from "@/components/representantes/RepresentantesTable";
import { RepresentanteFormView } from "@/components/representantes/RepresentanteFormView";
import { DeleteRepresentanteDialog } from "@/components/representantes/DeleteRepresentanteDialog";

const DEFAULT_UBICACION = "Unidad de Gestión de Doctorados";

const SUGGESTED_ROLES = [
    "Director UGD",
    "Analista de Procesos",
    "Analista Técnico",
    "Coordinador de Tesis",
    "Secretaría Académica",
];

const ADMIN_ROLES = [
    {
        code: "ANALISTA_PROCESOS",
        label: "Analista de Procesos",
        description: "Gestión de expedientes, doctorandos, trámites y citas presenciales.",
        badgeClass: "bg-role-process-bg text-role-process border-role-process-border",
    },
    {
        code: "ANALISTA_TECNICO",
        label: "Analista Técnico",
        description: "Soporte técnico, diagnóstico de plataformas y gestión de citas.",
        badgeClass: "bg-role-tech-bg text-role-tech border-role-tech-border",
    },
    {
        code: "DIRECTOR",
        label: "Director UGD",
        description: "Supervisión integral, reportería ejecutiva y dirección académica.",
        badgeClass: "bg-role-director-bg text-role-director border-role-director-border",
    },
];

const isUnitWorkerRepresentative = (rep: Representative): boolean => {
    const code = (rep.roleCode || "").toUpperCase();
    return code !== "ESTUDIANTE" && code !== "DESARROLLADOR";
};

const sortUnitRepresentatives = (list: Representative[]): Representative[] => {
    return [...list].sort((a, b) => {
        const aIsDirector = (a.roleCode || "").toUpperCase() === "DIRECTOR" ? 0 : 1;
        const bIsDirector = (b.roleCode || "").toUpperCase() === "DIRECTOR" ? 0 : 1;
        if (aIsDirector !== bIsDirector) return aIsDirector - bIsDirector;
        return a.id - b.id;
    });
};

type ViewMode = "list" | "create" | "edit";

export default function RepresentantesPage() {
    const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
    const [representatives, setRepresentatives] = useState<Representative[]>([]);
    const [loading, setLoading] = useState(true);

    // Modo de visualización: Lista, Crear o Editar a Pantalla Completa
    const [viewMode, setViewMode] = useState<ViewMode>("list");
    const [selectedRep, setSelectedRep] = useState<Representative | null>(null);
    const [deletingRep, setDeletingRep] = useState<Representative | null>(null);

    // Búsqueda y filtrado
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

    // Campos del formulario (Compartidos entre Crear y Editar)
    const [nombre, setNombre] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [roleCode, setRoleCode] = useState("ANALISTA_PROCESOS");
    const [title, setTitle] = useState("");
    const [ubicacion, setUbicacion] = useState(DEFAULT_UBICACION);
    const [estado, setEstado] = useState<"activo" | "pausado">("activo");
    const [userIsActive, setUserIsActive] = useState<boolean>(true);
    const [submitting, setSubmitting] = useState(false);

    const fetchRepresentatives = async (showLoading = false) => {
        if (showLoading) setLoading(true);
        try {
            const data = await AppointmentService.listRepresentatives();
            setRepresentatives(sortUnitRepresentatives(data.filter(isUnitWorkerRepresentative)));
        } catch (error: unknown) {
            console.error("Error al cargar representantes UGD", error);
            toast.error("Error al obtener representantes UGD");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!AuthService.isAuthenticated()) {
            AuthService.logout();
            return;
        }
        setCurrentUser(AuthService.getCurrentUser());
        let isMounted = true;
        AppointmentService.listRepresentatives()
            .then((data) => {
                if (isMounted) {
                    setRepresentatives(sortUnitRepresentatives(data.filter(isUnitWorkerRepresentative)));
                    setLoading(false);
                }
            })
            .catch((error: unknown) => {
                console.error("Error al cargar representantes UGD", error);
                if (isMounted) {
                    toast.error("Error al obtener representantes UGD");
                    setLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const resetForm = () => {
        setNombre("");
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        setShowPassword(false);
        setRoleCode("ANALISTA_PROCESOS");
        setTitle("");
        setUbicacion(DEFAULT_UBICACION);
        setEstado("activo");
        setUserIsActive(true);
    };

    const canManageRepresentatives = ["DESARROLLADOR", "DIRECTOR"].includes(
        currentUser?.role_code || ""
    );

    const handleOpenCreate = () => {
        if (!canManageRepresentatives) return;
        resetForm();
        setSelectedRep(null);
        setViewMode("create");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleOpenEdit = (rep: Representative) => {
        if (!canManageRepresentatives) return;
        setSelectedRep(rep);
        setNombre(rep.nombre || rep.name || "");
        setEmail(rep.email || "");
        setPassword("");
        setConfirmPassword("");
        setShowPassword(false);
        setRoleCode(rep.roleCode || "ANALISTA_PROCESOS");
        setTitle(rep.title || "Analista UGD");
        setUbicacion(rep.ubicacion || rep.location || DEFAULT_UBICACION);
        setEstado(rep.estado === "pausado" || rep.estado === "inactivo" ? "pausado" : "activo");
        setUserIsActive(rep.userIsActive !== false);
        setViewMode("edit");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleBackToList = () => {
        setViewMode("list");
        setSelectedRep(null);
        resetForm();
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const handleSaveCreate = async () => {
        if (!canManageRepresentatives) {
            toast.error("No tienes permisos para registrar representantes");
            return;
        }
        const trimmedNombre = nombre.trim();
        const trimmedEmail = email.trim().toLowerCase();

        if (!trimmedNombre) {
            toast.error("El nombre completo del representante es obligatorio");
            return;
        }

        if (!trimmedEmail) {
            toast.error("El correo institucional es obligatorio");
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedEmail)) {
            toast.error("Por favor ingresa un correo electrónico válido");
            return;
        }

        if (!password || password.length < 6) {
            toast.error("La contraseña debe tener al menos 6 caracteres");
            return;
        }

        if (password !== confirmPassword) {
            toast.error("Las contraseñas no coinciden");
            return;
        }

        setSubmitting(true);
        try {
            await AppointmentService.createRepresentative({
                nombre: trimmedNombre,
                email: trimmedEmail,
                password,
                roleCode,
                title: title.trim() || (ADMIN_ROLES.find((r) => r.code === roleCode)?.label || "Analista UGD"),
                ubicacion: ubicacion.trim() || DEFAULT_UBICACION,
                capacidad: 1,
                estado,
                userIsActive,
            });
            toast.success("Representante registrado y credenciales asignadas exitosamente");
            handleBackToList();
            fetchRepresentatives();
        } catch (error: unknown) {
            const err = error as Error;
            toast.error(err.message || "Error al registrar representante");
        } finally {
            setSubmitting(false);
        }
    };

    const handleSaveEdit = async () => {
        if (!canManageRepresentatives) {
            toast.error("No tienes permisos para editar representantes");
            return;
        }
        if (!selectedRep) return;
        const trimmedNombre = nombre.trim();
        const trimmedEmail = email.trim().toLowerCase();

        if (!trimmedNombre) {
            toast.error("El nombre completo no puede estar vacío");
            return;
        }

        if (trimmedEmail) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(trimmedEmail)) {
                toast.error("El formato del correo electrónico no es válido");
                return;
            }
        }

        if (password && password.length < 6) {
            toast.error("Si vas a cambiar la contraseña, debe tener al menos 6 caracteres");
            return;
        }

        if (password && password !== confirmPassword) {
            toast.error("Las contraseñas no coinciden");
            return;
        }

        setSubmitting(true);
        try {
            await AppointmentService.updateRepresentative(selectedRep.id, {
                nombre: trimmedNombre,
                title: title.trim() || "Analista UGD",
                ubicacion: ubicacion.trim() || DEFAULT_UBICACION,
                capacidad: 1,
                estado,
                userIsActive,
                email: trimmedEmail || undefined,
                password: password.trim() || undefined,
                roleCode,
            });
            toast.success("Datos y permisos del representante actualizados exitosamente");
            handleBackToList();
            fetchRepresentatives();
        } catch (error: unknown) {
            const err = error as Error;
            toast.error(err.message || "Error al actualizar representante");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!canManageRepresentatives) {
            toast.error("No tienes permisos para eliminar representantes");
            return;
        }
        if (!deletingRep) return;
        setSubmitting(true);
        try {
            await AppointmentService.deleteRepresentative(deletingRep.id);
            toast.success("Representante eliminado del directorio");
            setDeletingRep(null);
            fetchRepresentatives();
        } catch (error: unknown) {
            const err = error as Error;
            toast.error(err.message || "Error al eliminar el representante");
        } finally {
            setSubmitting(false);
        }
    };

    // Listado filtrado
    const filteredReps = useMemo(() => {
        return representatives.filter((rep) => {
            const repName = (rep.nombre || rep.name || "").toLowerCase();
            const repEmail = (rep.email || "").toLowerCase();
            const repTitle = (rep.title || "").toLowerCase();
            const repRole = (rep.role || "").toLowerCase();
            const query = searchQuery.toLowerCase().trim();

            const matchesQuery =
                !query ||
                repName.includes(query) ||
                repTitle.includes(query) ||
                repEmail.includes(query) ||
                repRole.includes(query);

            const isRepActive = rep.estado === "activo" || rep.estado === "disponible";
            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "active" && isRepActive) ||
                (statusFilter === "inactive" && !isRepActive);

            return matchesQuery && matchesStatus;
        });
    }, [representatives, searchQuery, statusFilter]);

    // Estadísticas
    const stats = useMemo(() => {
        const total = representatives.length;
        const active = representatives.filter((r) => r.estado === "activo" || r.estado === "disponible").length;
        const inactive = total - active;
        return { total, active, inactive };
    }, [representatives]);

    // Iniciales
    const getInitials = (name: string) => {
        if (!name) return "UG";
        const parts = name.trim().split(" ");
        if (parts.length >= 2) {
            return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
        }
        return name.slice(0, 2).toUpperCase();
    };

    if (canManageRepresentatives && (viewMode === "create" || viewMode === "edit")) {
        return (
            <RoleGuard
                allowedRoles={["DESARROLLADOR", "DIRECTOR"]}
                moduleName="Gestión de Representantes"
            >
                <RepresentanteFormView
                    isEdit={viewMode === "edit"}
                    selectedRep={selectedRep}
                    nombre={nombre}
                    onNombreChange={setNombre}
                    email={email}
                    onEmailChange={setEmail}
                    password={password}
                    onPasswordChange={setPassword}
                    confirmPassword={confirmPassword}
                    onConfirmPasswordChange={setConfirmPassword}
                    showPassword={showPassword}
                    onToggleShowPassword={() => setShowPassword(!showPassword)}
                    roleCode={roleCode}
                    onRoleCodeChange={setRoleCode}
                    title={title}
                    onTitleChange={setTitle}
                    ubicacion={ubicacion}
                    onUbicacionChange={setUbicacion}
                    estado={estado}
                    onEstadoChange={setEstado}
                    userIsActive={userIsActive}
                    onUserIsActiveChange={setUserIsActive}
                    submitting={submitting}
                    onBack={handleBackToList}
                    onSubmit={viewMode === "edit" ? handleSaveEdit : handleSaveCreate}
                    suggestedRoles={SUGGESTED_ROLES}
                    adminRoles={ADMIN_ROLES}
                />
            </RoleGuard>
        );
    }

    return (
        <RoleGuard
            allowedRoles={["DESARROLLADOR", "DIRECTOR", "ANALISTA_PROCESOS", "ANALISTA_TECNICO"]}
            moduleName="Directorio de Representantes"
        >
            <div className="space-y-5 pb-14 max-w-7xl mx-auto w-full px-2 sm:px-0">
                {/* Cabecera limpia directamente sobre el fondo del dashboard */}
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-1">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-gold-light border border-gold-border text-gold shrink-0">
                            <UserCheck className="w-5 h-5 text-gold" />
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                                Directorio de Representantes UGD
                            </h1>
                            <p className="text-muted-foreground text-xs sm:text-sm mt-0.5">
                                Personal asignado a la atención presencial y supervisión doctoral.
                            </p>
                        </div>
                    </div>

                    {canManageRepresentatives && (
                        <Button
                            onClick={handleOpenCreate}
                            className="bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl flex items-center justify-center gap-2 px-4 h-9 text-xs sm:text-sm transition-all w-full sm:w-auto cursor-pointer"
                        >
                            <Plus className="w-4 h-4" /> Registrar Nuevo Representante
                        </Button>
                    )}
                </header>

                {/* Contenedor Único: Métricas + Filtros + Tabla + Pie */}
                <div className="bg-card border border-border rounded-2xl overflow-hidden">
                    <RepresentantesStats stats={stats} defaultUbicacion={DEFAULT_UBICACION} />

                    <RepresentantesFilterBar
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        statusFilter={statusFilter}
                        onStatusChange={setStatusFilter}
                        totalCount={stats.total}
                        activeCount={stats.active}
                        inactiveCount={stats.inactive}
                    />

                    <RepresentantesTable
                        loading={loading}
                        representatives={representatives}
                        filteredReps={filteredReps}
                        searchQuery={searchQuery}
                        canManage={canManageRepresentatives}
                        onClearSearch={() => setSearchQuery("")}
                        onOpenCreate={handleOpenCreate}
                        onOpenEdit={handleOpenEdit}
                        onDelete={setDeletingRep}
                        getInitials={getInitials}
                        defaultUbicacion={DEFAULT_UBICACION}
                    />
                </div>

                {/* Modal de Confirmación para Eliminar */}
                {canManageRepresentatives && (
                    <DeleteRepresentanteDialog
                        isOpen={!!deletingRep}
                        representative={deletingRep}
                        onClose={() => setDeletingRep(null)}
                        onConfirm={handleDelete}
                        isSubmitting={submitting}
                    />
                )}
            </div>
        </RoleGuard>
    );
}
