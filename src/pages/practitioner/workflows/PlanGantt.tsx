import * as React from "react";
import { Check } from "lucide-react";
import type { AreaId } from "@/data/types";
import { AREAS } from "@/lib/areas";
import { REVIEW_WEEKS, ROUNDS } from "@/lib/dates";
import { useDemo } from "@/store/store";
import { familyById, familyCalendar, orderedAreas } from "@/store/selectors";
import { Segmented } from "@/components/ui/misc";
import { Tip } from "@/components/ui/primitives";
import { AreaIcon } from "@/components/domain";
import { cn } from "@/lib/utils";

const W = 52;
const pos = (start: number, end: number) => ({ left: `${((start - 1) / W) * 100}%`, width: `${(Math.max(1, end - start + 1) / W) * 100}%` });

export function PlanGantt({ familyId }: { familyId: string }) {
  const s = useDemo();
  const fam = familyById(s, familyId)!;
  const cal = familyCalendar(fam);
  const [filter, setFilter] = React.useState<"all" | AreaId>("all");
  const areas = orderedAreas(fam).filter((a) => filter === "all" || a === filter);
  const goals = s.goals.filter((g) => g.familyId === familyId && g.status !== "paused");

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-5 py-4">
        <div>
          <div className="text-[15px] font-semibold">52-week goal plan</div>
          <div className="text-[12px] text-ink-faint">Week {cal.week} · Round {cal.round} · next review week {cal.nextReviewWeek}</div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-soft">
          <Legend kind="achieved" /> <Legend kind="active" /> <Legend kind="upcoming" /> <Legend kind="suggested" />
        </div>
      </div>
      <div className="scrollbar-thin overflow-x-auto px-5 py-3">
        <div className="mb-3 flex flex-wrap gap-1.5">
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[{ value: "all", label: "All areas" }, ...orderedAreas(fam).map((a) => ({ value: a, label: AREAS[a].short }))]}
          />
        </div>
        <div className="min-w-[860px]">
          {/* header */}
          <div className="grid grid-cols-[200px_1fr] items-end">
            <div />
            <div className="relative h-10">
              {ROUNDS.map((r) => (
                <div key={r.n} className="absolute top-0 flex h-5 items-center justify-center rounded-md text-[10.5px] font-semibold text-ink-soft" style={{ ...pos(r.from, r.to), background: r.n % 2 ? "#F4EEE6" : "#EFE8DE" }}>
                  {r.name}
                </div>
              ))}
              {[1, 6, 12, 18, 24, 30, 36, 42, 48, 52].map((w) => (
                <div key={w} className="absolute bottom-0 -translate-x-1/2 text-[10px] text-ink-faint" style={{ left: `${((w - 0.5) / W) * 100}%` }}>{w}</div>
              ))}
            </div>
          </div>
          {/* rows */}
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-[200px] right-0">
              {REVIEW_WEEKS.map((w) => (
                <div key={w} className="absolute inset-y-0 border-l border-dashed border-black/10" style={{ left: `${(w / W) * 100}%` }} />
              ))}
              <div className="absolute inset-y-0 w-0.5 rounded bg-brand-pink" style={{ left: `${((cal.week - 0.5) / W) * 100}%` }}>
                <span className="absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full bg-brand-pink px-1.5 py-0.5 text-[9px] font-semibold text-white">Now</span>
              </div>
            </div>
            {areas.map((a) => {
              const list = goals.filter((g) => g.area === a).sort((x, y) => x.startWeek - y.startWeek);
              return (
                <div key={a} className="grid grid-cols-[200px_1fr] border-t border-black/[0.04] py-1.5">
                  <div className="flex items-start gap-2 pr-3 pt-1">
                    <AreaIcon area={a} size={24} />
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-semibold">{AREAS[a].name}</div>
                      <div className="text-[10.5px] text-ink-faint">{list.filter((g) => g.status === "achieved").length} achieved · {list.filter((g) => g.status === "active").length} active</div>
                    </div>
                  </div>
                  <div className="relative" style={{ height: Math.max(1, lanes(list)) * 20 + 4 }}>
                    {layout(list).map(({ g, lane }) => {
                      const col = AREAS[a].color;
                      const style: React.CSSProperties = { ...pos(g.startWeek, g.endWeek), top: lane * 20 + 2 };
                      const cls = "absolute flex h-4 items-center gap-1 overflow-hidden rounded-full px-1.5 text-[9.5px] font-medium";
                      return (
                        <Tip key={g.id} content={`${g.title} · weeks ${g.startWeek}–${g.endWeek} · ${g.status}`}>
                          <div
                            className={cls}
                            style={{
                              ...style,
                              background: g.status === "active" ? col : g.status === "achieved" ? `${col}40` : g.status === "suggested" ? `repeating-linear-gradient(45deg, ${col}33 0 4px, ${col}14 4px 8px)` : "transparent",
                              border: g.status === "upcoming" ? `1.5px dashed ${col}99` : undefined,
                              color: g.status === "active" ? "#fff" : AREAS[a].ink,
                            }}
                          >
                            {g.status === "achieved" && <Check className="h-2.5 w-2.5 shrink-0" />}
                            <span className="truncate">{g.title}</span>
                          </div>
                        </Tip>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function layout<T extends { startWeek: number; endWeek: number }>(list: T[]) {
  const ends: number[] = [];
  return list.map((g) => {
    let lane = ends.findIndex((e) => e < g.startWeek);
    if (lane === -1) {
      lane = ends.length;
      ends.push(g.endWeek);
    } else ends[lane] = g.endWeek;
    return { g, lane };
  });
}
const lanes = <T extends { startWeek: number; endWeek: number }>(list: T[]) => Math.max(1, ...layout(list).map((x) => x.lane + 1));

function Legend({ kind }: { kind: "achieved" | "active" | "upcoming" | "suggested" }) {
  const c = "#B935E6";
  const st: React.CSSProperties =
    kind === "active" ? { background: c } : kind === "achieved" ? { background: `${c}40` } : kind === "upcoming" ? { border: `1.5px dashed ${c}99` } : { background: `repeating-linear-gradient(45deg, ${c}33 0 3px, ${c}14 3px 6px)` };
  return (
    <span className="inline-flex items-center gap-1.5 capitalize">
      <span className={cn("inline-block h-2.5 w-5 rounded-full")} style={st} /> {kind}
    </span>
  );
}
