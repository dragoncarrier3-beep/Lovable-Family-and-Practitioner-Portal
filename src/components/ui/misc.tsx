import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export function Badge({ className, color, soft, children, ...p }: React.HTMLAttributes<HTMLSpanElement> & { color?: string; soft?: string }) {
  return (
    <span
      className={cn("chip whitespace-nowrap", !color && "bg-black/[0.05] text-ink-soft", className)}
      style={color ? { color, background: soft ?? `${color}1A` } : undefined}
      {...p}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-xl bg-black/[0.05]", className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    </div>
  );
}

export function ProgressBar({
  value, color = "#B935E6", track, height = 8, className, delay = 0,
}: { value: number; color?: string; track?: string; height?: number; className?: string; delay?: number }) {
  return (
    <div className={cn("w-full overflow-hidden rounded-full", className)} style={{ height, background: track ?? `${color}1F` }}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay }}
      />
    </div>
  );
}

export function Ring({ value, size = 56, stroke = 6, color = "#B935E6", children }: { value: number; size?: number; stroke?: number; color?: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={`${color}22`} strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (Math.max(0, Math.min(100, value)) / 100) * c }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-xs font-semibold text-ink">{children}</div>
    </div>
  );
}

export function Avatar({ name, color = "#B935E6", size = 32, className }: { name: string; color?: string; size?: number; className?: string }) {
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center rounded-full font-semibold", className)}
      style={{ width: size, height: size, background: `${color}1F`, color, fontSize: size * 0.4 }}
      aria-hidden
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function EmptyState({ icon, title, body, action, className }: { icon: React.ReactNode; title: string; body?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center rounded-2xl border border-dashed border-black/10 bg-white/60 px-6 py-10 text-center", className)}>
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-brand-sand text-ink-soft [&_svg]:h-5 [&_svg]:w-5">{icon}</div>
      <div className="font-medium text-ink">{title}</div>
      {body && <div className="mt-1 max-w-sm text-sm text-ink-soft">{body}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("card", className)} {...p} />;
}

export function CardHeader({ title, subtitle, action, icon, className }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; icon?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 px-5 pt-5", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon}
        <div className="min-w-0">
          <h3 className="font-sans text-[15px] font-semibold text-ink">{title}</h3>
          {subtitle && <div className="mt-0.5 text-[13px] text-ink-faint">{subtitle}</div>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode }[]; className?: string }) {
  return (
    <div className={cn("inline-flex rounded-xl bg-black/[0.04] p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn("rounded-lg px-3 py-1.5 text-[13px] font-medium transition", value === o.value ? "bg-white text-ink shadow-soft" : "text-ink-soft hover:text-ink")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, sub, icon, color = "#B935E6", onClick, className }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: React.ReactNode; color?: string; onClick?: () => void; className?: string }) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp onClick={onClick} className={cn("card flex flex-col gap-3 p-4 text-left", onClick && "card-hover", className)}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-ink-soft">{label}</span>
        {icon && (
          <span className="grid h-8 w-8 place-items-center rounded-xl [&_svg]:h-4 [&_svg]:w-4" style={{ background: `${color}17`, color }}>
            {icon}
          </span>
        )}
      </div>
      <div className="font-display text-[28px] leading-none text-ink">{value}</div>
      {sub && <div className="text-xs text-ink-faint">{sub}</div>}
    </Comp>
  );
}
