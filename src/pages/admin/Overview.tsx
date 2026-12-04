import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight, Building2, KeyRound, Library, MailPlus, Megaphone, ScrollText, Shapes, ShieldCheck, SlidersHorizontal, Target, UserCog, Users,
} from "lucide-react";
import { useDemo } from "@/store/store";
import { userName } from "@/store/selectors";
import { timeAgo } from "@/lib/dates";
import { PageHeader } from "@/components/domain";
import { Card, CardHeader, Stat } from "@/components/ui/misc";
import { Callout } from "./adminKit";

export function AdminOverview() {
  const s = useDemo();
  const users = s.users;
  const byRole = { parent: 0, practitioner: 0, admin: 0 } as Record<string, number>;
  users.filter((u) => u.status !== "removed").forEach((u) => byRole[u.role]++);
  const invites = users.filter((u) => u.status === "invited").length;
  const active = s.families.filter((f) => f.status === "active");

  const links = [
    { to: "/admin/users", label: "Users & roles", icon: UserCog, body: "Invite practitioners, change roles, remove access" },
    { to: "/admin/programs", label: "Programs", icon: Shapes, body: "Create programs and choose default areas" },
    { to: "/admin/goal-bank", label: "Goal bank", icon: Target, body: `${s.goalBank.length} sample goals across 9 areas` },
    { to: "/admin/rules", label: "Allocation rules", icon: SlidersHorizontal, body: "Limits, gateways, graduation & test bench" },
    { to: "/admin/content", label: "Content library", icon: Library, body: "Videos, handouts and Ask Nat guides" },
    { to: "/admin/notices", label: "Important notices", icon: Megaphone, body: "Shown on every family's Home" },
    { to: "/admin/assessment-codes", label: "Assessment codes", icon: KeyRound, body: "Code → target mapping" },
    { to: "/admin/audit", label: "Audit log", icon: ScrollText, body: "Who viewed or changed what, and when" },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader eyebrow="Admin" title="Program overview" subtitle="Everything across every organisation — people, programs, content and security." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Organisations" value={s.organisations.length} sub={s.organisations.map((o) => o.kind).join(" · ")} icon={<Building2 />} color="#3B54F4" />
        <Stat label="Active families" value={active.length} sub={`${active.filter((f) => f.programId === "intensive").length} Intensive · ${active.filter((f) => f.programId === "foundations").length} Foundations`} icon={<Users />} color="#E62291" />
        <Stat label="People" value={users.length} sub={`${byRole.parent} parents · ${byRole.practitioner} practitioners · ${byRole.admin} admin`} icon={<UserCog />} color="#B935E6" />
        <Stat label="Pending invitations" value={invites} sub="practitioners yet to accept" icon={<MailPlus />} color="#0B8A6B" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Multi-organisation by design" subtitle="Partner centres and certified practitioners plug in as new organisations — no rebuild." />
          <div className="px-5 pb-5 pt-5">
            <ArchitectureDiagram />
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Recent activity" subtitle="From the audit log" action={<Link to="/admin/audit" className="text-[12px] font-medium text-[#8A1DB3] hover:underline">View all</Link>} />
          <div className="space-y-0.5 px-3 pb-3 pt-3">
            {s.audit.slice(0, 8).map((a) => (
              <div key={a.id} className="flex items-start gap-3 rounded-xl px-2 py-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-purple/50" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] text-ink"><b className="font-semibold">{userName(s, a.actorId)}</b> · {a.action}</div>
                  <div className="truncate text-[11.5px] text-ink-faint">{a.detail || "—"} · {timeAgo(a.at)}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {links.map((l, i) => (
          <motion.div key={l.to} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
            <Link to={l.to} className="card card-hover group flex h-full items-start gap-3 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-sand text-ink-soft"><l.icon className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between text-[14px] font-semibold text-ink">{l.label}<ArrowRight className="h-3.5 w-3.5 text-ink-faint transition group-hover:translate-x-0.5" /></span>
                <span className="mt-0.5 block text-[12px] text-ink-faint">{l.body}</span>
              </span>
            </Link>
          </motion.div>
        ))}
      </div>

      <Callout icon={<ShieldCheck />} tone="teal" className="mt-6">
        In production every boundary on this page is enforced by the database: practitioners only reach families in their own organisation <i>and</i> assigned to them; parents only reach their own child; only admins change roles.
      </Callout>
    </div>
  );
}

function ArchitectureDiagram() {
  const s = useDemo();
  const orgs = s.organisations;
  const colors = ["#B935E6", "#3B54F4", "#0B8A6B", "#E62291"];
  return (
    <div className="space-y-3">
      <div className="mx-auto w-fit rounded-2xl bg-brand-dark px-4 py-2.5 text-center text-[12.5px] font-semibold text-white shadow-soft">
        PLECS platform <span className="font-normal text-white/60">· programs, goal bank, rules, content</span>
      </div>
      <div className="mx-auto h-4 w-px bg-black/15" />
      <div className="grid gap-3 sm:grid-cols-3">
        {orgs.map((o, i) => {
          const pracs = s.users.filter((u) => u.orgId === o.id && u.role === "practitioner");
          const fams = s.families.filter((f) => f.orgId === o.id);
          const c = colors[i % colors.length];
          return (
            <div key={o.id} className="rounded-2xl border bg-white p-3" style={{ borderColor: `${c}40` }}>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                <span className="truncate text-[12.5px] font-semibold">{o.name}</span>
              </div>
              <div className="mt-0.5 text-[11px] text-ink-faint">{o.kind} · {o.city}</div>
              <div className="mt-2.5 flex flex-wrap gap-1">
                {pracs.map((p) => <span key={p.id} className="chip" style={{ background: `${c}14`, color: c }}>{p.name}</span>)}
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {fams.map((f) => <span key={f.id} className="chip bg-brand-sand text-ink-soft">{f.childFirstName}</span>)}
              </div>
            </div>
          );
        })}
        <Link to="/admin/organisations" className="grid place-items-center rounded-2xl border-2 border-dashed border-black/10 p-3 text-center text-[12px] text-ink-faint transition hover:border-brand-purple/30 hover:text-ink">
          <span><span className="block text-lg">＋</span>Partner centre or certified practitioner</span>
        </Link>
      </div>
      <p className="text-center text-[11.5px] text-ink-faint">Each organisation's practitioners see only their own assigned families. Admin sees all.</p>
    </div>
  );
}
