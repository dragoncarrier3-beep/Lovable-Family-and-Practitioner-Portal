import * as React from "react";
import { toast } from "sonner";
import { Download, Eye, Pencil, ScrollText, Search, ShieldCheck, UserCog } from "lucide-react";
import { useDemo } from "@/store/store";
import { familyById, userById } from "@/store/selectors";
import { fmtDateTime } from "@/lib/dates";
import { PageHeader } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";
import { Callout, RoleBadge, Table, Td, Th } from "./adminKit";

type Kind = "all" | "view" | "role" | "change";
const kindOf = (action: string): Exclude<Kind, "all"> =>
  /viewed/i.test(action) ? "view" : /role|access|invit|assigned|unassigned/i.test(action) ? "role" : "change";

export function AuditLog() {
  const s = useDemo();
  const [q, setQ] = React.useState("");
  const [actor, setActor] = React.useState("all");
  const [family, setFamily] = React.useState("all");
  const [kind, setKind] = React.useState<Kind>("all");
  const [limit, setLimit] = React.useState(60);

  const rows = s.audit.filter((a) => {
    if (actor !== "all" && a.actorId !== actor) return false;
    if (family !== "all" && (family === "none" ? a.familyId !== null : a.familyId !== family)) return false;
    if (kind !== "all" && kindOf(a.action) !== kind) return false;
    return `${a.action} ${a.detail}`.toLowerCase().includes(q.toLowerCase());
  });
  const actors = [...new Set(s.audit.map((a) => a.actorId))].map((id) => userById(s, id)).filter(Boolean);

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [["When", "Who", "Role", "Family", "Action", "Detail"].join(",")];
    rows.forEach((a) => {
      const u = userById(s, a.actorId);
      lines.push([a.at, u?.name ?? a.actorId, u?.role ?? "", a.familyId ? familyById(s, a.familyId)?.childFirstName ?? "" : "", a.action, a.detail].map((x) => esc(String(x))).join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `plecs-demo-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} rows`, { description: "Fictional demo data only." });
  };

  const icon = (k: Exclude<Kind, "all">) => (k === "view" ? <Eye className="h-3.5 w-3.5" /> : k === "role" ? <UserCog className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        eyebrow="Security"
        title="Audit log"
        subtitle="Who viewed, changed or granted access to each family's records — and when."
        actions={<Button variant="outline" onClick={exportCsv} disabled={!rows.length}><Download /> Export CSV</Button>}
      />
      <Callout icon={<ShieldCheck />} tone="teal">
        Profile views, goal and form changes, role changes and invitations are all recorded. Removing someone's access takes effect immediately. In production these entries are written by the database itself, so they can't be skipped or edited from the app.
      </Callout>

      <div className="mb-4 grid gap-2 md:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search actions and details" className="pl-9" />
        </div>
        <Select value={actor} onChange={(e) => setActor(e.target.value)} className="md:w-48">
          <option value="all">Anyone</option>
          {actors.map((u) => <option key={u!.id} value={u!.id}>{u!.name} ({u!.role})</option>)}
        </Select>
        <Select value={family} onChange={(e) => setFamily(e.target.value)} className="md:w-44">
          <option value="all">Any family</option>
          <option value="none">Not family-specific</option>
          {s.families.map((f) => <option key={f.id} value={f.id}>{f.childFirstName}</option>)}
        </Select>
        <Select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className="md:w-44">
          <option value="all">All activity</option>
          <option value="view">Views</option>
          <option value="change">Changes</option>
          <option value="role">Roles & access</option>
        </Select>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<ScrollText />} title="No entries match" />
      ) : (
        <>
          <Table minWidth={860}>
            <thead><tr><Th>When</Th><Th>Who</Th><Th>Role</Th><Th>Family</Th><Th>Action</Th><Th>Detail</Th></tr></thead>
            <tbody>
              {rows.slice(0, limit).map((a) => {
                const u = userById(s, a.actorId);
                const k = kindOf(a.action);
                return (
                  <tr key={a.id} className="hover:bg-brand-cream/40">
                    <Td className="whitespace-nowrap text-ink-soft">{fmtDateTime(a.at)}</Td>
                    <Td className="font-medium">{u?.name ?? "System"}</Td>
                    <Td>{u ? <RoleBadge role={u.role} /> : "—"}</Td>
                    <Td className="text-ink-soft">{a.familyId ? familyById(s, a.familyId)?.childFirstName ?? "—" : "—"}</Td>
                    <Td>
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-ink">
                        <span className={k === "view" ? "text-[#2238C8]" : k === "role" ? "text-[#8A1DB3]" : "text-[#0B8A6B]"}>{icon(k)}</span>
                        {a.action}
                      </span>
                    </Td>
                    <Td className="max-w-[320px] truncate text-ink-soft">{a.detail || "—"}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <div className="mt-3 flex items-center justify-between text-[12px] text-ink-faint">
            <span>Showing {Math.min(limit, rows.length)} of {rows.length} entries</span>
            {rows.length > limit && <Button variant="ghost" size="sm" onClick={() => setLimit((l) => l + 60)}>Show more</Button>}
          </div>
        </>
      )}
    </div>
  );
}
