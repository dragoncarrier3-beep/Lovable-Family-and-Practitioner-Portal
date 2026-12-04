import * as React from "react";
import { Link } from "react-router-dom";
import confetti from "canvas-confetti";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronRight, Clock, Leaf, ShieldCheck, Sparkles, Sprout } from "lucide-react";
import type { AreaId, Rating, Task } from "@/data/types";
import { AREAS, RATING_LABELS } from "@/lib/areas";
import { cn } from "@/lib/utils";
import { daysFrom, fmtDate, relDay } from "@/lib/dates";
import { ProgressBar } from "./ui/misc";
import type { AreaCard } from "@/store/selectors";
import { isOverdue } from "@/store/selectors";

export function Logo({ compact, className, sub }: { compact?: boolean; className?: string; sub?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden>
        <rect width="40" height="40" rx="12" fill="#fff" />
        <circle cx="14" cy="15" r="6" fill="#E62291" />
        <circle cx="26" cy="15" r="6" fill="#B935E6" opacity=".85" />
        <circle cx="14" cy="26" r="6" fill="#28DFB1" opacity=".9" />
        <circle cx="26" cy="26" r="6" fill="#3B54F4" opacity=".85" />
        <circle cx="20" cy="20.5" r="3.4" fill="#FFC219" />
      </svg>
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[19px] tracking-wide text-ink">PLECS</div>
          <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-ink-faint">{sub ?? "Learning"}</div>
        </div>
      )}
    </div>
  );
}

export function AreaIcon({ area, size = 36, className }: { area: AreaId; size?: number; className?: string }) {
  const a = AREAS[area];
  const Icon = a.icon;
  return (
    <span className={cn("inline-grid shrink-0 place-items-center rounded-xl", className)} style={{ width: size, height: size, background: a.soft, color: a.ink }}>
      <Icon style={{ width: size * 0.48, height: size * 0.48 }} strokeWidth={2.1} />
    </span>
  );
}

export function AreaChip({ area, className, short }: { area: AreaId; className?: string; short?: boolean }) {
  const a = AREAS[area];
  const Icon = a.icon;
  return (
    <span className={cn("chip", className)} style={{ background: a.soft, color: a.ink }}>
      <Icon className="h-3 w-3" strokeWidth={2.4} />
      {short ? a.short : a.name}
    </span>
  );
}

export function AttentionMarker({ reason, className }: { reason?: string; className?: string }) {
  return (
    <span title={reason} className={cn("chip bg-[#FFF3D6] text-[#8A6200]", className)}>
      <Leaf className="h-3 w-3" />
      Needs a little attention
    </span>
  );
}

export function SampleTag({ children = "Sample content", className }: { children?: React.ReactNode; className?: string }) {
  return <span className={cn("chip border border-dashed border-black/15 bg-white text-[10px] uppercase tracking-wider text-ink-faint", className)}>{children}</span>;
}

