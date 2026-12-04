import * as React from "react";
import { toast } from "sonner";
import { ArrowRight, Check, KeyRound, Minus, Plus, Save, TrendingUp } from "lucide-react";
import type { AreaId, AssessmentResult } from "@/data/types";
import { AREAS, AREA_ORDER } from "@/lib/areas";
import { useCurrentUser, useDemo } from "@/store/store";
import { saveAssessment, setFamilyProgram } from "@/store/actions";
import { familyById, userName } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, Segmented } from "@/components/ui/misc";
import { Switch } from "@/components/ui/primitives";
import { AreaIcon, SampleTag } from "@/components/domain";
import { fmtDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function AreasEditor({ familyId }: { familyId: string }) {
  const s = useDemo();
  const user = useCurrentUser();
  const fam = familyById(s, familyId)!;
  const [programId, setProgramId] = React.useState(fam.programId);
  const [areas, setAreas] = React.useState<AreaId[]>(fam.enabledAreas);
  React.useEffect(() => {
    setProgramId(fam.programId);
    setAreas(fam.enabledAreas);
  }, [fam.programId, fam.enabledAreas.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const added = areas.filter((a) => !fam.enabledAreas.includes(a));
  const removed = fam.enabledAreas.filter((a) => !areas.includes(a));
  const dirty = programId !== fam.programId || added.length > 0 || removed.length > 0;

  const save = () => {
    const ordered = AREA_ORDER.filter((a) => areas.includes(a));
    const r = setFamilyProgram(familyId, programId, ordered, user.id);
    const parts: string[] = [];
    if (r.added.length) parts.push(`Added ${r.added.map((a) => AREAS[a].name).join(", ")} — its questionnaire or assessment is open and both sides were notified.`);
    if (r.removed.length) parts.push(`Removed ${r.removed.map((a) => AREAS[a].name).join(", ")} — active goals paused and hidden from the parent; history and points kept.`);
    toast.success("Program & areas saved", { description: parts.join(" ") || "Program updated." });
  };

  return (
    <Card>
      <CardHeader title="Program & goal areas" subtitle="Choosing a program pre-ticks its areas. You can tick or untick any area at any time." />
      <div className="space-y-5 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {s.programs.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setProgramId(p.id);
                setAreas(p.areas);
              }}
              className={cn("rounded-2xl border-2 bg-white p-4 text-left transition", programId === p.id ? "border-brand-purple shadow-soft" : "border-black/[0.06] hover:border-black/15")}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">{p.name}</span>
                {programId === p.id && <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-purple text-white"><Check className="h-3 w-3" /></span>}
              </div>
              <div className="mt-1 text-[12.5px] text-ink-soft">{p.description}</div>
              <div className="mt-2 flex gap-1">{p.areas.map((a) => <span key={a} className="h-1.5 flex-1 rounded-full" style={{ background: AREAS[a].color }} />)}</div>
            </button>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {AREA_ORDER.map((a) => {
            const on = areas.includes(a);
            return (
              <label key={a} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition", on ? "border-black/[0.06] bg-white" : "border-dashed border-black/10 bg-transparent opacity-70")}>
                <AreaIcon area={a} size={30} />
                <span className="flex-1 text-[13.5px] font-medium">{AREAS[a].name}</span>
                <Switch checked={on} onCheckedChange={(v) => setAreas((x) => (v ? [...x, a] : x.filter((y) => y !== a)))} aria-label={AREAS[a].name} />
              </label>
            );
          })}
        </div>
        {dirty && (
          <div className="space-y-1.5 rounded-xl bg-brand-cream/80 p-3 text-[13px]">
            {added.map((a) => (
              <div key={a} className="flex items-start gap-2"><Plus className="mt-0.5 h-3.5 w-3.5 text-[#0B8A6B]" /> <span><b>{AREAS[a].name}</b> — {AREAS[a].questionnaire ? "its questionnaire opens straight away" : "its assessment becomes available"}, with a notice to parent and practitioner.</span></div>
            ))}
            {removed.map((a) => {
              const n = s.goals.filter((g) => g.familyId === familyId && g.area === a && g.status === "active").length;
              return (
                <div key={a} className="flex items-start gap-2"><Minus className="mt-0.5 h-3.5 w-3.5 text-[#8A6200]" /> <span><b>{AREAS[a].name}</b> — {n} active goal{n === 1 ? "" : "s"} paused and hidden from the parent. History and points are kept in case it's added back.</span></div>
              );
            })}
          </div>
        )}
        <div className="flex justify-end">
          <Button variant="brand" disabled={!dirty || areas.length === 0} onClick={save}><Save /> Save program & areas</Button>
        </div>
      </div>
    </Card>
  );
}

export function AssessmentEntry({ familyId }: { familyId: string }) {
  const s = useDemo();
  const user = useCurrentUser();
  const fam = familyById(s, familyId)!;
  const areasWithCodes = [...new Set(s.assessmentCodes.map((c) => c.area))].filter((a) => fam.enabledAreas.includes(a));
  const [area, setArea] = React.useState<AreaId | undefined>(areasWithCodes[0]);
  const last = area
    ? s.assessments.filter((x) => x.familyId === familyId && x.area === area).sort((a, b) => b.at.localeCompare(a.at))[0]
    : undefined;
  const codes = s.assessmentCodes.filter((c) => c.area === area);
  const [results, setResults] = React.useState<AssessmentResult["results"]>({});
  React.useEffect(() => setResults(last?.results ?? {}), [area, last?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!area) {
    return (
      <Card className="p-5">
        <EmptyState icon={<KeyRound />} title="No coded assessments for this family's areas" body="Literacy and Numeracy assessments appear when those areas are enabled." />
      </Card>
    );
  }
  const changes = codes.filter((c) => last && last.results[c.code] && results[c.code] && last.results[c.code] !== results[c.code]);

  return (
    <Card>
      <CardHeader
        title="Assessment entry by code"
        subtitle={last ? `Compared with ${fmtDate(last.at)} (${userName(s, last.by)})` : "First assessment for this area"}
        action={<SampleTag>Invented demo codes</SampleTag>}
      />
      <div className="space-y-4 p-5">
        <Segmented value={area} onChange={(v) => setArea(v)} options={areasWithCodes.map((a) => ({ value: a, label: AREAS[a].name }))} />
        <div className="overflow-hidden rounded-2xl border border-black/[0.06]">
          {codes.map((c, i) => {
            const was = last?.results[c.code];
            const now = results[c.code];
            const improved = was === "not-yet" && now === "achieved";
            return (
              <div key={c.code} className={cn("flex flex-wrap items-center gap-3 px-4 py-3", i && "border-t border-black/5", improved && "bg-[#E3FAF3]/50")}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <code className="rounded-md bg-black/[0.04] px-1.5 py-0.5 text-[11px] text-ink-soft">{c.code}</code>
                    <span className="text-[13.5px] font-medium">{c.label}</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11.5px] text-ink-faint">
                    <ArrowRight className="h-3 w-3" />
                    {c.templateIds.map((t) => s.goalBank.find((x) => x.id === t)?.title).filter(Boolean).join(" · ")}
                    {was && <span className="ml-1">· last time: {was === "achieved" ? "achieved" : "not yet"}</span>}
                    {improved && <span className="chip ml-1 bg-[#E3FAF3] text-[#0B8A6B]"><TrendingUp className="h-3 w-3" />now achieved</span>}
                  </div>
                </div>
                <Segmented
                  value={(now ?? "") as "achieved" | "not-yet" | ""}
                  onChange={(v) => v && setResults((r) => ({ ...r, [c.code]: v }))}
                  options={[{ value: "achieved", label: "Achieved" }, { value: "not-yet", label: "Not yet" }]}
                />
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[12.5px] text-ink-faint">
            “Not yet” codes suggest their mapped targets using the same rules (sequence order, limit {s.config.maxActivePerArea} per area). Achieved codes graduate matching active targets.
            {changes.length > 0 && <span className="ml-1 font-medium text-ink-soft">{changes.length} change{changes.length > 1 ? "s" : ""} since last time.</span>}
          </div>
          <Button
            variant="brand"
            disabled={codes.some((c) => !results[c.code])}
            onClick={() => {
              const r = saveAssessment(familyId, area, results, user.id);
              toast.success("Assessment saved", {
                description: `${r.graduated} target${r.graduated === 1 ? "" : "s"} graduated · ${r.suggested} suggested for Goal planning${r.queued ? ` · ${r.queued} waiting for a free slot` : ""}.`,
              });
            }}
          >
            <Save /> Save assessment
          </Button>
        </div>
      </div>
    </Card>
  );
}
