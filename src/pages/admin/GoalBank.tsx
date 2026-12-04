import * as React from "react";
import { toast } from "sonner";
import { FileSpreadsheet, Pencil, Plus, Search, Sparkles, Target, X } from "lucide-react";
import type { AreaId, GoalTemplate, Level } from "@/data/types";
import { useCurrentUser, useDemo } from "@/store/store";
import { upsertGoalTemplate } from "@/store/actions";
import { AREA_ORDER, AREAS } from "@/lib/areas";
import { GATEWAY_NOTE } from "@/data/goalBank";
import { AreaChip, AreaIcon, PageHeader, SampleTag } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/misc";
import { Switch } from "@/components/ui/primitives";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Callout, Table, Td, Th } from "./adminKit";

const CODE: Record<AreaId, string> = { parent: "PC", sleep: "SL", nutrition: "NU", social: "SE", motor: "MM", literacy: "LI", numeracy: "NM", cognition: "CG", sensory: "SN" };

export function GoalBankAdmin() {
  const s = useDemo();
  const actor = useCurrentUser();
  const [q, setQ] = React.useState("");
  const [area, setArea] = React.useState<"all" | AreaId>("all");
  const [level, setLevel] = React.useState("all");
  const [gw, setGw] = React.useState("all");
  const [edit, setEdit] = React.useState<GoalTemplate | null>(null);
  const [isNew, setIsNew] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);

  const list = s.goalBank
    .filter((t) => (area === "all" || t.area === area) && (level === "all" || String(t.level) === level) && (gw === "all" || (gw === "yes") === t.gateway))
    .filter((t) => `${t.id} ${t.title} ${t.focus}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => AREA_ORDER.indexOf(a.area) - AREA_ORDER.indexOf(b.area) || a.level - b.level || a.sequence - b.sequence);

  const counts = AREA_ORDER.map((a) => ({ a, n: s.goalBank.filter((t) => t.area === a).length }));
  const used = (id: string) => s.goals.filter((g) => g.templateId === id && g.status !== "upcoming").length;

  const startNew = () => {
    const a: AreaId = area === "all" ? "sleep" : area;
    const seq = Math.max(0, ...s.goalBank.filter((t) => t.area === a && t.level === 1).map((t) => t.sequence)) + 1;
    setEdit({ id: `${CODE[a]}1-${String(seq).padStart(2, "0")}`, area: a, level: 1, focus: "", sequence: seq, gateway: false, title: "", parentWording: "", why: "", activities: [""], resourceIds: [] });
    setIsNew(true);
  };

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Program"
        title="Goal bank"
        subtitle="Every goal carries an ID, area, level (1–3), focus area, sequence number and a gateway flag. Allocation reads straight from here."
        actions={
          <>
            <Button variant="outline" onClick={() => setImportOpen(true)}><FileSpreadsheet /> Import from spreadsheet</Button>
            <Button onClick={startNew}><Plus /> New goal</Button>
          </>
        }
      />

      <Callout icon={<Sparkles />} tone="yellow">
        <b>Sample bank of {s.goalBank.length} goals for this demo.</b> {GATEWAY_NOTE} In production the official 339-goal PLECS bank is imported from the spreadsheet, and Literacy, Numeracy, Cognition and Sensory goals are added as they're written.
      </Callout>

      <div className="mb-4 flex flex-wrap gap-2">
        {counts.map(({ a, n }) => (
          <button key={a} onClick={() => setArea(area === a ? "all" : a)} className="flex items-center gap-2 rounded-xl border bg-white px-2.5 py-1.5 text-[12px] transition hover:shadow-soft" style={{ borderColor: area === a ? AREAS[a].ring : "rgba(0,0,0,0.06)" }}>
            <AreaIcon area={a} size={22} /> <span className="font-medium">{AREAS[a].short}</span> <span className="tabular-nums text-ink-faint">{n}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-2 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by ID, goal or focus area" className="pl-9" />
        </div>
        <Select value={area} onChange={(e) => setArea(e.target.value as typeof area)} className="md:w-52">
          <option value="all">All areas</option>
          {AREA_ORDER.map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
        </Select>
        <Select value={level} onChange={(e) => setLevel(e.target.value)} className="md:w-36">
          <option value="all">All levels</option>
          {[1, 2, 3].map((l) => <option key={l} value={l}>Level {l}</option>)}
        </Select>
        <Select value={gw} onChange={(e) => setGw(e.target.value)} className="md:w-44">
          <option value="all">Gateway: any</option>
          <option value="yes">Gateway only</option>
          <option value="no">Non-gateway</option>
        </Select>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<Target />} title="No goals match these filters" />
      ) : (
        <Table minWidth={900}>
          <thead><tr><Th>ID</Th><Th>Goal</Th><Th>Area</Th><Th className="text-center">Level</Th><Th>Focus area</Th><Th className="text-center">Seq.</Th><Th className="text-center">Gateway</Th><Th className="text-center">In use</Th><Th /></tr></thead>
          <tbody>
            {list.map((t) => (
              <tr key={t.id} className="hover:bg-brand-cream/40">
                <Td className="font-mono text-[12px] text-ink-soft">{t.id}</Td>
                <Td className="max-w-[280px] font-medium text-ink">{t.title}</Td>
                <Td><AreaChip area={t.area} short /></Td>
                <Td className="text-center tabular-nums">{t.level}</Td>
                <Td className="text-ink-soft">{t.focus}</Td>
                <Td className="text-center tabular-nums">{t.gateway ? <span title="Treated as sequence 0">0*</span> : t.sequence}</Td>
                <Td className="text-center">{t.gateway ? <Badge color="#9A6E00" soft="#FFF6DB">Gateway</Badge> : <span className="text-ink-faint">—</span>}</Td>
                <Td className="text-center tabular-nums text-ink-soft">{used(t.id)}</Td>
                <Td className="text-right"><Button variant="ghost" size="icon-sm" aria-label={`Edit ${t.id}`} onClick={() => { setEdit(structuredClone(t)); setIsNew(false); }}><Pencil /></Button></Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <p className="mt-2 text-[11.5px] text-ink-faint">* Gateway goals are treated as sequence 0. “In use” counts families with this goal suggested, active, paused or achieved.</p>

      <GoalDialog
        goal={edit}
        isNew={isNew}
        onClose={() => setEdit(null)}
        onSave={(g) => {
          const exists = s.goalBank.some((t) => t.id === g.id);
          if (isNew && exists) return toast.error(`ID ${g.id} is already used`);
          upsertGoalTemplate(actor, { ...g, parentWording: g.parentWording || g.title, activities: g.activities.filter((a) => a.trim()) });
          toast.success(isNew ? "Goal added to the bank" : "Goal updated", { description: "Every family allocated this goal sees the change." });
          setEdit(null);
        }}
      />

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent wide>
          <DialogHeader title="Import the goal bank from a spreadsheet" description="Simulated in this demo — shows how the PLECS spreadsheet maps onto the goal bank." />
          <DialogBody>
            <div className="overflow-x-auto rounded-xl border border-black/5">
              <table className="w-full min-w-[520px] text-[12.5px]">
                <thead><tr className="bg-brand-cream/60 text-left text-[11px] uppercase tracking-wider text-ink-faint"><th className="px-3 py-2">Spreadsheet column</th><th className="px-3 py-2">Portal field</th><th className="px-3 py-2">Example</th></tr></thead>
                <tbody>
                  {[
                    ["Question ID", "id", "SL1-02"], ["Area", "area", "Sleep"], ["Level", "level (1–3)", "1"], ["Focus area", "focus", "Wind-down"],
                    ["Sequence", "sequence", "2"], ["Gateway", "gateway (Y/N)", "Y"], ["Question wording", "parent wording", "Screens off an hour before bed"],
                  ].map((r) => <tr key={r[0]} className="border-t border-black/[0.04]">{r.map((c, i) => <td key={i} className={i === 1 ? "px-3 py-2 font-mono text-[12px]" : "px-3 py-2"}>{c}</td>)}</tr>)}
                </tbody>
              </table>
            </div>
            <ul className="mt-4 list-disc space-y-1 pl-5 text-[13px] text-ink-soft">
              <li>Rows are validated first (missing area, duplicate IDs, sequence gaps) and shown for review before anything changes.</li>
              <li>Existing goals keep their ID, so families' history and points stay linked.</li>
              <li>Activities and resources are linked afterwards in the content library.</li>
            </ul>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>Close</Button>
            <Button onClick={() => { setImportOpen(false); toast("Import preview only", { description: "No file is uploaded in this demo." }); }}><FileSpreadsheet /> Choose spreadsheet…</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function GoalDialog({ goal, isNew, onClose, onSave }: { goal: GoalTemplate | null; isNew: boolean; onClose: () => void; onSave: (g: GoalTemplate) => void }) {
  const s = useDemo();
  const [g, setG] = React.useState<GoalTemplate | null>(goal);
  React.useEffect(() => setG(goal), [goal]);
  if (!g) return <Dialog open={false} />;
  const set = (patch: Partial<GoalTemplate>) => setG({ ...g, ...patch });
  return (
    <Dialog open={!!goal} onOpenChange={(o) => !o && onClose()}>
      <DialogContent wide>
        <DialogHeader title={isNew ? "New goal" : `Edit ${g.id}`} description={<span className="inline-flex items-center gap-2">Changes apply to every family with this goal. <SampleTag>Demo bank</SampleTag></span>} />
        <DialogBody className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Goal ID" className="sm:col-span-1"><Input value={g.id} onChange={(e) => set({ id: e.target.value.toUpperCase() })} disabled={!isNew} className="font-mono" /></Field>
            <Field label="Goal title" className="sm:col-span-3"><Input value={g.title} onChange={(e) => set({ title: e.target.value })} placeholder="Short, plain words" /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Area">
              <Select value={g.area} onChange={(e) => set({ area: e.target.value as AreaId })}>
                {AREA_ORDER.map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
              </Select>
            </Field>
            <Field label="Level">
              <Select value={g.level} onChange={(e) => set({ level: Number(e.target.value) as Level })}>{[1, 2, 3].map((l) => <option key={l} value={l}>Level {l}</option>)}</Select>
            </Field>
            <Field label="Focus area"><Input value={g.focus} onChange={(e) => set({ focus: e.target.value })} placeholder="e.g. Wind-down" /></Field>
            <Field label="Sequence"><Input type="number" min={1} value={g.sequence} onChange={(e) => set({ sequence: Number(e.target.value) })} /></Field>
          </div>
          <label className="flex items-center justify-between rounded-xl bg-brand-cream px-3 py-2.5 text-[13px]">
            <span><b className="font-semibold">Gateway goal</b> <span className="text-ink-soft">— comes before everything else in its area (treated as sequence 0)</span></span>
            <Switch checked={g.gateway} onCheckedChange={(v) => set({ gateway: v })} />
          </label>
          <Field label="Questionnaire wording (what the parent rates)" hint="Leave blank to use the title."><Input value={g.parentWording} onChange={(e) => set({ parentWording: e.target.value })} /></Field>
          <Field label="Why it matters (shown on the goal page)"><Textarea value={g.why} onChange={(e) => set({ why: e.target.value })} /></Field>
          <div>
            <div className="mb-1.5 text-[13px] font-medium text-ink-soft">Suggested activities</div>
            <div className="space-y-2">
              {g.activities.map((a, i) => (
                <div key={i} className="flex gap-2">
                  <Input value={a} onChange={(e) => set({ activities: g.activities.map((x, j) => (j === i ? e.target.value : x)) })} placeholder="A short home activity" />
                  <Button variant="ghost" size="icon" aria-label="Remove activity" onClick={() => set({ activities: g.activities.filter((_, j) => j !== i) })}><X /></Button>
                </div>
              ))}
              <Button variant="soft" size="sm" onClick={() => set({ activities: [...g.activities, ""] })}><Plus /> Add activity</Button>
            </div>
          </div>
          <div>
            <div className="mb-1.5 text-[13px] font-medium text-ink-soft">Linked resources</div>
            <div className="flex flex-wrap gap-1.5">
              {s.resources.filter((r) => !r.area || r.area === g.area).map((r) => {
                const on = g.resourceIds.includes(r.id);
                return (
                  <button key={r.id} type="button" onClick={() => set({ resourceIds: on ? g.resourceIds.filter((x) => x !== r.id) : [...g.resourceIds, r.id] })}
                    className={on ? "chip bg-brand-purple/10 py-1 text-[#8A1DB3] ring-1 ring-brand-purple/30" : "chip border border-black/10 bg-white py-1 text-ink-soft"}>
                    {r.kind} · {r.title}
                  </button>
                );
              })}
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={!g.title.trim() || !g.id.trim()} onClick={() => onSave(g)}>{isNew ? "Add goal" : "Save changes"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
