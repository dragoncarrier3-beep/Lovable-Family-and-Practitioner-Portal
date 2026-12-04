import * as React from "react";
import { toast } from "sonner";
import { Building2, MapPin, Plus, Search, Users } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { addOrganisation } from "@/store/actions";
import { fmtShortDate } from "@/lib/dates";
import { PageHeader } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Badge, EmptyState } from "@/components/ui/misc";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Callout } from "./adminKit";

export function Organisations() {
  const s = useDemo();
  const actor = useCurrentUser();
  const [q, setQ] = React.useState("");
  const [kind, setKind] = React.useState("all");
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ name: "", kind: "Partner centre" as "Partner centre" | "Certified practitioner", city: "" });

  const list = s.organisations.filter((o) => (kind === "all" || o.kind === kind) && `${o.name} ${o.city}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="People"
        title="Organisations"
        subtitle="Each organisation keeps its own practitioners and families. Adding one needs no code or redesign."
        actions={<Button onClick={() => setOpen(true)}><Plus /> Add organisation</Button>}
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search organisations" className="pl-9" />
        </div>
        <Select value={kind} onChange={(e) => setKind(e.target.value)} className="sm:w-56">
          <option value="all">All types</option>
          <option value="PLECS">PLECS</option>
          <option value="Partner centre">Partner centre</option>
          <option value="Certified practitioner">Certified practitioner</option>
        </Select>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={<Building2 />} title="No organisations match" body="Try a different search or type." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((o) => {
            const pracs = s.users.filter((u) => u.orgId === o.id && u.role === "practitioner");
            const fams = s.families.filter((f) => f.orgId === o.id);
            const programs = [...new Set(fams.map((f) => s.programs.find((p) => p.id === f.programId)?.name))].filter(Boolean);
            return (
              <div key={o.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-blue/10 text-[#2238C8]"><Building2 className="h-5 w-5" /></span>
                    <div className="min-w-0">
                      <div className="truncate text-[15px] font-semibold">{o.name}</div>
                      <div className="flex items-center gap-1 text-[12px] text-ink-faint"><MapPin className="h-3 w-3" />{o.city} · since {fmtShortDate(o.createdAt)}</div>
                    </div>
                  </div>
                  <Badge color={o.kind === "PLECS" ? "#8A1DB3" : "#2238C8"}>{o.kind}</Badge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {[
                    { l: "Practitioners", v: pracs.length },
                    { l: "Families", v: fams.length },
                    { l: "Programs", v: programs.length },
                  ].map((x) => (
                    <div key={x.l} className="rounded-xl bg-brand-cream py-2.5">
                      <div className="font-display text-xl">{x.v}</div>
                      <div className="text-[11px] text-ink-faint">{x.l}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[12px]">
                  <Users className="h-3.5 w-3.5 text-ink-faint" />
                  {pracs.length ? pracs.map((p) => <span key={p.id} className="chip bg-brand-purple/10 text-[#8A1DB3]">{p.name} · {p.title}</span>) : <span className="text-ink-faint">No practitioners yet — invite one from Users & roles.</span>}
                </div>
                {programs.length > 0 && <div className="mt-2 text-[12px] text-ink-faint">Programs in use: {programs.join(", ")}</div>}
              </div>
            );
          })}
        </div>
      )}

      <Callout icon={<Building2 />} className="mt-6">
        Organisation separation is the first check in every production data rule: a practitioner's organisation must match the family's, <i>and</i> they must be assigned to that family.
      </Callout>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader title="Add an organisation" description="For a partner centre or a certified practitioner working with PLECS families." />
          <DialogBody className="space-y-4">
            <Field label="Organisation name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Coastal Kids Therapy (sample)" /></Field>
            <Field label="Type">
              <Select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as typeof form.kind })}>
                <option>Partner centre</option>
                <option>Certified practitioner</option>
              </Select>
            </Field>
            <Field label="City / region"><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Mandurah, WA" /></Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              disabled={!form.name.trim()}
              onClick={() => {
                addOrganisation(actor, form.name.trim(), form.kind, form.city.trim() || "Western Australia");
                toast.success("Organisation added", { description: "Invite its first practitioner from Users & roles." });
                setForm({ name: "", kind: "Partner centre", city: "" });
                setOpen(false);
              }}
            >
              Add organisation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
