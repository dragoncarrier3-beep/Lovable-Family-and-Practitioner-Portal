import * as React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronRight, LayoutGrid, Rows3, Search, SlidersHorizontal, Users, X } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import {
  engagementScore, familyAreaCards, familyCalendar, familyFlags, overallProgress, programOf, readyToGraduate, visibleFamilies,
} from "@/store/selectors";
import { Card, EmptyState, Segmented } from "@/components/ui/misc";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/domain";
import { DemoNote } from "@/components/DemoBar";
import { fmtDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { AreaDots, EngagementBar, FlagChips, useFamilyBase } from "./shared";

export function Caseload() {
  const s = useDemo();
  const user = useCurrentUser();
  const nav = useNavigate();
  const base = useFamilyBase();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = React.useState("");
  const [view, setView] = React.useState<"table" | "cards">("table");
  const program = params.get("program") ?? "all";
  const round = params.get("round") ?? "all";
  const review = params.get("review") ?? "all";
  const engagement = params.get("engagement") ?? "all";
  const support = params.get("support") === "1";
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v === "all" || v === "0") p.delete(k);
    else p.set(k, v);
    setParams(p, { replace: true });
  };

  const rows = visibleFamilies(s, user).map((f) => {
    const cal = familyCalendar(f);
    const cards = familyAreaCards(s, f);
    const flags = familyFlags(s, f);
    return {
      f, cal, cards, flags, prog: programOf(s, f), overall: overallProgress(cards), eng: engagementScore(s, f),
      ready: readyToGraduate(s, [f.id]).length,
    };
  });

  const filtered = rows.filter((r) => {
    const text = `${r.f.childFirstName} ${r.f.parentFirstName}`.toLowerCase();
    if (q && !text.includes(q.toLowerCase())) return false;
    if (program !== "all" && r.f.programId !== program) return false;
    if (round !== "all" && String(r.cal.round) !== round) return false;
    if (review === "due" && r.cal.weeksToReview > 2) return false;
    if (review === "graduate" && !r.ready) return false;
    if (engagement === "high" && r.eng < 75) return false;
    if (engagement === "steady" && (r.eng < 50 || r.eng >= 75)) return false;
    if (engagement === "nudge" && r.eng >= 50) return false;
    if (support && !r.flags.some((x) => x.tone === "attention" || x.tone === "urgent")) return false;
    return true;
  });
  const activeFilters = [program, round, review, engagement].filter((x) => x !== "all").length + (support ? 1 : 0);

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        title="My caseload"
        subtitle={`${rows.length} families assigned to you. Only families you work with are shown.`}
        actions={<Segmented value={view} onChange={setView} options={[{ value: "table", label: <span className="flex items-center gap-1.5"><Rows3 className="h-3.5 w-3.5" />Table</span> }, { value: "cards", label: <span className="flex items-center gap-1.5"><LayoutGrid className="h-3.5 w-3.5" />Cards</span> }]} />}
      />

      <Card className="mb-4 p-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="relative lg:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search child or parent" className="h-10 pl-9" />
          </div>
          <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
            <Select value={program} onChange={(e) => set("program", e.target.value)} aria-label="Program" className="[&_select]:h-10 [&_select]:text-[13px]">
              <option value="all">All programs</option>
              {s.programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
            <Select value={round} onChange={(e) => set("round", e.target.value)} aria-label="Round" className="[&_select]:h-10 [&_select]:text-[13px]">
              <option value="all">All Rounds</option>
              {[1, 2, 3, 4].map((r) => <option key={r} value={r}>Round {r}</option>)}
            </Select>
            <Select value={review} onChange={(e) => set("review", e.target.value)} aria-label="Review status" className="[&_select]:h-10 [&_select]:text-[13px]">
              <option value="all">All reviews</option>
              <option value="due">Review due ≤ 2 weeks</option>
              <option value="graduate">Goal ready to graduate</option>
            </Select>
            <Select value={engagement} onChange={(e) => set("engagement", e.target.value)} aria-label="Engagement" className="[&_select]:h-10 [&_select]:text-[13px]">
              <option value="all">All engagement</option>
              <option value="high">Engaged (75%+)</option>
              <option value="steady">Steady (50–74%)</option>
              <option value="nudge">Needs a nudge (&lt;50%)</option>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant={support ? "soft" : "outline"} size="sm" className="h-10" onClick={() => set("support", support ? "0" : "1")}>
              <SlidersHorizontal /> Support required
            </Button>
            {activeFilters > 0 && (
              <Button variant="ghost" size="sm" className="h-10" onClick={() => setParams({}, { replace: true })}><X /> Clear</Button>
            )}
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState icon={<Users />} title="No families match these filters" action={<Button variant="outline" onClick={() => { setQ(""); setParams({}, { replace: true }); }}>Clear filters</Button>} />
      ) : (
        <>
          {/* Table — desktop only; cards automatically on small screens */}
          <Card className={cn("hidden overflow-hidden", view === "table" && "lg:block")}>
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-black/5 bg-brand-cream/60 text-[11px] uppercase tracking-wider text-ink-faint">
                <tr>
                  <th className="px-4 py-3 font-semibold">Child</th>
                  <th className="px-3 py-3 font-semibold">Program</th>
                  <th className="px-3 py-3 font-semibold">Round · Week</th>
                  <th className="px-3 py-3 font-semibold">Development progress</th>
                  <th className="px-3 py-3 font-semibold">Weekly engagement</th>
                  <th className="px-3 py-3 font-semibold">Next review</th>
                  <th className="px-3 py-3 font-semibold">Priority flags</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <motion.tr
                    key={r.f.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.02 }}
                    onClick={() => nav(`${base}${r.f.id}`)}
                    className="cursor-pointer border-b border-black/[0.04] transition last:border-0 hover:bg-brand-cream/50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-ink">{r.f.childFirstName}</div>
                      <div className="text-[11.5px] text-ink-faint">{r.f.childAge} yrs · {r.f.schoolYear} · {r.f.parentFirstName}</div>
                    </td>
                    <td className="px-3 py-3"><span className={cn("chip", r.f.programId === "intensive" ? "bg-brand-purple/10 text-[#8A1DB3]" : "bg-[#E3FAF3] text-[#0B8A6B]")}>{r.prog.name}</span></td>
                    <td className="px-3 py-3 tabular-nums text-ink-soft">R{r.cal.round} · wk {r.cal.week}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <AreaDots cards={r.cards} />
                        <span className="text-[12px] font-semibold tabular-nums">{r.overall}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-3"><EngagementBar score={r.eng} /></td>
                    <td className="px-3 py-3 text-ink-soft">
                      <div>{fmtDate(r.cal.nextReviewDate)}</div>
                      <div className="text-[11px] text-ink-faint">{r.cal.weeksToReview === 0 ? "this week" : `in ${r.cal.weeksToReview} wk`}</div>
                    </td>
                    <td className="max-w-[260px] px-3 py-3"><FlagChips flags={r.flags} max={3} /></td>
                    <td className="pr-3"><ChevronRight className="h-4 w-4 text-ink-faint" /></td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className={cn("grid gap-3 sm:grid-cols-2 xl:grid-cols-3", view === "table" && "lg:hidden")}>
            {filtered.map((r, i) => (
              <motion.div key={r.f.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Link to={`${base}${r.f.id}`} className="card card-hover block p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display text-xl leading-none">{r.f.childFirstName}</div>
                      <div className="mt-1 text-[12px] text-ink-faint">{r.f.childAge} yrs · {r.f.schoolYear} · {r.f.parentFirstName}</div>
                    </div>
                    <span className={cn("chip", r.f.programId === "intensive" ? "bg-brand-purple/10 text-[#8A1DB3]" : "bg-[#E3FAF3] text-[#0B8A6B]")}>{r.prog.name}</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[12px] text-ink-soft">
                    <span>Round {r.cal.round} · week {r.cal.week}</span>
                    <span>Review {fmtDate(r.cal.nextReviewDate)}</span>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <AreaDots cards={r.cards} height={26} />
                    <div className="flex-1">
                      <div className="text-[11px] text-ink-faint">Progress {r.overall}%</div>
                      <EngagementBar score={r.eng} className="mt-1" />
                    </div>
                  </div>
                  <div className="mt-3 border-t border-black/5 pt-3"><FlagChips flags={r.flags} max={3} /></div>
                </Link>
              </motion.div>
            ))}
          </div>
        </>
      )}
      <DemoNote className="mt-5">Filtering here is a demonstration. In production, the database only returns families assigned to the signed-in practitioner (row-level security), so other families never reach the browser.</DemoNote>
    </div>
  );
}
