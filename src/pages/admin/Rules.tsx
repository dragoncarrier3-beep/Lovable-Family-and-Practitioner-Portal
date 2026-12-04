import { toast } from "sonner";
import { CheckCircle2, CircleDashed, FlaskConical, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import type { AllocationConfig } from "@/data/types";
import { useCurrentUser, useDemo } from "@/store/store";
import { updateConfig } from "@/store/actions";
import { DEFAULT_CONFIG } from "@/data/seed";
import { AREAS } from "@/lib/areas";
import { cn } from "@/lib/utils";
import { PageHeader, RatingPill } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, Card, CardHeader, Segmented } from "@/components/ui/misc";
import { Callout } from "./adminKit";
import { expectedFor, FIXTURE_FAMILIES, runFixtureCase } from "./allocationFixtures";

type NumKey = Exclude<keyof AllocationConfig, "gatewayMode">;

const FIELDS: { key: NumKey; label: string; help: string; min: number; max: number; step?: number; unit?: string; tbc?: boolean }[] = [
  { key: "maxActivePerArea", label: "Active goals per area", help: "Automatic allocation never goes over this. Adding by hand shows a warning, not a block.", min: 1, max: 5 },
  { key: "maxActiveTotal", label: "Active goals in total", help: "Previously 5–6 across five areas; to confirm now there are nine.", min: 4, max: 27, tbc: true },
  { key: "graduationReviews", label: "Reviews in a row at 3–4 to graduate", help: "A goal graduates when it holds at 3–4 for this many consecutive six-weekly reviews.", min: 1, max: 4 },
  { key: "graduationMinPoints", label: "Minimum goal points to graduate", help: "Points earned on the goal (tasks + rating improvements) before it can graduate.", min: 0, max: 100, unit: "pts", tbc: true },
  { key: "pointsPerLevel", label: "Points per area level", help: "Each area's progress bar fills towards this, then moves up a level.", min: 20, max: 500, step: 10, unit: "pts", tbc: true },
  { key: "pointsPerTask", label: "Points per completed task", help: "Awarded once per task — ticking again never double-counts.", min: 0, max: 50, unit: "pts", tbc: true },
  { key: "pointsPerRatingStep", label: "Points per rating improvement step", help: "e.g. 2 → 3 earns one step. A lower rating never removes points.", min: 0, max: 50, unit: "pts", tbc: true },
  { key: "levelUnlockShare", label: "Next-level questionnaire opens at", help: "Share of an area's level goals achieved (with its gateway goals held). A safety net opens it early if no goal is waiting.", min: 0.5, max: 1, step: 0.05, unit: "%", tbc: true },
  { key: "goalsPerLevelTarget", label: "Goals per area (progress target)", help: "Shown under each bar, e.g. “6 of 10 goals achieved”.", min: 4, max: 20, tbc: true },
];

