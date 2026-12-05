import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

/** Encabezado de pantalla: orientación (título, contexto) a la izquierda, acciones a la derecha. */
export function PageHeader({
  title,
  description,
  leading,
  meta,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  leading?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 items-start gap-3">
        {leading && <div className="shrink-0 pt-0.5">{leading}</div>}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="page-title">{title}</h1>
            {meta}
          </div>
          {description && <p className="mt-0.5 max-w-2xl text-sm text-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Grupo de contenido con título sobrio y acción opcional. No dibuja tarjeta. */
export function Section({
  title,
  count,
  icon,
  tone = "ink",
  actions,
  children,
  className = "",
}: {
  title: ReactNode;
  count?: ReactNode;
  icon?: ReactNode;
  tone?: "ink" | "danger" | "signal" | "done" | "info";
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const toneClass = {
    ink: "text-ink",
    danger: "text-danger",
    signal: "text-signal",
    done: "text-done",
    info: "text-info",
  }[tone];
  return (
    <section className={className}>
      <div className="mb-2 flex min-h-[1.75rem] flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <h2 className={`flex shrink-0 items-center gap-1.5 text-sm font-semibold ${toneClass}`}>
          {icon}
          <span>{title}</span>
          {count !== undefined && <span className="font-hud font-normal text-muted">{count}</span>}
        </h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-lg border border-dashed border-border px-4 text-center ${
        compact ? "py-5" : "py-10"
      }`}
    >
      {icon && <div className="mb-2 text-faint">{icon}</div>}
      <p className="text-sm font-medium text-ink">{title}</p>
      {description && <p className="mt-0.5 max-w-sm text-xs text-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "indigo",
  label,
  className = "",
}: {
  value: number;
  tone?: "indigo" | "signal" | "done" | "danger" | "info";
  label?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const bar = {
    indigo: "bg-indigo",
    signal: "bg-signal",
    done: "bg-done",
    danger: "bg-danger",
    info: "bg-info",
  }[tone];
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`h-1 w-full overflow-hidden rounded-full bg-panelRaised ${className}`}
    >
      <div className={`h-full rounded-full transition-[width] duration-300 ${bar}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Mantiene la pestaña activa a la vista cuando el selector se desplaza de lado (sin mover la página). */
function keepTabVisible(tab: HTMLButtonElement | null) {
  const list = tab?.parentElement;
  if (!tab || !list) return;
  if (tab.offsetLeft < list.scrollLeft) list.scrollLeft = tab.offsetLeft - 8;
  else if (tab.offsetLeft + tab.offsetWidth > list.scrollLeft + list.clientWidth) list.scrollLeft = tab.offsetLeft + tab.offsetWidth - list.clientWidth + 8;
}

/** Selector de vista con semántica de pestañas y estado visible sin depender del color. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className = "",
}: {
  options: { id: T; label: ReactNode; count?: number; tone?: "danger" }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={`relative flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-base p-0.5 scrollbar-none ${className}`}
    >
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            ref={active ? keepTabVisible : undefined}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.id)}
            className={`flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs sm:px-2.5 font-medium transition-colors [@media(pointer:coarse)]:h-8 ${
              active ? "bg-panelRaised text-ink" : o.tone === "danger" ? "text-danger hover:bg-panel" : "text-muted hover:bg-panel hover:text-ink"
            }`}
          >
            {o.label}
            {o.count !== undefined && <span className={`font-hud ${active ? "text-muted" : "text-faint"}`}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Modal con estructura fija: cabecera, cuerpo desplazable y pie. El teclado lo aporta useModalKeyboard. */
export function Modal({
  title,
  description,
  onClose,
  footer,
  children,
  size = "md",
}: {
  title: ReactNode;
  description?: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const width = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" }[size];
  return (
    <div
      className="fixed inset-0 z-50 flex justify-center bg-black/60 p-3 sm:p-6 animate-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`flex max-h-full w-full ${width} flex-col rounded-xl border border-border bg-panel shadow-2xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-border px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" data-modal-close className="btn btn-ghost btn-sm btn-icon -mr-1">
            <X size={15} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-3 sm:px-5">{footer}</div>}
      </div>
    </div>
  );
}

/**
 * Prepara todas las tablas de la app para mostrarse como fichas en móvil (ver table[data-cards] en index.css):
 * cada celda recibe como etiqueta el texto de su encabezado, de modo que ninguna columna se pierde.
 */
export function useResponsiveTables() {
  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 767px)");
    let frame = 0;
    const label = () => {
      frame = 0;
      if (!mobile.matches) return;
      document.querySelectorAll<HTMLTableElement>("table").forEach((table) => {
        const headers = Array.from(table.querySelectorAll(":scope > thead > tr:last-child > th")).map((th) => th.textContent?.trim() || "");
        if (headers.length === 0) return;
        table.setAttribute("data-cards", "");
        table.querySelectorAll<HTMLTableRowElement>(":scope > tbody > tr, :scope > tfoot > tr").forEach((row) => {
          Array.from(row.cells).forEach((cell, i) => {
            if (cell.colSpan > 1) return;
            const header = headers[i] || "";
            if (cell.getAttribute("data-label") !== header) cell.setAttribute("data-label", header);
            if (i === 0) cell.setAttribute("data-role", "title");
            else if (/^acci[oó]n/i.test(header) || header === "") cell.setAttribute("data-role", "actions");
            if (i === 0 && header && !cell.querySelector("[data-card-label]")) cell.setAttribute("title", header);
          });
        });
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(label);
    };
    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    mobile.addEventListener("change", schedule);
    return () => {
      observer.disconnect();
      mobile.removeEventListener("change", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
}

const OVERLAY_SELECTOR = ".fixed.inset-0";
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const CLOSE_SELECTOR =
  '[data-modal-close],button[aria-label*="errar"],button[title*="errar"],button[aria-label*="ancelar"],button[title*="ancelar"]';

function isModalOverlay(el: Element) {
  if (el.hasAttribute("data-no-modal")) return false;
  const style = getComputedStyle(el);
  return style.pointerEvents !== "none" && style.visibility !== "hidden" && el.children.length > 0;
}

function topOverlay(): HTMLElement | null {
  const overlays = Array.from(document.querySelectorAll<HTMLElement>(OVERLAY_SELECTOR)).filter(isModalOverlay);
  if (overlays.length === 0) return null;
  // Mayor z-index gana; en empate, el último en el DOM (es el que se pinta encima).
  return overlays.reduce((top, el) =>
    (Number(getComputedStyle(el).zIndex) || 0) >= (Number(getComputedStyle(top).zIndex) || 0) ? el : top
  );
}

function closeOverlay(overlay: HTMLElement) {
  const byAttr = overlay.querySelector<HTMLElement>(CLOSE_SELECTOR);
  if (byAttr) return byAttr.click();
  const byIcon = overlay.querySelector("button svg.lucide-x")?.closest("button");
  if (byIcon) return byIcon.click();
  const byText = Array.from(overlay.querySelectorAll("button")).find((b) => /^\s*(cancelar|cerrar)\s*$/i.test(b.textContent || ""));
  if (byText) return byText.click();
  overlay.click();
}

/**
 * Comportamiento de teclado común para todos los modales de la app (muchos están hechos a mano):
 * rol y nombre accesibles, foco dentro del diálogo, Tab cíclico, Escape cierra y el foco vuelve al origen.
 */
export function useModalKeyboard() {
  const lastFocusOutside = useRef<HTMLElement | null>(null);
  const current = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let frame = 0;
    const sync = () => {
      frame = 0;
      const overlay = topOverlay();
      if (overlay === current.current) return;
      if (overlay) {
        overlay.setAttribute("data-wos-overlay", "");
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        const heading = overlay.querySelector("h1,h2,h3")?.textContent?.trim();
        if (heading) overlay.setAttribute("aria-label", heading);
        if (!overlay.contains(document.activeElement)) {
          overlay.tabIndex = -1;
          overlay.focus({ preventScroll: true });
        }
      } else if (lastFocusOutside.current?.isConnected) {
        lastFocusOutside.current.focus({ preventScroll: true });
      }
      current.current = overlay;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });

    // autoFocus mueve el foco antes de que el observador vea el modal: se recuerda el último foco externo.
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest?.(OVERLAY_SELECTOR)) lastFocusOutside.current = target;
    };
    document.addEventListener("focusin", onFocusIn);

    const onKeyDown = (e: KeyboardEvent) => {
      const overlay = topOverlay();
      if (!overlay) return;
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        closeOverlay(overlay);
      } else if (e.key === "Tab") {
        const items = Array.from(overlay.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
        if (items.length === 0) {
          e.preventDefault();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (!overlay.contains(active) || active === overlay) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      observer.disconnect();
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("keydown", onKeyDown);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
}
