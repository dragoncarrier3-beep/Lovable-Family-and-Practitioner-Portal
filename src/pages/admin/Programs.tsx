import * as React from "react";
import { toast } from "sonner";
import { Building2, Check, Laptop, Plus, Shapes } from "lucide-react";
import type { AreaId, Program } from "@/data/types";
import { useCurrentUser, useDemo } from "@/store/store";
import { upsertProgram } from "@/store/actions";
import { AREA_ORDER, AREAS } from "@/lib/areas";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/misc";
import { Switch } from "@/components/ui/primitives";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Callout } from "./adminKit";

function AreaToggles({ value, onToggle }: { value: AreaId[]; onToggle: (a: AreaId) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {AREA_ORDER.map((a) => {
        const m = AREAS[a];
        const on = value.includes(a);
        const Icon = m.icon;
        return (
          <button
            key={a}
            type="button"
            onClick={() => onToggle(a)}
            aria-pressed={on}
            className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition", on ? "shadow-sm" : "border-black/10 bg-white text-ink-faint hover:text-ink")}
            style={on ? { background: m.soft, color: m.ink, borderColor: m.ring } : undefined}
          >
            {on ? <Check className="h-3 w-3" /> : <Icon className="h-3 w-3" />}
            {m.name}
          </button>
        );
      })}
    </div>
  );
}

export function Programs() {
  const s = useDemo();
  const actor = useCurrentUser();
  const [open, setOpen] = React.useState(false);
  const blank: Program = { id: "", name: "", description: "", delivery: "", areas: ["parent", "sleep", "nutrition", "social", "motor"], centreSessions: false };
  const [draft, setDraft] = React.useState<Program>(blank);

  const toggle = (p: Program, a: AreaId) => {
    const areas = p.areas.includes(a) ? p.areas.filter((x) => x !== a) : AREA_ORDER.filter((x) => x === a || p.areas.includes(x));
    if (!areas.length) return toast("A program needs at least one area");
    upsertProgram(actor, { ...p, areas });
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Program"
        title="Programs"
        subtitle="Each program pre-ticks its default goal areas when a practitioner sets up a family. They can still tick or untick any area per family."
        actions={<Button onClick={() => { setDraft(blank); setOpen(true); }}><Plus /> Create program</Button>}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {s.programs.map((p) => {
          const fams = s.families.filter((f) => f.programId === p.id);
          return (
            <div key={p.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-purple/10 text-[#8A1DB3]"><Shapes className="h-5 w-5" /></span>
                  <div>
                    <div className="font-display text-xl">{p.name}</div>
                    <div className="text-[12px] text-ink-faint">{fams.length} {fams.length === 1 ? "family" : "families"} enrolled</div>
                  </div>
                </div>
                <Badge color={p.centreSessions ? "#2238C8" : "#0B8A6B"}>
                  {p.centreSessions ? <><Building2 className="h-3 w-3" /> Centre sessions</> : <><Laptop className="h-3 w-3" /> Mostly remote</>}
                </Badge>
              </div>
              <p className="mt-3 text-[13.5px] text-ink-soft">{p.description}</p>
              <div className="mt-1 text-[12px] text-ink-faint">{p.delivery}</div>
              <div className="mt-4">
                <div className="label-eyebrow mb-2">Default areas · {p.areas.length} of 9</div>
                <AreaToggles value={p.areas} onToggle={(a) => toggle(p, a)} />
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-brand-cream px-3 py-2.5 text-[13px]">
                <span className="text-ink-soft">Includes centre-only steps & sessions</span>
                <Switch checked={p.centreSessions} onCheckedChange={(v) => upsertProgram(actor, { ...p, centreSessions: v })} aria-label="Centre sessions" />
              </div>
            </div>
          );
        })}
      </div>

      <Callout icon={<Shapes />} className="mt-6">
        Changing a program's defaults affects <b>new</b> families. Existing families keep their own ticked areas — practitioners change those from the family workspace, where removing an area pauses its goals but keeps history and points.
      </Callout>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent wide>
          <DialogHeader title="Create a program" description="No code needed — it's available to practitioners straight away." />
          <DialogBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Program name"><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. School Readiness (sample)" /></Field>
              <Field label="How it's delivered"><Input value={draft.delivery} onChange={(e) => setDraft({ ...draft, delivery: e.target.value })} placeholder="e.g. Group sessions plus coaching" /></Field>
            </div>
            <Field label="Description"><Textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="One or two sentences families will understand." /></Field>
            <div>
              <div className="mb-2 text-[13px] font-medium text-ink-soft">Default areas</div>
              <AreaToggles value={draft.areas} onToggle={(a) => setDraft({ ...draft, areas: draft.areas.includes(a) ? draft.areas.filter((x) => x !== a) : AREA_ORDER.filter((x) => x === a || draft.areas.includes(x)) })} />
            </div>
            <label className="flex items-center justify-between rounded-xl bg-brand-cream px-3 py-2.5 text-[13px]">
              <span>Includes centre sessions (shows centre-only Get Started steps)</span>
              <Switch checked={draft.centreSessions} onCheckedChange={(v) => setDraft({ ...draft, centreSessions: v })} />
            </label>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              disabled={!draft.name.trim() || !draft.areas.length}
              onClick={() => {
                upsertProgram(actor, { ...draft, id: `prog-${Date.now().toString(36)}`, name: draft.name.trim(), description: draft.description || "A new PLECS program.", delivery: draft.delivery || "To be confirmed" });
                toast.success(`${draft.name} created`, { description: "Practitioners can now choose it when setting up a family." });
                setOpen(false);
              }}
            >
              Create program
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
