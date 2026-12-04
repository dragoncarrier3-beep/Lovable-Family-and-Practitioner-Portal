import * as React from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Baby, Bell, Download, FileLock2, KeyRound, LogOut, Mail, MonitorSmartphone, ShieldCheck, Smartphone, Trash2, UserRound } from "lucide-react";
import { setNotifyPref } from "@/store/actions";
import { familyCalendar, orderedAreas, programOf, userName } from "@/store/selectors";
import { fmtDateLong } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Card, Segmented } from "@/components/ui/misc";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { AreaChip, PageHeader } from "@/components/domain";
import { useParent } from "./shared";

const TWO_FA: Record<string, string> = { app: "Authenticator app", sms: "SMS code", email: "Email code", pending: "Not set up yet" };

export function AccountPage() {
  const { s, user, family } = useParent();
  const prog = programOf(s, family);
  const cal = familyCalendar(family);
  const coach = userName(s, family.practitionerIds[0]);
  const [pw, setPw] = React.useState(false);
  const [del, setDel] = React.useState(false);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Account" title="Login details & family" subtitle="Your sign-in, family details and privacy choices." />
      <div className="space-y-4">
        <Section icon={UserRound} title="Login details">
          <Row label="Email" value={user.email} hint="Fictional demo address" />
          <Row label="Password" value="••••••••••" action={<Button size="sm" variant="outline" onClick={() => setPw(true)}><KeyRound /> Change</Button>} />
          <Row
            label="Two-factor sign-in"
            value={<span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#0B8A6B]" /> On · {TWO_FA[user.twoFactor]}</span>}
            hint="Required for every PLECS account. Email or SMS codes are a backup if you can't use an app."
            action={<Button asChild size="sm" variant="ghost"><Link to="/signin">Preview sign-in</Link></Button>}
          />
          <Row
            label="Active sessions"
            value={<span className="inline-flex items-center gap-1.5"><Smartphone className="h-4 w-4 text-ink-faint" /> This phone · <MonitorSmartphone className="h-4 w-4 text-ink-faint" /> 1 other</span>}
            hint="You'll be signed out automatically after 30 minutes without activity."
            action={<Button size="sm" variant="ghost" onClick={() => toast.success("Other sessions signed out (simulated)")}>Sign out others</Button>}
          />
        </Section>

        <Section icon={Baby} title="Family details">
          <Row label="Child" value={`${family.childFirstName} · ${family.childAge} years · ${family.schoolYear}`} hint="First names only. We never store surnames, dates of birth, school names or addresses." />
          <Row label="Parent" value={user.name} />
          <Row label="Program" value={`${prog.name} · Round ${cal.round} · Week ${cal.week} of 52`} />
          <div className="py-3">
            <div className="mb-2 text-[13px] text-ink-faint">Goal areas · managed by {coach}</div>
            <div className="flex flex-wrap gap-1.5">{orderedAreas(family).map((a) => <AreaChip key={a} area={a} />)}</div>
          </div>
        </Section>

        <Section icon={Bell} title="Notifications">
          <div className="flex flex-col gap-3 py-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[14px] font-medium text-ink">How often should we email you?</div>
              <div className="text-[12px] text-ink-faint">Emails only ever say “You have something new in your PLECS portal” — never private details.</div>
            </div>
            <Segmented
              value={user.notifyPref ?? "instant"}
              onChange={(v) => {
                setNotifyPref(user.id, v);
                toast.success(v === "instant" ? "You'll hear from us straight away" : "You'll get one daily summary");
              }}
              options={[{ value: "instant", label: "Straight away" }, { value: "daily", label: "Daily summary" }]}
            />
          </div>
        </Section>

        <Section icon={FileLock2} title="Privacy & consent">
          <Row label="Consent to collect health information" value={`Agreed ${fmtDateLong(family.consentAt)}`} hint="Plain-language consent, stored with the date and version you agreed to." action={<a href="#privacy" onClick={(e) => { e.preventDefault(); toast("PLECS privacy policy", { description: "Links to the PLECS privacy policy in production." }); }} className="text-[13px] font-medium text-[#8A1DB3] hover:underline">Privacy policy</a>} />
          <div className="flex flex-wrap gap-2 py-3">
            <Button variant="outline" onClick={() => toast.success("Export requested (simulated)", { description: "Your family's portal data will be emailed as a secure download link." })}><Download /> Export my data</Button>
            <Button variant="ghost" onClick={() => setDel(true)}><Trash2 /> Request deletion</Button>
          </div>
        </Section>

        <Button asChild variant="outline" size="lg" className="w-full"><Link to="/"><LogOut /> Sign out</Link></Button>
      </div>

      <Dialog open={pw} onOpenChange={setPw}>
        <DialogContent>
          <DialogHeader title="Change password" description="Preview only — nothing is changed in this demo." />
          <DialogBody className="space-y-3">
            <Field label="Current password"><Input type="password" placeholder="••••••••" /></Field>
            <Field label="New password" hint="At least 12 characters."><Input type="password" placeholder="••••••••••••" /></Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPw(false)}>Cancel</Button>
            <Button onClick={() => { setPw(false); toast.success("Password updated (simulated)", { description: "You'll confirm with your two-factor code in production." }); }}>Update password</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={del} onOpenChange={setDel}>
        <DialogContent>
          <DialogHeader title="Request deletion of your data?" description="PLECS will contact you to confirm. Records are archived or deleted under PLECS's retention rule." />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDel(false)}>Cancel</Button>
            <Button onClick={() => { setDel(false); toast.success("Request sent (simulated)", { description: "Nothing has been deleted in this demo." }); }}>Send request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof Mail; title: string; children: React.ReactNode }) {
  return (
    <Card className="px-5 pb-2 pt-5">
      <div className="mb-1 flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-purple/10 text-[#8A1DB3]"><Icon className="h-4 w-4" /></span>
        <h2 className="font-sans text-[16px] font-semibold text-ink">{title}</h2>
      </div>
      <div className="divide-y divide-black/[0.04]">{children}</div>
    </Card>
  );
}

function Row({ label, value, hint, action }: { label: string; value: React.ReactNode; hint?: string; action?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between")}>
      <div className="min-w-0">
        <div className="text-[13px] text-ink-faint">{label}</div>
        <div className="text-[14.5px] font-medium text-ink">{value}</div>
        {hint && <div className="mt-0.5 text-[12px] text-ink-faint">{hint}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
