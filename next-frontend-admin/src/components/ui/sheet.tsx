"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

interface SheetProps {
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const SheetContext = React.createContext<{ isOpen: boolean; setIsOpen: (v: boolean) => void }>({ isOpen: false, setIsOpen: () => {} });

// Contador global para bloquear el scroll del fondo (body) mientras el panel lateral esté abierto
let openSheetsCount = 0;
let originalBodyOverflow = "";

function Sheet({ children, open: controlledOpen, onOpenChange }: SheetProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;

  const handleSetOpen = React.useCallback((val: boolean) => {
    if (!isControlled) {
      setUncontrolledOpen(val);
    }
    onOpenChange?.(val);
  }, [isControlled, onOpenChange]);

  React.useEffect(() => {
    if (!isOpen) return;

    if (openSheetsCount === 0) {
      originalBodyOverflow = document.body.style.overflow || "";
      document.body.style.overflow = "hidden";
    }
    openSheetsCount++;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleSetOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      openSheetsCount--;
      if (openSheetsCount <= 0) {
        openSheetsCount = 0;
        document.body.style.overflow = originalBodyOverflow;
      }
    };
  }, [isOpen, handleSetOpen]);

  return (
    <SheetContext.Provider value={{ isOpen, setIsOpen: handleSetOpen }}>
      {children}
    </SheetContext.Provider>
  );
}

function SheetTrigger({ children }: { asChild?: boolean; children: React.ReactNode }) {
  const { setIsOpen } = React.useContext(SheetContext);
  return (
    <div onClick={() => setIsOpen(true)} className="inline-block cursor-pointer">
      {children}
    </div>
  );
}

const TRANSITION_MS = 180;

function SheetContent({ className, children }: { className?: string; children: React.ReactNode }) {
  const { isOpen, setIsOpen } = React.useContext(SheetContext);
  const [shouldRender, setShouldRender] = React.useState(false);
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    let closeTimer: ReturnType<typeof setTimeout> | null = null;

    if (isOpen) {
      setShouldRender(true);
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    } else {
      setIsVisible(false);
      closeTimer = setTimeout(() => {
        setShouldRender(false);
      }, TRANSITION_MS);
    }

    return () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      if (closeTimer) clearTimeout(closeTimer);
    };
  }, [isOpen]);

  if (!shouldRender || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-50 flex justify-end",
        !isOpen && "pointer-events-none"
      )}
    >
      {/* Overlay ligero sin backdrop-blur para evitar repintados costosos en GPU */}
      <div
        onClick={() => setIsOpen(false)}
        className={cn(
          "fixed inset-0 bg-foreground/35 transition-opacity duration-[180ms] ease-out motion-reduce:transition-none",
          isVisible ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Panel lateral con transición CSS pura (compositor nativo: opacity + transform) */}
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 w-full max-w-md bg-card border-l border-border p-6 shadow-xl overflow-y-auto text-foreground flex flex-col h-full transition-[opacity,transform] duration-[180ms] ease-out motion-reduce:transition-none",
          isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-2",
          className
        )}
      >
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="absolute top-4 right-4 text-muted-subtle hover:text-foreground p-1.5 rounded-xl hover:bg-surface-hover transition-colors cursor-pointer"
          title="Cerrar"
          aria-label="Cerrar panel"
        >
          <X className="w-5 h-5" />
        </button>
        {children}
      </div>
    </div>,
    document.body
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1.5 mb-4", className)} {...props} />;
}

function SheetTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 className={cn("text-foreground text-lg font-bold flex items-center gap-2", className)} {...props} />;
}

function SheetDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-xs text-muted-foreground", className)} {...props} />;
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-2 mt-auto", className)} {...props} />;
}

export { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter };
