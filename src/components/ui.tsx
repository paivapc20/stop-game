import { useEffect, type ButtonHTMLAttributes, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { Minus, Plus, X } from "lucide-react";
import { cn } from "@/utils/cn";
import { PLAYER_COLORS } from "@/game/types";

export type Variant = "primary" | "secondary" | "ghost" | "ink" | "good";
export type Size = "sm" | "md" | "lg" | "xl";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  full?: boolean;
}

export function Button({ variant = "primary", size = "md", full, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={cn("btn", `btn-${variant}`, `btn-${size}`, full && "w-full", className)} {...rest}>
      {children}
    </button>
  );
}

export function IconButton({ className, bordered, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { bordered?: boolean }) {
  return <button type="button" className={cn("icon-btn", bordered && "is-bordered", className)} {...rest} />;
}

export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("card", className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ num, children, className }: { num: number | string; children: ReactNode; className?: string }) {
  return (
    <h2 className={cn("section-title", className)}>
      <span className="num">{num}</span>
      {children}
    </h2>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-3 py-2 text-left">
      <span className="min-w-0">
        <span className="block font-bold">{label}</span>
        {description && <span className="block text-sm text-muted">{description}</span>}
      </span>
      <span className={cn("switch", checked && "is-on")} aria-hidden>
        <span className="switch-knob" />
      </span>
    </button>
  );
}

export function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  label,
  hint,
  format,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  label?: ReactNode;
  hint?: ReactNode;
  format?: (v: number) => string;
}) {
  const dec = () => onChange(Math.max(min, value - step));
  const inc = () => onChange(Math.min(max, value + step));
  return (
    <div className="flex items-center justify-between gap-3">
      {(label || hint) && (
        <span className="min-w-0">
          {label && <span className="block font-bold">{label}</span>}
          {hint && <span className="block text-sm text-muted">{hint}</span>}
        </span>
      )}
      <div className="inline-flex shrink-0 items-center rounded-xl border border-line bg-paper">
        <button type="button" className="icon-btn h-10 w-10" onClick={dec} disabled={value <= min} aria-label="Menos">
          <Minus size={16} />
        </button>
        <span className="tabnum w-12 text-center text-base font-extrabold">{format ? format(value) : value}</span>
        <button type="button" className="icon-btn h-10 w-10" onClick={inc} disabled={value >= max} aria-label="Más">
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
}) {
  return (
    <div className={cn("grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-paper-deep p-1", className)} role="radiogroup">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} className={cn("seg-btn", value === o.value && "is-on")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ selected, onClick, children, className }: { selected?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" aria-pressed={!!selected} onClick={onClick} className={cn("chip", selected && "is-on", className)}>
      {children}
    </button>
  );
}

export function Modal({ title, onClose, children, footer }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="anim-fade absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="anim-sheet relative w-full max-w-md rounded-t-3xl border border-line bg-sheet p-5 shadow-paper sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <IconButton onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </IconButton>
        </div>
        {children}
        {footer && <div className="mt-5">{footer}</div>}
      </div>
    </div>
  );
}

export function Avatar({ name, color, size = 36, className }: { name: string; color: number; size?: number; className?: string }) {
  const c = PLAYER_COLORS[(color ?? 0) % PLAYER_COLORS.length].hex;
  const initial = (name.trim()[0] || "?").toUpperCase();
  return (
    <span className={cn("avatar", className)} style={{ "--c": c, width: size, height: size, fontSize: Math.round(size * 0.46) } as CSSProperties} aria-hidden>
      {initial}
    </span>
  );
}

export function playerColor(color: number): string {
  return PLAYER_COLORS[(color ?? 0) % PLAYER_COLORS.length].hex;
}

export function LetterCircle({
  letter,
  size = 96,
  stroke = "var(--accent)",
  ring,
  className,
  animate,
}: {
  letter: string;
  size?: number;
  stroke?: string;
  ring?: { frac: number; color: string };
  className?: string;
  animate?: boolean;
}) {
  const r = 56;
  const c = 2 * Math.PI * r;
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full" aria-hidden>
        <g transform="translate(60 60) scale(0.86) translate(-60 -60)">
          <path d="M60 9 C 86 7, 111 27, 110 58 C 109 90, 87, 113, 59 112 C 31 111, 8, 89, 9 58 C 10 30, 34 11, 60 9" fill="none" stroke={stroke} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M63 14 C 84 13, 106 30, 105 58 C 104 84, 86, 107, 61 106" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" opacity="0.35" />
        </g>
        {ring && (
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke={ring.color}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - Math.max(0, Math.min(1, ring.frac)))}
            transform="rotate(-90 60 60)"
            style={{ transition: "stroke-dashoffset 0.12s linear" }}
          />
        )}
      </svg>
      <div className={cn("absolute inset-0 flex items-center justify-center font-hand font-bold leading-none", animate && "anim-pop")} style={{ fontSize: size * 0.62, color: stroke, transform: "rotate(-6deg)" }}>
        {letter}
      </div>
    </div>
  );
}

export function TopBar({ title, subtitle, left, right }: { title: ReactNode; subtitle?: ReactNode; left?: ReactNode; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-3">
        {left && <div className="shrink-0">{left}</div>}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[17px] font-extrabold leading-tight">{title}</h1>
          {subtitle && <p className="truncate text-xs font-bold text-muted">{subtitle}</p>}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </header>
  );
}
