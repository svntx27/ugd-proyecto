"use client";

import React from "react";
import { Appointment, AppointmentParticipant } from "@/services/appointment.service";
import { UserAppointment, UserDetail } from "@/services/user.service";

export interface CitaDetallePDFProps {
    appointment: UserAppointment | Appointment;
    user?: UserDetail | null;
    studentName: string;
    studentCedula: string;
    studentEmail: string;
    studentProgram: string;
    studentFacultad?: string | null;
    rawDate: string;
    rawTime: string;
    status: string;
    subject: string;
    repName: string;
    repTitle: string;
    repLocation: string;
    notes: string;
    attendedBy: string;
    attendedAtStr?: string | null;
    participants?: AppointmentParticipant[];
}

export function CitaDetallePDF({
    appointment,
    studentName,
    studentCedula,
    studentEmail,
    studentProgram,
    studentFacultad,
    rawDate,
    rawTime,
    status,
    subject,
    repName,
    repTitle,
    repLocation,
    notes,
    attendedBy,
    attendedAtStr,
    participants = [],
}: CitaDetallePDFProps) {
    return (
        <>
            {/* CSS específico para impresión oficial A4 */}
            <style dangerouslySetInnerHTML={{
                __html: `
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 12mm 15mm 15mm 15mm;
                    }
                    body * {
                        visibility: hidden !important;
                    }
                    #cita-detalle-print-area, #cita-detalle-print-area * {
                        visibility: visible !important;
                    }
                    #cita-detalle-print-area {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        display: block !important;
                        background: #ffffff !important;
                        color: #111111 !important;
                        z-index: 999999 !important;
                    }
                    .print-avoid-break {
                        page-break-inside: avoid !important;
                        break-inside: avoid !important;
                    }
                }
            `}} />

            {/* DOCUMENTO OFICIAL A4 PARA IMPRESIÓN Y DESCARGA EN PDF (OCULTO EN PANTALLA) */}
            <div id="cita-detalle-print-area" className="hidden">
                <div className="w-full bg-white text-[#111111] leading-tight text-[10pt] p-4">
                    {/* MEMBRETE INSTITUCIONAL */}
                    <header className="border-b-2 border-[#172D4D] pb-3 mb-4">
                        <div className="flex items-center justify-between gap-4">
                            <div className="w-16 h-16 shrink-0 flex items-center justify-center p-1 bg-white">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src="/logo-uce.png"
                                    alt="Escudo Universidad Central del Ecuador"
                                    className="w-full h-full object-contain"
                                />
                            </div>

                            <div className="text-center flex-1">
                                <h1 className="text-[12pt] font-bold uppercase tracking-wide text-[#172D4D] leading-none mb-1">
                                    Universidad Central del Ecuador
                                </h1>
                                <h2 className="text-[9pt] font-semibold uppercase tracking-wider text-[#333333] leading-tight">
                                    Vicerrectorado de Investigación, Doctorados e Innovación
                                </h2>
                                <h3 className="text-[8.5pt] uppercase text-[#444444] font-medium leading-tight">
                                    Dirección General de Posgrado • Unidad de Gestión de Doctorados (UGD)
                                </h3>
                                <div className="mt-1.5 inline-block px-3 py-0.5 bg-[#F8F6F0] border border-[#B58A45]/60 rounded text-[8.5pt] font-bold uppercase tracking-wider text-[#172D4D]">
                                    Constancia Oficial de Cita Presencial y Acuerdos Suscritos
                                </div>
                            </div>

                            <div className="w-40 text-right text-[7.5pt] border border-[#B58A45]/50 p-2 rounded bg-[#FAF8F5] space-y-1 shrink-0">
                                <div>
                                    <span className="font-bold text-[#172D4D] block uppercase">Folio de Cita:</span>
                                    <span className="font-mono font-bold text-[9pt]">UGD-CITA-{appointment.id}</span>
                                </div>
                                <div className="border-t border-[#B58A45]/30 pt-1">
                                    <span className="text-gray-600 block">Fecha Emisión:</span>
                                    <span className="font-medium">{new Date().toLocaleDateString("es-EC", { day: "2-digit", month: "long", year: "numeric" })}</span>
                                </div>
                            </div>
                        </div>
                    </header>

                    {/* DATOS DEL TURNO Y DEL DOCTORANDO */}
                    <div className="grid grid-cols-2 gap-4 mb-4 text-[8.5pt]">
                        <div className="border border-gray-300 rounded p-2.5 space-y-1.5 bg-[#FAF8F5]/30">
                            <h4 className="font-bold text-[#172D4D] text-[9pt] border-b border-gray-200 pb-1 uppercase">
                                I. Información del Doctorando / Integrante
                            </h4>
                            <p><strong>Nombres y Apellidos:</strong> {studentName}</p>
                            <p><strong>Cédula de Identidad:</strong> {studentCedula}</p>
                            <p><strong>Correo Institucional:</strong> {studentEmail}</p>
                            <p><strong>Programa Doctoral:</strong> {studentProgram}</p>
                            <p><strong>Facultad:</strong> {studentFacultad}</p>
                        </div>

                        <div className="border border-gray-300 rounded p-2.5 space-y-1.5 bg-[#FAF8F5]/30">
                            <h4 className="font-bold text-[#172D4D] text-[9pt] border-b border-gray-200 pb-1 uppercase">
                                II. Datos del Turno Presencial
                            </h4>
                            <p><strong>Fecha del Turno:</strong> {rawDate}</p>
                            <p><strong>Hora:</strong> {rawTime}</p>
                            <p><strong>Estado:</strong> {status.toUpperCase()}</p>
                            <p><strong>Asesor UGD:</strong> {repName} ({repTitle})</p>
                            <p><strong>Ubicación:</strong> {repLocation}</p>
                            <p><strong>Motivo Original:</strong> {subject}</p>
                        </div>
                    </div>

                    {/* ACOMPAÑANTES / REUNIÓN GRUPAL (SI EXISTEN) */}
                    {participants.length > 0 && (
                        <div className="border border-gray-300 rounded p-2.5 mb-4 text-[8.5pt] bg-[#FAF8F5]/30 print-avoid-break">
                            <h4 className="font-bold text-[#172D4D] text-[9pt] border-b border-gray-200 pb-1 mb-2 uppercase">
                                Doctorandos Acompañantes (Reunión Grupal — {participants.length})
                            </h4>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                                {participants.map((p, idx) => (
                                    <p key={p.user_id}>
                                        <strong>{idx + 1}. {p.nombre}</strong>
                                        {p.cedula ? ` — C.I. ${p.cedula}` : ""}
                                        {p.email ? ` (${p.email})` : ""}
                                    </p>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* ACUERDOS Y NOTAS REGISTRADAS */}
                    <div className="border border-gray-300 rounded p-3 mb-6">
                        <h4 className="font-bold text-[#172D4D] text-[9.5pt] border-b border-gray-300 pb-1.5 mb-2.5 uppercase tracking-wide">
                            III. Acuerdos, Resoluciones y Registro de la Reunión Presencial
                        </h4>
                        <div className="text-[9pt] leading-relaxed whitespace-pre-wrap min-h-[140px] text-justify font-sans">
                            {notes ? notes : "No se registraron acuerdos específicos durante esta cita presencial."}
                        </div>
                        <div className="border-t border-gray-200 pt-2 mt-3 text-[7.5pt] text-gray-600 flex justify-between">
                            <span>Atendido por: <strong>{attendedBy || repName}</strong></span>
                            {attendedAtStr && (
                                <span>Fecha/Hora Registro: {new Date(attendedAtStr).toLocaleString("es-EC")}</span>
                            )}
                        </div>
                    </div>

                    {/* FIRMAS Y SELLO OFICIAL */}
                    <div className="grid grid-cols-2 gap-10 text-center mt-8 pt-4 border-t border-gray-300 print-avoid-break">
                        <div className="space-y-1">
                            <div className="h-16 flex items-end justify-center">
                                <div className="w-52 border-b border-black"></div>
                            </div>
                            <p className="font-bold text-[8.5pt] uppercase text-[#111111]">
                                {attendedBy || repName}
                            </p>
                            <p className="text-[7.5pt] text-gray-600">
                                {repTitle} • Unidad de Gestión de Doctorados (UGD)
                            </p>
                            <p className="text-[7pt] text-gray-500">
                                Universidad Central del Ecuador
                            </p>
                        </div>

                        <div className="space-y-1">
                            <div className="h-16 flex items-end justify-center">
                                <div className="w-52 border-b border-black"></div>
                            </div>
                            <p className="font-bold text-[8.5pt] uppercase text-[#111111]">
                                {studentName}
                            </p>
                            <p className="text-[7.5pt] text-gray-600">
                                Doctorando / Estudiante • C.I. {studentCedula}
                            </p>
                            <p className="text-[7pt] text-gray-500">
                                Firma de Conformidad de Acuerdos
                            </p>
                        </div>
                    </div>

                    {/* PIE DE PÁGINA INSTITUCIONAL */}
                    <footer className="mt-8 pt-3 border-t border-gray-200 text-center text-[6.5pt] text-gray-500 leading-tight print-avoid-break">
                        <p>
                            Constancia de atención presencial emitida por el Sistema de la Unidad de Gestión de Doctorados (UGD) de la Universidad Central del Ecuador.
                        </p>
                        <p className="mt-0.5">
                            Av. América y Av. Universitaria • Ciudadela Universitaria • Quito - Ecuador.
                        </p>
                    </footer>
                </div>
            </div>
        </>
    );
}
