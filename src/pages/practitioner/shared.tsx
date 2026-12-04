import * as React from "react";
import { useLocation } from "react-router-dom";
import { GraduationCap, Leaf, MessageSquareHeart, ShieldAlert, Sparkles, CalendarClock, ClipboardList, HandHeart, Hourglass } from "lucide-react";
import type { Flag, AreaCard } from "@/store/selectors";
import { AREAS } from "@/lib/areas";
import { cn } from "@/lib/utils";
import { Tip } from "@/components/ui/primitives";

export function useFamilyBase() {
  const { pathname } = useLocation();
  return pathname.startsWith("/admin") ? "/admin/family/" : "/practitioner/family/";
}

export const TONE: Record<Flag["tone"], { bg: string; fg: string; dot: string; border: string }> = {
  urgent: { bg: "#FDEAF4", fg: "#B0136C", dot: "#E62291", border: "#F7BEDC" },
  attention: { bg: "#FFF3D6", fg: "#8A6200", dot: "#FFC219", border: "#FFE49A" },
  celebrate: { bg: "#E3FAF3", fg: "#0B8A6B", dot: "#28DFB1", border: "#AEEFDD" },
  gentle: { bg: "#F1EEF9", fg: "#5B48D6", dot: "#8B7CF6", border: "#D2CBFB" },
};

const FLAG_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  urgent: ShieldAlert, overdue: Hourglass, consult: ClipboardList, missed: CalendarClock, graduate: GraduationCap,
  accountability: Leaf, questionnaire: ClipboardList, feedback: MessageSquareHeart, support: HandHeart, approaching: CalendarClock,
};

export function FlagChip({ flag, compact }: { flag: Pick<Flag, "kind" | "label" | "tone">; compact?: boolean }) {
  const t = TONE[flag.tone];
  const Icon = FLAG_ICON[flag.kind] ?? Sparkles;
  const chip = (
    <span className="chip" style={{ background: t.bg, color: t.fg }}>
      <Icon className="h-3 w-3" />
      {!compact && flag.label}
    </span>
  );
  return compact ? <Tip content={flag.label}>{chip}</Tip> : chip;
}

export function FlagChips({ flags, max = 3, compact }: { flags: Flag[]; max?: number; compact?: boolean }) {
  if (!flags.length) return <span className="text-[12px] text-ink-faint">All on track</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {flags.slice(0, max).map((f) => <FlagChip key={f.kind} flag={f} compact={compact} />)}
      {flags.length > max && <span className="chip bg-black/[0.04] text-ink-faint">+{flags.length - max}</span>}
    </div>
  );
}

export function engagementBand(score: number) {
  if (score >= 75) return { label: "Engaged", color: "#0B8A6B", soft: "#E3FAF3" };
  if (score >= 50) return { label: "Steady", color: "#5B48D6", soft: "#EFECFE" };
  return { label: "Needs a nudge", color: "#9A6E00", soft: "#FFF6DB" };
}

export function EngagementBar({ score, className }: { score: number; className?: string }) {
  const b = engagementBand(score);
  return (
    <div className={cn("flex min-w-[96px] items-center gap-2", className)}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: b.soft }}>
        <div className="h-full rounded-full" style={{ width: `${score}%`, background: b.color }} />
      </div>
      <span className="w-8 text-right text-[12px] font-semibold tabular-nums" style={{ color: b.color }}>{score}%</span>
    </div>
  );
}

/** Tiny per-area progress columns. */
export function AreaDots({ cards, height = 22 }: { cards: AreaCard[]; height?: number }) {
  return (
    <div className="flex items-end gap-[3px]" style={{ height }}>
      {cards.map((c) => (
        <Tip key={c.area} content={`${AREAS[c.area].name} · Level ${c.level} · ${c.pct}%${c.attention ? " · needs a little attention" : ""}`}>
          <span className="relative w-[7px] overflow-hidden rounded-full" style={{ height, background: AREAS[c.area].soft }}>
            <span className="absolute inset-x-0 bottom-0 rounded-full" style={{ height: `${Math.max(8, c.pct)}%`, background: AREAS[c.area].color }} />
          </span>
        </Tip>
      ))}
    </div>
  );
}

export function SectionTitle({ children, action, className }: { children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-2", className)}>
      <h2 className="font-sans text-[15px] font-semibold text-ink">{children}</h2>
      {action}
    </div>
  );
}

export const chartTooltip = {
  contentStyle: { borderRadius: 12, border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 12px 32px -8px rgba(29,29,27,.15)", fontFamily: "Poppins", fontSize: 12 },
  cursor: { fill: "rgba(185,53,230,0.05)" },
};

export function toDateInput(isoStr: string) {
  const d = new Date(isoStr);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function fromDateInput(v: string, hour = 18) {
  const [y, m, d] = v.split("-").map(Number);
  const x = new Date(y, m - 1, d, hour, 0, 0);
  return x.toISOString();
}