export function PrivacyNote({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-1.5 text-xs text-ink-faint", className)}>
      <ShieldCheck className="h-3.5 w-3.5 text-[#0B8A6B]" />
      Please keep health details for your practitioner.
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, eyebrow, className }: { title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; eyebrow?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && <div className="label-eyebrow mb-1.5">{eyebrow}</div>}
        <h1 className="font-display text-[26px] leading-tight text-ink sm:text-[30px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-[15px] text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Progress bar card for one goal area (parent home + practitioner profile). */
export function AreaProgressCard({ card, to, compact, index = 0 }: { card: AreaCard; to?: string; compact?: boolean; index?: number }) {
  const a = AREAS[card.area];
  const body = (
    <>
      <div className="flex items-center gap-3">
        <AreaIcon area={card.area} size={compact ? 32 : 38} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="text-[14px] font-semibold leading-snug text-ink">{a.name}</div>
            <div className="text-[13px] font-semibold tabular-nums" style={{ color: a.ink }}>{card.pct}%</div>
          </div>
          <div className="mt-0.5 text-[12px] text-ink-faint">
            Level {card.level} · {card.achieved} of {card.target} goals achieved
          </div>
        </div>
      </div>
      <ProgressBar value={card.pct} color={a.color} height={compact ? 7 : 9} className="mt-3" delay={index * 0.05} />
      {(card.attention || card.pct >= 90) && (
        <div className="mt-2.5 flex items-center justify-between">
          {card.attention ? <AttentionMarker reason={card.attentionReason} /> : <span className="chip bg-[#E3FAF3] text-[#0B8A6B]"><Sparkles className="h-3 w-3" />Ready for the next step</span>}
          {to && <ChevronRight className="h-4 w-4 text-ink-faint" />}
        </div>
      )}
    </>
  );
  const cls = cn("card block p-4 text-left", to && "card-hover");
  return to ? (
    <Link to={to} className={cls} aria-label={`${a.name}: level ${card.level}, ${card.pct}% toward next level`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export const RATING_STYLE: Record<number, { bg: string; fg: string; ring: string }> = {
  1: { bg: "#F4EEE6", fg: "#55534E", ring: "#E4DACB" },
  2: { bg: "#FFF6DB", fg: "#8A6200", ring: "#FFE49A" },
  3: { bg: "#E3FAF3", fg: "#0B8A6B", ring: "#AEEFDD" },
  4: { bg: "#F5E8FC", fg: "#8A1DB3", ring: "#E3C0F5" },
};

export function RatingPill({ rating, className }: { rating: number | null | undefined; className?: string }) {
  if (!rating) return <span className={cn("chip bg-black/[0.04] text-ink-faint", className)}>Not rated</span>;
  const s = RATING_STYLE[rating];
  return (
    <span className={cn("chip", className)} style={{ background: s.bg, color: s.fg }}>
      {rating} · {RATING_LABELS[rating]}
    </span>
  );
}

export function RatingPicker({ value, onChange, size = "md" }: { value: Rating | null | undefined; onChange: (r: Rating) => void; size?: "md" | "lg" }) {
  return (
    <div className={cn("grid gap-2", size === "lg" ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-4")} role="radiogroup">
      {([1, 2, 3, 4] as Rating[]).map((r) => {
        const s = RATING_STYLE[r];
        const on = value === r;
        return (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(r)}
            className={cn(
              "flex items-center gap-3 rounded-2xl border-2 bg-white text-left transition-all active:scale-[0.98]",
              size === "lg" ? "px-4 py-4" : "px-3 py-2.5",
              on ? "shadow-soft" : "border-black/[0.06] hover:border-black/15",
            )}
            style={on ? { borderColor: s.fg, background: s.bg } : undefined}
          >
            <span
              className={cn("grid shrink-0 place-items-center rounded-full font-semibold", size === "lg" ? "h-9 w-9 text-base" : "h-7 w-7 text-sm")}
              style={{ background: on ? s.fg : s.bg, color: on ? "#fff" : s.fg }}
            >
              {r}
            </span>
            <span className={cn("font-medium text-ink", size === "lg" ? "text-[16px]" : "text-[13px]")}>{RATING_LABELS[r]}</span>
            {on && size === "lg" && <Check className="ml-auto h-5 w-5" style={{ color: s.fg }} />}
          </button>
        );
      })}
    </div>
  );
}

export function TaskCheck({ done, color = "#B935E6", onClick, disabled, label }: { done: boolean; color?: string; onClick?: () => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={done}
      aria-label={done ? `Mark "${label}" as not done` : `Mark "${label}" as done`}
      className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-all active:scale-90", done ? "border-transparent" : "border-black/15 bg-white hover:border-black/30")}
      style={done ? { background: color } : undefined}
    >
      <AnimatePresence>
        {done && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}>
            <Check className="h-4 w-4 text-white" strokeWidth={3} />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

export function TaskMeta({ task }: { task: Task }) {
  const overdue = isOverdue(task);
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-faint">
      {task.area && <AreaChip area={task.area} short />}
      <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{task.minutes} min</span>
      <span className={cn(overdue && "font-medium text-[#8A6200]")}>
        {overdue ? `Was due ${relDay(task.dueDate)} — let's keep practising` : task.status === "done" ? "Done" : `By ${fmtDate(task.dueDate)}`}
      </span>
    </div>
  );
}

export function GentleDue({ date }: { date: string }) {
  const d = daysFrom(date);
  if (d < 0) return <span className="chip bg-[#FFF3D6] text-[#8A6200]">Date passed · {relDay(date)}</span>;
  if (d <= 7) return <span className="chip bg-[#FDEAF4] text-[#B0136C]">Due {relDay(date)}</span>;
  return <span className="chip bg-black/[0.04] text-ink-soft">By {fmtDate(date)}</span>;
}

export function celebrate(kind: "small" | "big" = "small") {
  const colors = ["#E62291", "#B935E6", "#3B54F4", "#28DFB1", "#FFC219"];
  if (kind === "small") {
    confetti({ particleCount: 40, spread: 60, startVelocity: 28, scalar: 0.8, ticks: 120, origin: { y: 0.75 }, colors, disableForReducedMotion: true });
    return;
  }
  const end = Date.now() + 700;
  (function frame() {
    confetti({ particleCount: 5, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors, disableForReducedMotion: true });
    confetti({ particleCount: 5, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors, disableForReducedMotion: true });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

export function SproutBadge({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn("chip bg-[#E3FAF3] text-[#0B8A6B]", className)}>
      <Sprout className="h-3 w-3" />
      {text}
    </span>
  );
}

export const SOURCE_LABEL: Record<string, string> = {
  questionnaire: "Questionnaire",
  screener: "Screener",
  call: "Chosen together on a call",
  manual: "Added by practitioner",
  assessment: "Assessment",
  consult: "From a consult",
};
