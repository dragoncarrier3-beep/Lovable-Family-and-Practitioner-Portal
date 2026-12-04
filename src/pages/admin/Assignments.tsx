import * as React from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Lock, Network } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { assignPractitioner } from "@/store/actions";
import { familyCalendar } from "@/store/selectors";
import { PageHeader } from "@/components/domain";
import { Badge, Segmented } from "@/components/ui/misc";
import { Switch, Tip } from "@/components/ui/primitives";
import { Callout, Table, Td, Th } from "./adminKit";

export function Assignments() {
  const s = useDemo();
  const actor = useCurrentUser();
  const [org, setOrg] = React.useState(s.organisations[0].id);
  const families = s.families.filter((f) => f.orgId === org);
  const allPracs = s.users.filter((u) => u.role === "practitioner" && u.status !== "removed");
  const pracs = allPracs.filter((u) => u.orgId === org);
  const others = allPracs.filter((u) => u.orgId !== org).slice(0, 2);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader eyebrow="People" title="Family assignments" subtitle="A family can have several practitioners. Each practitioner sees only the families ticked here." />
      <Segmented
        className="mb-4"
        value={org}
        onChange={setOrg}
        options={s.organisations.map((o) => ({ value: o.id, label: o.name.replace(" (sample partner)", "") }))}
      />
      <Table minWidth={260 + (pracs.length + others.length) * 130}>
        <thead>
          <tr>
            <Th>Family</Th>
            {pracs.map((p) => (
              <Th key={p.id} className="text-center normal-case tracking-normal">
                <div className="text-[12.5px] font-semibold text-ink">{p.name}</div>
                <div className="text-[10.5px] font-normal text-ink-faint">{p.title}{p.status === "invited" ? " · invited" : ""}</div>
              </Th>
            ))}
            {others.map((p) => (
              <Th key={p.id} className="bg-black/[0.02] text-center normal-case tracking-normal opacity-70">
                <div className="text-[12.5px] font-semibold text-ink-soft">{p.name}</div>
                <div className="text-[10.5px] font-normal text-ink-faint">other organisation</div>
              </Th>
            ))}
          </tr>
        </thead>
        <tbody>
          {families.map((f) => {
            const cal = familyCalendar(f);
            return (
              <tr key={f.id} className="hover:bg-brand-cream/40">
                <Td>
                  <Link to={`/admin/family/${f.id}`} className="font-medium text-ink hover:underline">{f.childFirstName}</Link>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-ink-faint">
                    <Badge color={f.programId === "intensive" ? "#8A1DB3" : "#9A6E00"}>{f.programId === "intensive" ? "Intensive" : "Foundations"}</Badge>
                    Week {cal.week} · {f.practitionerIds.length} practitioner{f.practitionerIds.length === 1 ? "" : "s"}
                  </div>
                </Td>
                {pracs.map((p) => {
                  const on = f.practitionerIds.includes(p.id);
                  return (
                    <Td key={p.id} className="text-center">
                      <Switch
                        checked={on}
                        aria-label={`${p.name} assigned to ${f.childFirstName}`}
                        onCheckedChange={(v) => {
                          assignPractitioner(actor, f.id, p.id, v);
                          toast.success(v ? `${p.name} can now see ${f.childFirstName}'s family` : `${p.name} no longer sees ${f.childFirstName}'s family`, { description: "Logged in the audit trail." });
                        }}
                      />
                    </Td>
                  );
                })}
                {others.map((p) => (
                  <Td key={p.id} className="bg-black/[0.015] text-center">
                    <Tip content="Practitioners can only be assigned to families in their own organisation.">
                      <span className="inline-grid h-7 w-7 place-items-center rounded-full bg-black/[0.04] text-ink-faint"><Lock className="h-3.5 w-3.5" /></span>
                    </Tip>
                  </Td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </Table>
      <Callout icon={<Network />} className="mt-5">
        Assignment is checked on every request in production, together with organisation. Removing an assignment hides that family from the practitioner straight away — their history in the audit log is kept.
      </Callout>
    </div>
  );
}
