import { Link } from "react-router-dom";
import { toast } from "sonner";
import { BarChart3, Building2, Clock, KeyRound, Mail, ShieldCheck, Smartphone, Users } from "lucide-react";
import { useCurrentUser, useDemo } from "@/store/store";
import { setNotifyPref } from "@/store/actions";
import { orgName, visibleFamilies } from "@/store/selectors";
import { Card, CardHeader, Segmented } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/domain";
import { DemoNote } from "@/components/DemoBar";

export function PracSettings() {
  const s = useDemo();
  const user = useCurrentUser();
  const fams = visibleFamilies(s, user);
  const org = s.organisations.find((o) => o.id === user.orgId);
  const pref = user.notifyPref ?? "instant";
  const colleagues = s.users.filter((u) => u.orgId === user.orgId && u.role === "practitioner" && u.id !== user.id);

  return (
    <div className="mx-auto max-w-[1000px]">
      <PageHeader title="Settings" subtitle={`${user.name} · ${user.title}`} />
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader title="Email notifications" icon={<Mail className="h-5 w-5 text-ink-faint" />} subtitle="When a parent submits a form, comments, ticks a task, misses a check-in, has a questionnaire due, or Ask Nat flags something urgent." />
          <div className="space-y-3 p-5">
            <Segmented
              value={pref}
              onChange={(v) => {
                setNotifyPref(user.id, v);
                toast.success(v === "instant" ? "You'll be emailed straight away" : "You'll get a daily summary");
              }}
              options={[{ value: "instant", label: "Straight away" }, { value: "daily", label: "Daily summary" }]}
            />
            <div className="rounded-xl bg-brand-cream p-3 text-[12.5px] text-ink-soft">
              Emails never contain private details — only “You have something new in your PLECS portal” with a link to sign in. Urgent Ask Nat flags are always sent straight away.
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Sign-in & security" icon={<ShieldCheck className="h-5 w-5 text-[#0B8A6B]" />} />
          <div className="space-y-3 p-5 text-[13px]">
            <Row icon={<Smartphone />} label="Two-factor" value={user.twoFactor === "app" ? "Authenticator app · on" : user.twoFactor} />
            <Row icon={<Clock />} label="Session timeout" value="15 minutes idle (parents: 60 minutes)" />
            <Row icon={<KeyRound />} label="Role" value="Practitioner — changeable by an admin only" />
            <DemoNote>Simulated in this demo. In production: Lovable Cloud auth with enforced two-factor, server-side session expiry and roles locked at database level.</DemoNote>
          </div>
        </Card>
        <Card>
          <CardHeader title="Organisation" icon={<Building2 className="h-5 w-5 text-ink-faint" />} />
          <div className="space-y-3 p-5 text-[13px]">
            <Row icon={<Building2 />} label="Organisation" value={orgName(s, user.orgId)} />
            <Row icon={<Users />} label="Colleagues" value={colleagues.map((c) => `${c.name} (${c.title})`).join(", ") || "—"} />
            <div className="text-[12px] text-ink-faint">{org?.kind} · {org?.city}. You only see families in this organisation that are assigned to you.</div>
          </div>
        </Card>
        <Card>
          <CardHeader title="Caseload" icon={<Users className="h-5 w-5 text-ink-faint" />} />
          <div className="space-y-3 p-5 text-[13px]">
            <Row icon={<Users />} label="Families assigned" value={`${fams.length} (typical caseload ~8)`} />
            <Row icon={<Users />} label="Programs" value={`${fams.filter((f) => f.programId === "intensive").length} Intensive · ${fams.filter((f) => f.programId === "foundations").length} Foundations`} />
            <Button asChild variant="outline" size="sm"><Link to="/practitioner/insights"><BarChart3 /> Open Program insights</Link></Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-ink-faint [&_svg]:h-4 [&_svg]:w-4">{icon}</span>
      <span className="w-32 shrink-0 text-ink-faint">{label}</span>
      <span className="font-medium text-ink">{value}</span>
    </div>
  );
}
