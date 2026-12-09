import { api, API_BASE_URL } from './api';

export interface SystemSetting {
    key: string;
    value: string;
    description?: string;
}

export interface TableInventoryItem {
    tableName: string;
    rowCount: number;
    columnCount: number;
    primaryKey: string;
    foreignKeysCount: number;
    indexesCount: number;
}

export interface AuditedModuleItem {
    name: string;
    basePath: string;
    endpointCount: number;
    methods: string[];
    status: 'OPERATIVO' | 'ERROR' | 'REGISTRADO';
    latencyMs: number | null;
    error?: string;
}

export interface AuditedEndpointItem {
    module: string;
    method: string;
    path: string;
    access: 'Protegido (JWT/RBAC)' | 'Público';
    moduleStatus: 'OPERATIVO' | 'ERROR' | 'REGISTRADO';
}

export interface SystemAuditSnapshot {
    metadata: {
        system: string;
        institution: string;
        generatedAt: string;
        generatedBy: {
            id: string;
            name: string;
            email: string;
            roleCode: string;
        };
        database: {
            engine: string;
            version: string;
            schema: string;
            tableCount: number;
            totalRecords: number;
        };
    };
    tableInventory: TableInventoryItem[];
    systemSettings: Array<{
        key: string;
        value: string;
        description: string | null;
        updatedAt: string;
    }>;
    rolesMatrix: Array<{
        code: string;
        name: string;
        description: string | null;
        userCount: number;
        permissionsCount: number;
        permissions: string[];
    }>;
    representatives: Array<{
        id: number;
        name: string;
        title: string;
        location: string;
        status: string;
        userEmail: string | null;
        userIsActive: boolean | null;
        appointmentsCount: number;
    }>;
    summaryMetrics: {
        users: {
            total: number;
            active: number;
            inactive: number;
            byRole: Record<string, number>;
        };
        appointments: {
            total: number;
            active: number;
            cancelled: number;
            completed: number;
            withNotes: number;
        };
        academic: {
            facultades: number;
            carreras: number;
            institucionesDestino: number;
            programasDoctorales: number;
            convenios: number;
            doctorandos: number;
            expedientes: number;
            adendas: number;
            devengamientos: number;
            alertasLegales: number;
            expedientesPorEstado: Record<string, number>;
        };
    };
    apiAudit?: {
        runtime: {
            nodeEnv: string;
            uptimeSeconds: number;
            dbStatus: 'OPERATIVO' | 'ERROR';
            dbPingMs: number;
            sseActiveConnections: number;
            envChecks: Array<{
                variable: string;
                configured: boolean;
            }>;
        };
        totals: {
            modules: number;
            operationalModules: number;
            failingModules: number;
            endpoints: number;
            protectedEndpoints: number;
            publicEndpoints: number;
        };
        modules: AuditedModuleItem[];
        endpoints: AuditedEndpointItem[];
    };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
}

async function fetchAuthorizedDownload(
    endpoint: string,
    payload: Record<string, unknown>,
    fallbackFilename: string,
    fallbackError: string
): Promise<void> {
    const token = localStorage.getItem('admin_token');
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token || ''}`,
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || fallbackError);
    }

    const disposition = response.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match?.[1] || fallbackFilename;

    const blob = await response.blob();
    triggerBlobDownload(blob, filename);
}

export const SettingsService = {
    getSettings: async (): Promise<SystemSetting[]> => {
        return api.get<SystemSetting[]>('/settings');
    },

    updateSetting: async (key: string, value: unknown): Promise<SystemSetting> => {
        return api.put<SystemSetting>('/settings', { key, value });
    },

    bulkUpdateSettings: async (settingsObj: Record<string, unknown>): Promise<SystemSetting[]> => {
        return api.post<SystemSetting[]>('/settings/bulk', { settings: settingsObj });
    },

    downloadDatabaseBackup: async (password: string): Promise<void> => {
        const dateStr = new Date().toISOString().split('T')[0];
        await fetchAuthorizedDownload(
            '/settings/backup',
            { password },
            `UGD_Database_Backup_${dateStr}.json`,
            'Error al descargar respaldo JSON de la base de datos'
        );
    },

    downloadDatabaseSqlBackup: async (
        password: string,
        includePasswordHashes = true
    ): Promise<void> => {
        const dateStr = new Date().toISOString().split('T')[0];
        const suffix = includePasswordHashes ? 'Full' : 'Sanitized';
        await fetchAuthorizedDownload(
            '/settings/backup/sql',
            { password, includePasswordHashes },
            `UGD_Database_Backup_${suffix}_${dateStr}.sql`,
            'Error al descargar respaldo SQL de la base de datos'
        );
    },

    downloadDatabaseSchemaSql: async (password: string): Promise<void> => {
        const dateStr = new Date().toISOString().split('T')[0];
        await fetchAuthorizedDownload(
            '/settings/backup/schema',
            { password },
            `UGD_Database_Schema_${dateStr}.sql`,
            'Error al descargar el schema SQL de las tablas'
        );
    },

    getSystemAuditSnapshot: async (password: string): Promise<SystemAuditSnapshot> => {
        const token = localStorage.getItem('admin_token');
        const response = await fetch(`${API_BASE_URL}/settings/audit-snapshot`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token || ''}`,
            },
            body: JSON.stringify({ password }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || errorData.message || 'Error al obtener datos de auditoría del sistema');
        }

        return response.json();
    },

    purgeHistory: async (targetStatuses: string[]): Promise<{ message: string, deleted_rows: number }> => {
        return api.post<{ message: string, deleted_rows: number }>('/settings/purge-history', { targetStatuses });
    }
};
