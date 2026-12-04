import * as React from "react";
import { toast } from "sonner";
import { ArrowRight, FileUp, KeyRound, Pencil, Plus, Search } from "lucide-react";
import type { AreaId, AssessmentCode } from "@/data/types";
import { useCurrentUser, useDemo } from "@/store/store";
import { AREAS } from "@/lib/areas";
import { AreaChip, PageHeader } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { EmptyState, Segmented } from "@/components/ui/misc";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { addAssessmentCode, Callout, Table, Td, Th, updateCodeMapping } from "./adminKit";

const ASSESSMENT_AREAS: AreaId[] = ["literacy", "numeracy", "cognition", "sensory", "motor"];

export function AssessmentCodes() {
  const s = useDemo();
  const actor = useCurrentUser();
  const [area, setArea] = React.useState<"all" | AreaId>("all");
  const [q, setQ] = React.useState("");
  const [edit, setEdit] = React.useState<AssessmentCode | null>(null);
  const [isNew, setIsNew] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);

  const list = s.assessmentCodes.filter((c) => (area === "all" || c.area === area) && `${c.code} ${c.label}`.toLowerCase().includes(q.toLowerCase()));
  const title = (id: string) => s.goalBank.find((t) => t.id === id)?.title ?? id;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Program"
        title="Assessment codes"
        subtitle="Practitioners enter results by code. Codes marked “not yet” suggest their mapped targets using the same allocation rules; codes now achieved graduate them."
        actions={
          <>
            <Button variant="outline" onClick={() => setImportOpen(true)}><FileUp /> Import code map (CSV)</Button>
            <Button onClick={() => { setEdit({ code: "DEMO-", area: "literacy", label: "", templateIds: [] }); setIsNew(true); }}><Plus /> Add code</Button>
          </>
        }
      />
      <Callout icon={<KeyRound />} tone="yellow">
        <b>These codes are invented for the demo</b> (all start with “DEMO-”). PLECS's real phonics and number codes are imported from your spreadsheet. The same set-up works for any area with an assessment — Cognition, Sensory or Motor & Movement.
      </Callout>

      <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center">
        <Segmented
          value={area}
          onChange={setArea}
          options={[{ value: "all", label: "All" }, { value: "literacy", label: "Literacy" }, { value: "numeracy", label: "Numeracy" }]}
        />
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search codes" className="pl-9" />
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<KeyRound />} title="No codes yet for this area" body="Add codes by hand or import a code map." />
      ) : (
        <Table minWidth={820}>
          <thead><tr><Th>Code</Th><Th>What it checks</Th><Th>Area</Th><Th>Mapped targets in the goal bank</Th><Th /></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.code} className="hover:bg-brand-cream/40">
                <Td className="whitespace-nowrap font-mono text-[12px] text-ink">{c.code}</Td>
                <Td className="text-ink-soft">{c.label}</Td>
                <Td><AreaChip area={c.area} short /></Td>
                <Td>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ArrowRight className="h-3.5 w-3.5 text-ink-faint" />
                    {c.templateIds.length ? c.templateIds.map((id) => (
                      <span key={id} className="chip py-1" style={{ background: AREAS[c.area].soft, color: AREAS[c.area].ink }}>
                        <span className="font-mono text-[10.5px] opacity-70">{id}</span> {title(id)}
                      </span>
                    )) : <span className="text-[12px] text-ink-faint">Not mapped yet</span>}
                  </div>
                </Td>
                <Td className="text-right"><Button variant="ghost" size="icon-sm" aria-label={`Edit ${c.code}`} onClick={() => { setEdit(structuredClone(c)); setIsNew(false); }}><Pencil /></Button></Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent wide>
          {edit && (
            <>
              <DialogHeader title={isNew ? "Add an assessment code" : `Map ${edit.code}`} description="Choose which goal-bank targets this code points to. Each target already carries its activities and resources." />
              <DialogBody className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Code"><Input value={edit.code} disabled={!isNew} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} className="font-mono" /></Field>
                  <Field label="Area">
                    <Select value={edit.area} disabled={!isNew} onChange={(e) => setEdit({ ...edit, area: e.target.value as AreaId, templateIds: [] })}>
                      {ASSESSMENT_AREAS.map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
                    </Select>
                  </Field>
                  <Field label="What it checks"><Input value={edit.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} /></Field>
                </div>
                <div>
                  <div className="mb-2 text-[13px] font-medium text-ink-soft">Targets ({edit.templateIds.length} selected)</div>
                  <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-black/5 p-1.5 scrollbar-thin">
                    {s.goalBank.filter((t) => t.area === edit.area).sort((a, b) => a.level - b.level || a.sequence - b.sequence).map((t) => {
                      const on = edit.templateIds.includes(t.id);
                      return (
                        <label key={t.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-brand-cream/60">
                          <input type="checkbox" checked={on} onChange={() => setEdit({ ...edit, templateIds: on ? edit.templateIds.filter((x) => x !== t.id) : [...edit.templateIds, t.id] })} className="h-4 w-4 accent-[#B935E6]" />
                          <span className="font-mono text-[11.5px] text-ink-faint">{t.id}</span>
                          <span className="flex-1 text-[13px] text-ink">{t.title}</span>
                          <span className="text-[11px] text-ink-faint">L{t.level} · step {t.sequence}</span>
                        </label>
                      );
                    })}
                    {!s.goalBank.some((t) => t.area === edit.area) && <div className="p-4 text-center text-[13px] text-ink-faint">No goals in this area's bank yet.</div>}
                  </div>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
                <Button
                  disabled={!edit.label.trim() || edit.code.length < 6}
                  onClick={() => {
                    if (isNew) {
                      if (s.assessmentCodes.some((c) => c.code === edit.code)) return toast.error("That code already exists");
                      addAssessmentCode(actor, edit);
                    } else updateCodeMapping(actor, edit.code, edit.templateIds, edit.label);
                    toast.success(isNew ? "Code added" : "Mapping saved", { description: "Used the next time a practitioner enters an assessment." });
                    setEdit(null);
                  }}
                >
                  Save mapping
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent>
          <DialogHeader title="Import a code map" description="Simulated in this demo. A CSV with one row per code:" />
          <DialogBody>
            <pre className="overflow-x-auto rounded-xl bg-brand-dark p-4 text-[12px] leading-relaxed text-white/85">{`code,area,label,targets
PH-01,literacy,Letter sounds s a t p,LI1-01
BL-01,literacy,CVC blending,LI1-04
NUM-CT1,numeracy,Counts to 10,NM1-01`}</pre>
            <p className="mt-3 text-[13px] text-ink-soft">Rows are checked against the goal bank first; unknown targets are flagged for review before anything is saved.</p>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>Close</Button>
            <Button onClick={() => { setImportOpen(false); toast("Import preview only", { description: "No file is uploaded in this demo." }); }}><FileUp /> Choose CSV…</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