export function AllocationRules() {
  const s = useDemo();
  const actor = useCurrentUser();
  const cfg = s.config;
  const isDefault = JSON.stringify(cfg) === JSON.stringify(DEFAULT_CONFIG);

  const setNum = (k: NumKey, raw: number) => {
    const f = FIELDS.find((x) => x.key === k)!;
    const v = Math.max(f.min, Math.min(f.max, raw));
    if (!Number.isFinite(v) || v === cfg[k]) return;
    updateConfig(actor, { [k]: v });
  };

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Program"
        title="Allocation rules"
        subtitle="The rules that choose, graduate and level up goals. Every change applies straight away and is recorded in the audit log."
        actions={<Button variant="outline" disabled={isDefault} onClick={() => { updateConfig(actor, DEFAULT_CONFIG); toast.success("Rules reset to demo defaults"); }}><RotateCcw /> Reset to demo defaults</Button>}
      />
      <Callout icon={<Sparkles />} tone="yellow">
        Values marked <b>to confirm</b> are demo proposals. Before sign-off, every rule is checked against the PLECS Excel workbook and confirmed with Natalie.
      </Callout>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Rules" subtitle="How goals are chosen and how progress builds" icon={<span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-purple/10 text-[#8A1DB3]"><SlidersHorizontal className="h-4 w-4" /></span>} />
          <div className="divide-y divide-black/[0.04] px-5 pb-2 pt-3">
            <div className="py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-[14px] font-medium">Gateway ordering</div>
                <Segmented
                  value={cfg.gatewayMode}
                  onChange={(v) => updateConfig(actor, { gatewayMode: v })}
                  options={[{ value: "first", label: "Gateways first" }, { value: "sequence-zero", label: "Gateway = sequence 0" }]}
                />
              </div>
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">
                {cfg.gatewayMode === "first"
                  ? "Gateway goals come before everything else, then the lowest rating, then sequence order."
                  : "Lowest rating wins first; gateway goals only win ties (treated as sequence 0)."}{" "}
                Goals rated 3–4 are never selected. <Badge className="ml-1" color="#9A6E00" soft="#FFF6DB">to confirm</Badge>
              </p>
            </div>
            {FIELDS.map((f) => {
              const pctField = f.unit === "%";
              const value = pctField ? Math.round(cfg[f.key] * 100) : cfg[f.key];
              return (
                <div key={f.key} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 sm:pr-6">
                    <div className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
                      {f.label}
                      {f.tbc && <Badge color="#9A6E00" soft="#FFF6DB">to confirm</Badge>}
                      {cfg[f.key] !== DEFAULT_CONFIG[f.key] && <Badge color="#2238C8">changed</Badge>}
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-ink-soft">{f.help}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Input
                      type="number"
                      className="h-10 w-24 text-right tabular-nums"
                      min={pctField ? f.min * 100 : f.min}
                      max={pctField ? f.max * 100 : f.max}
                      step={pctField ? (f.step ?? 0.05) * 100 : f.step ?? 1}
                      value={value}
                      onChange={(e) => setNum(f.key, pctField ? Number(e.target.value) / 100 : Number(e.target.value))}
                      aria-label={f.label}
                    />
                    <span className="w-6 text-[12px] text-ink-faint">{f.unit ?? ""}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card className="p-5">
            <div className="label-eyebrow mb-2">The cycle every area follows</div>
            <ol className="space-y-2.5 text-[13px] text-ink-soft">
              {[
                ["Start", "A parent questionnaire, a practitioner assessment, or both."],
                ["Allocate", "Results suggest goals with these rules; the practitioner confirms."],
                ["Work on them", "Activities, check-ins, ticked tasks and six-weekly reviews."],
                ["Re-check", "Questionnaires at reviews; assessments on each area's schedule."],
                ["Re-allocate", "Achieved goals graduate, the next ones come in."],
              ].map(([t, b], i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-purple/10 text-[11px] font-semibold text-[#8A1DB3]">{i + 1}</span>
                  <span><b className="font-semibold text-ink">{t}.</b> {b}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Card className="p-5 text-[13px] text-ink-soft">
            <div className="label-eyebrow mb-2">Practitioner override</div>
            Any allocated goal can be replaced with another from the bank. The reason is required and recorded with who, when and how (questionnaire, call or manual).
          </Card>
        </div>
      </div>

      <TestBench cfg={cfg} isDefault={isDefault} />
    </div>
  );
}

function TestBench({ cfg, isDefault }: { cfg: AllocationConfig; isDefault: boolean }) {
  const s = useDemo();
  const results = FIXTURE_FAMILIES.map((fam) => ({
    fam,
    cases: fam.cases.map((c) => {
      const res = runFixtureCase(c, s.goalBank, cfg);
      const actual = res.chosen.map((x) => x.template.id);
      const expected = expectedFor(c, cfg);
      return { c, res, actual, expected, pass: expected ? JSON.stringify(actual) === JSON.stringify(expected) : null };
    }),
  }));
  const all = results.flatMap((r) => r.cases);
  const passed = all.filter((x) => x.pass).length;
  const comparable = all.filter((x) => x.pass !== null).length;

  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="label-eyebrow mb-1">Allocation test bench</div>
          <h2 className="font-display text-[24px]">Three fictional families, run live</h2>
          <p className="mt-1 max-w-2xl text-[13.5px] text-ink-soft">
            Runs the real engine with the rules above. In production, the same harness compares the app with the Excel workbook row by row for at least three sample families before sign-off.
          </p>
        </div>
        <div className={cn("inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-[13px] font-semibold", comparable === 0 ? "bg-black/[0.04] text-ink-soft" : passed === comparable ? "bg-[#E3FAF3] text-[#0B8A6B]" : "bg-[#FFF6DB] text-[#8A6200]")}>
          <FlaskConical className="h-4 w-4" />
          {comparable === 0 ? "Rules differ from defaults — compare by hand" : `${passed} of ${comparable} cases match expected`}
        </div>
      </div>
      {!isDefault && (
        <Callout icon={<CircleDashed />} tone="yellow">
          Your rules differ from the demo defaults{cfg.maxActivePerArea === 2 ? " — expected results shown are for the selected gateway ordering" : ", so expected results aren't available. Review the ranked output below"}.
        </Callout>
      )}
      <div className="grid gap-5 xl:grid-cols-3">
        {results.map(({ fam, cases }) => (
          <Card key={fam.id} className="flex flex-col">
            <CardHeader title={fam.name} subtitle={fam.description} />
            <div className="flex-1 space-y-4 px-5 pb-5 pt-4">
              {cases.map(({ c, res, actual, expected, pass }) => (
                <div key={c.label} className="rounded-2xl border border-black/5 bg-brand-cream/40 p-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold" style={{ color: AREAS[c.area].ink }}>{c.label}</span>
                    {pass === true && <Badge color="#0B8A6B"><CheckCircle2 className="h-3 w-3" />PASS</Badge>}
                    {pass === false && <Badge color="#8A6200" soft="#FFF6DB">CHECK</Badge>}
                    {pass === null && <Badge>differs from default rules</Badge>}
                  </div>
                  <div className="mb-2.5 flex flex-wrap gap-1">
                    {Object.entries(c.ratings).map(([id, r]) => {
                      const t = s.goalBank.find((x) => x.id === id);
                      return (
                        <span key={id} title={t?.title} className={cn("chip border bg-white py-0.5 font-mono text-[10.5px]", c.activeIds?.includes(id) ? "border-brand-blue/30" : "border-black/5")}>
                          {id}{t?.gateway ? "★" : ""} <RatingPill rating={r} className="px-1.5 py-0 font-sans text-[10px]" />
                        </span>
                      );
                    })}
                    {c.activeIds?.map((id) => <span key={id} className="chip bg-brand-blue/10 font-mono text-[10.5px] text-[#2238C8]">{id} already active</span>)}
                  </div>
                  {res.chosen.length === 0 ? (
                    <div className="text-[12.5px] text-ink-soft">No goal selected — everything rated is already established (3–4).</div>
                  ) : (
                    <ol className="space-y-1.5">
                      {res.chosen.map((x, i) => (
                        <li key={x.template.id} className="rounded-xl bg-white px-3 py-2 shadow-soft">
                          <div className="flex items-center gap-2 text-[13px] font-medium">
                            <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-purple/10 text-[10.5px] font-semibold text-[#8A1DB3]">{i + 1}</span>
                            <span className="font-mono text-[11px] text-ink-faint">{x.template.id}</span>
                            <span className="truncate">{x.template.title}</span>
                          </div>
                          <div className="mt-1 text-[11.5px] leading-snug text-ink-soft">{x.explanation}</div>
                        </li>
                      ))}
                    </ol>
                  )}
                  {expected && (
                    <div className="mt-2 text-[11.5px] text-ink-faint">
                      Expected: <span className="font-mono">{expected.join(", ") || "none"}</span> · Got: <span className="font-mono">{actual.join(", ") || "none"}</span>
                    </div>
                  )}
                  {res.queued.length > 0 && <div className="mt-1 text-[11.5px] text-ink-faint">Up next when a slot frees: <span className="font-mono">{res.queued.slice(0, 3).map((q) => q.template.id).join(", ")}</span></div>}
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
      <p className="mt-3 text-[12px] text-ink-faint">★ gateway goal. The same fixtures run from the command line with <code className="rounded bg-black/[0.05] px-1">npm run test:alloc</code>.</p>
    </section>
  );
}
