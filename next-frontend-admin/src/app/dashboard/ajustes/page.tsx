"use client";

import { useEffect, useState, useMemo } from "react";
import { SettingsService } from "@/services/settings.service";
import { AppointmentService, Representative } from "@/services/appointment.service";
import { AuthService, AdminUser } from "@/services/auth.service";
import { RoleGuard } from "@/components/auth/RoleGuard";
import {
    Clock,
    Megaphone,
    FileSignature,
    Database,
    Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { CustomSelectOption } from "@/components/ui/custom-select";

import { SettingsNav, SettingsNavItem } from "@/components/ajustes/SettingsNav";
import { SettingsSaveBar } from "@/components/ajustes/SettingsSaveBar";
import { HorariosConfigSection } from "@/components/ajustes/HorariosConfigSection";
import { SystemBannerSection } from "@/components/ajustes/SystemBannerSection";
import { DocumentSignerSection } from "@/components/ajustes/DocumentSignerSection";
import {
    DatabaseBackupSection,
    type SystemExportAction,
} from "@/components/ajustes/DatabaseBackupSection";
import {
    exportSystemAuditCsv,
    exportSystemAuditExcel,
    exportSystemAuditPdf,
} from "@/lib/system-audit-export.helper";
import { PDF_SIGNER_DEFAULT_SETTINGS } from "@/lib/pdf-signer.helper";
import { BANNER_DEFAULT_SETTINGS, isBannerScheduleInvalid } from "@/lib/banner-config.helper";

type SettingsTabId = "operacion" | "portal" | "firma" | "sistema";

const INITIAL_SETTINGS: Record<string, string> = {
    system_status: "online",
    start_hour: "08:00",
    end_hour: "16:00",
    slot_interval: "30",
    max_advance_days: "4",
    max_turns_per_day: "4",
    ...BANNER_DEFAULT_SETTINGS,
    ...PDF_SIGNER_DEFAULT_SETTINGS,
};

const OPERACION_KEYS = [
    "system_status",
    "start_hour",
    "end_hour",
    "slot_interval",
    "max_advance_days",
    "max_turns_per_day",
];

const PORTAL_KEYS = Object.keys(BANNER_DEFAULT_SETTINGS);

const FIRMA_KEYS = Object.keys(PDF_SIGNER_DEFAULT_SETTINGS);

const START_HOUR_OPTIONS: CustomSelectOption[] = [
    { value: "07:00", label: "07:00 AM", sublabel: "Apertura anticipada" },
    { value: "07:30", label: "07:30 AM" },
    { value: "08:00", label: "08:00 AM", sublabel: "Horario estándar UGD", dotClass: "bg-primary" },
    { value: "08:30", label: "08:30 AM" },
    { value: "09:00", label: "09:00 AM" },
];

const END_HOUR_OPTIONS: CustomSelectOption[] = [
    { value: "14:00", label: "14:00 PM (2:00 PM)" },
    { value: "15:00", label: "15:00 PM (3:00 PM)" },
    { value: "16:00", label: "16:00 PM (4:00 PM)", sublabel: "Cierre habitual UGD", dotClass: "bg-primary" },
    { value: "17:00", label: "17:00 PM (5:00 PM)" },
    { value: "18:00", label: "18:00 PM (6:00 PM)" },
];

const SLOT_INTERVAL_OPTIONS: CustomSelectOption[] = [
    { value: "15", label: "15 Minutos", sublabel: "Atención rápida" },
    { value: "30", label: "30 Minutos", sublabel: "Estándar recomendado UGD", dotClass: "bg-primary" },
    { value: "45", label: "45 Minutos" },
    { value: "60", label: "60 Minutos (1 Hora)", sublabel: "Revisión doctoral extensa" },
];

const MAX_ADVANCE_DAYS_OPTIONS: CustomSelectOption[] = [
    { value: "4", label: "Desbloqueo a 4 Días", sublabel: "Recomendado UGD", dotClass: "bg-primary" },
    { value: "7", label: "Desbloqueo Semanal (7 Días)", sublabel: "Ventana de 1 semana" },
    { value: "14", label: "Desbloqueo Quincenal (14 Días)" },
    { value: "30", label: "Desbloqueo Mensual (30 Días)", sublabel: "Mes completo" },
];

const MAX_TURNS_PER_DAY_OPTIONS: CustomSelectOption[] = [
    { value: "1", label: "1 Turno por Día", sublabel: "Máxima restricción" },
    { value: "2", label: "2 Turnos por Día" },
    { value: "3", label: "3 Turnos por Día" },
    { value: "4", label: "4 Turnos por Día", sublabel: "Default UGD", dotClass: "bg-primary" },
    { value: "5", label: "5 Turnos por Día" },
    { value: "6", label: "6 Turnos por Día" },
];

export default function AjustesPage() {
    const [currentUser, setCurrentUser] = useState<AdminUser | null>(null);
    const [representatives, setRepresentatives] = useState<Representative[]>([]);
    const [settings, setSettings] = useState<Record<string, string>>(INITIAL_SETTINGS);
    const [initialLoadedSettings, setInitialLoadedSettings] = useState<Record<string, string>>(INITIAL_SETTINGS);
    const [activeTab, setActiveTab] = useState<SettingsTabId>("operacion");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Modal de Respaldos DB y Auditoría
    const [backupModalOpen, setBackupModalOpen] = useState(false);
    const [selectedExportAction, setSelectedExportAction] = useState<SystemExportAction | null>(null);
    const [adminPassword, setAdminPassword] = useState("");
    const [includePasswordHashes, setIncludePasswordHashes] = useState(true);
    const [downloadingBackup, setDownloadingBackup] = useState(false);

    const fetchSettings = async () => {
        setLoading(true);
        try {
            const [data, repsData] = await Promise.all([
                SettingsService.getSettings(),
                AppointmentService.listRepresentatives().catch(() => []),
            ]);
            const map: Record<string, string> = { ...INITIAL_SETTINGS };
            (data || []).forEach((s) => {
                map[s.key] = s.value;
            });
            setSettings(map);
            setInitialLoadedSettings(map);
            setRepresentatives(repsData || []);
        } catch (error) {
            console.error("Error al cargar configuraciones", error);
            toast.error("Error al obtener configuraciones del sistema");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!AuthService.isAuthenticated()) {
            AuthService.logout();
            return;
        }

        const loadInitialData = async () => {
            setCurrentUser(AuthService.getCurrentUser());
            await fetchSettings();
        };

        void loadInitialData();
    }, []);

    // Detectar cambios pendientes y contarlos
    const changedKeys = useMemo(() => {
        return Object.keys(settings).filter(
            (key) => settings[key] !== initialLoadedSettings[key]
        );
    }, [settings, initialLoadedSettings]);

    const isDirty = changedKeys.length > 0;

    const handleSaveAll = async () => {
        if (isBannerScheduleInvalid(settings.banner_start_at, settings.banner_end_at)) {
            toast.error("La fecha y hora de fin del comunicado debe ser posterior a la de inicio");
            return;
        }
        setSaving(true);
        try {
            await SettingsService.bulkUpdateSettings(settings);
            setInitialLoadedSettings({ ...settings });
            toast.success("Ajustes del sistema guardados exitosamente");
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Error al guardar configuraciones";
            toast.error(message);
        } finally {
            setSaving(false);
        }
    };

    const handleDiscardChanges = () => {
        setSettings({ ...initialLoadedSettings });
        toast.info("Cambios descartados");
    };

    const handleRequestExport = (action: SystemExportAction) => {
        setSelectedExportAction(action);
        setIncludePasswordHashes(true);
        setAdminPassword("");
        setBackupModalOpen(true);
    };

    const handleDownloadBackupSubmit = async () => {
        if (!adminPassword) {
            toast.error("Debes ingresar tu contraseña");
            return;
        }
        if (!selectedExportAction) return;

        setDownloadingBackup(true);
        try {
            switch (selectedExportAction) {
                case "backup_json":
                    await SettingsService.downloadDatabaseBackup(adminPassword);
                    toast.success("Respaldo JSON generado y descargado correctamente");
                    break;
                case "backup_sql":
                    await SettingsService.downloadDatabaseSqlBackup(adminPassword, includePasswordHashes);
                    toast.success(
                        includePasswordHashes
                            ? "Respaldo SQL completo (con hashes bcrypt) descargado correctamente"
                            : "Respaldo SQL sanitizado (sin hashes) descargado correctamente"
                    );
                    break;
                case "backup_schema":
                    await SettingsService.downloadDatabaseSchemaSql(adminPassword);
                    toast.success("Schema SQL de tablas descargado correctamente");
                    break;
                case "audit_pdf": {
                    const snapshot = await SettingsService.getSystemAuditSnapshot(adminPassword);
                    await exportSystemAuditPdf(snapshot);
                    toast.success("Informe técnico de auditoría en PDF generado correctamente");
                    break;
                }
                case "audit_excel": {
                    const snapshot = await SettingsService.getSystemAuditSnapshot(adminPassword);
                    await exportSystemAuditExcel(snapshot);
                    toast.success("Libro Excel (.xlsx) de auditoría generado correctamente");
                    break;
                }
                case "audit_csv": {
                    const snapshot = await SettingsService.getSystemAuditSnapshot(adminPassword);
                    exportSystemAuditCsv(snapshot);
                    toast.success("Archivo CSV de auditoría generado correctamente");
                    break;
                }
            }
            setBackupModalOpen(false);
            setAdminPassword("");
            setSelectedExportAction(null);
        } catch (error: unknown) {
            const message =
                error instanceof Error
                    ? error.message
                    : "Contraseña incorrecta o error al generar la exportación";
            toast.error(message);
        } finally {
            setDownloadingBackup(false);
        }
    };

    const isDeveloper = currentUser?.role_code === "DESARROLLADOR";
    const canManageSigner = isDeveloper || currentUser?.role_code === "DIRECTOR";

    const navItems: SettingsNavItem[] = useMemo(() => {
        const items: SettingsNavItem[] = [
            {
                id: "operacion",
                label: "Operación y Horarios",
                description: "Estado del servicio, jornada presencial y límites de turnos.",
                icon: Clock,
                hasChanges: changedKeys.some((k) => OPERACION_KEYS.includes(k)),
            },
            {
                id: "portal",
                label: "Portal Estudiantil",
                description: "Visibilidad y comunicado institucional en cabecera.",
                icon: Megaphone,
                hasChanges: changedKeys.some((k) => PORTAL_KEYS.includes(k)),
            },
            {
                id: "firma",
                label: "Documentos y Firma PDF",
                description: "Autoridad firmante y formato FirmaEC en fichas técnicas.",
                icon: FileSignature,
                hasChanges: changedKeys.some((k) => FIRMA_KEYS.includes(k)),
            },
        ];

        if (isDeveloper) {
            items.push({
                id: "sistema",
                label: "Respaldos y Sistema",
                description: "Respaldos SQL/Schema/JSON y reportes técnicos de auditoría.",
                icon: Database,
                badge: "Técnico",
            });
        }

        return items;
    }, [changedKeys, isDeveloper]);

    return (
        <RoleGuard
            allowedRoles={["DESARROLLADOR", "DIRECTOR"]}
            moduleName="Ajustes del Sistema"
        >
            <div className="space-y-6 pb-16 max-w-7xl mx-auto w-full pt-1">
                {loading ? (
                    <div className="bg-card border border-border rounded-2xl p-16 text-center shadow-xs">
                        <div className="inline-flex items-center gap-2.5 text-primary font-medium text-sm">
                            <Loader2 className="w-5 h-5 animate-spin" />
                            <span>Cargando configuraciones operativas de la plataforma...</span>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
                        {/* Navegación lateral flotante (desktop) / desplegable (móvil y tablet) */}
                        <SettingsNav
                            items={navItems}
                            activeId={activeTab}
                            onSelect={(id) => setActiveTab(id as SettingsTabId)}
                            systemStatus={settings.system_status}
                        />

                        {/* Única superficie limpia para el contenido activo */}
                        <div className="flex-1 min-w-0 w-full bg-card rounded-2xl border border-border/80 shadow-2xs px-5 py-5 sm:px-8 sm:py-6">
                            {activeTab === "operacion" && (
                                <HorariosConfigSection
                                    settings={settings}
                                    onSettingsChange={setSettings}
                                    isDeveloper={isDeveloper}
                                    startHourOptions={START_HOUR_OPTIONS}
                                    endHourOptions={END_HOUR_OPTIONS}
                                    slotIntervalOptions={SLOT_INTERVAL_OPTIONS}
                                    maxAdvanceDaysOptions={MAX_ADVANCE_DAYS_OPTIONS}
                                    maxTurnsPerDayOptions={MAX_TURNS_PER_DAY_OPTIONS}
                                />
                            )}

                            {activeTab === "portal" && (
                                <SystemBannerSection
                                    settings={settings}
                                    onSettingsChange={setSettings}
                                />
                            )}

                            {activeTab === "firma" && (
                                <DocumentSignerSection
                                    settings={settings}
                                    onSettingsChange={setSettings}
                                    representatives={representatives}
                                    canEdit={canManageSigner}
                                />
                            )}

                            {activeTab === "sistema" && isDeveloper && (
                                <DatabaseBackupSection
                                    isDeveloper={isDeveloper}
                                    onRequestExport={handleRequestExport}
                                    selectedAction={selectedExportAction}
                                    isOpen={backupModalOpen}
                                    onClose={() => {
                                        setBackupModalOpen(false);
                                        setAdminPassword("");
                                        setSelectedExportAction(null);
                                    }}
                                    adminPassword={adminPassword}
                                    onPasswordChange={setAdminPassword}
                                    includePasswordHashes={includePasswordHashes}
                                    onIncludePasswordHashesChange={setIncludePasswordHashes}
                                    onSubmit={handleDownloadBackupSubmit}
                                    downloadingBackup={downloadingBackup}
                                />
                            )}
                        </div>
                    </div>
                )}

                {/* Barra flotante inferior cuando hay cambios sin guardar */}
                <SettingsSaveBar
                    isDirty={isDirty}
                    changedCount={changedKeys.length}
                    saving={saving}
                    onDiscard={handleDiscardChanges}
                    onSave={handleSaveAll}
                />
            </div>
        </RoleGuard>
    );
}
