"use client";

import { useState } from "react";
import { MainCalendar } from "@/components/dashboard/MainCalendar";
import { RightPanel } from "@/components/dashboard/RightPanel";
import { CitaDetalleFullscreenView } from "@/components/citas/CitaDetalleFullscreenView";
import { Appointment } from "@/services/appointment.service";

export default function CalendarioPage() {
  const [currentViewDate, setCurrentViewDate] = useState<Date>(new Date());
  const [selectedRepId, setSelectedRepId] = useState<string>("all");
  const [viewingAppointment, setViewingAppointment] = useState<Appointment | null>(null);
  const [fullscreenAppointment, setFullscreenAppointment] = useState<Appointment | null>(null);
  const [isNewModalRequested, setIsNewModalRequested] = useState(false);

  if (fullscreenAppointment) {
    return (
      <CitaDetalleFullscreenView
        appointment={fullscreenAppointment}
        onBack={() => setFullscreenAppointment(null)}
        onAppointmentUpdated={(updatedApp) => {
          setFullscreenAppointment((prev) => (prev ? { ...prev, ...updatedApp } : updatedApp));
        }}
      />
    );
  }

  return (
    <div className="w-full min-h-[calc(100vh-6rem)] bg-card border border-border rounded-2xl overflow-hidden flex flex-col lg:flex-row">
      <MainCalendar
        currentViewDate={currentViewDate}
        setCurrentViewDate={setCurrentViewDate}
        selectedRepId={selectedRepId}
        setSelectedRepId={setSelectedRepId}
        externalViewingAppointment={viewingAppointment}
        setExternalViewingAppointment={setViewingAppointment}
        isNewModalRequested={isNewModalRequested}
        setIsNewModalRequested={setIsNewModalRequested}
        onOpenFullscreen={(app) => {
          setViewingAppointment(null);
          setFullscreenAppointment(app);
        }}
      />
      <RightPanel
        currentViewDate={currentViewDate}
        setCurrentViewDate={setCurrentViewDate}
        selectedRepId={selectedRepId}
        setSelectedRepId={setSelectedRepId}
        onSelectAppointment={(app) => setViewingAppointment(app)}
        onRequestNewAppointment={() => setIsNewModalRequested(true)}
      />
    </div>
  );
}
