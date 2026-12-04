import * as React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Annoyed, ArrowLeft, Check, CheckCircle2, Frown, HeartHandshake, Laugh, Meh, PencilLine, Smile, type LucideIcon } from "lucide-react";
import { AREAS } from "@/lib/areas";
import { recordTiming, submitCheckIn } from "@/store/actions";
import { checkInThisWeek, familyCalendar, familyGoals, userName } from "@/store/selectors";
import { fmtDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/misc";
import { Switch } from "@/components/ui/primitives";
import { PageHeader, PrivacyNote, celebrate } from "@/components/domain";
import { useParent } from "./shared";

export const MOODS: { v: 1 | 2 | 3 | 4 | 5; label: string; icon: LucideIcon; bg: string; fg: string }[] = [
  { v: 1, label: "Really tough", icon: Frown, bg: "#F4EEE6", fg: "#55534E" },
  { v: 2, label: "A bit hard", icon: Annoyed, bg: "#FFF6DB", fg: "#8A6200" },
  { v: 3, label: "Okay", icon: Meh, bg: "#E8ECFE", fg: "#2238C8" },
  { v: 4, label: "Good", icon: Smile, bg: "#E3FAF3", fg: "#0B8A6B" },
  { v: 5, label: "Great", icon: Laugh, bg: "#F5E8FC", fg: "#8A1DB3" },
];

export function SuccessScreen({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="card mx-auto max-w-lg overflow-hidden text-center">
      <div className="relative bg-gradient-to-br from-[#E3FAF3] via-[#F5E8FC] to-[#FDEAF4] px-6 pb-8 pt-10">
        <motion.span
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}
          className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white text-[#0B8A6B] shadow-lift"
        >
          <Check className="h-10 w-10" strokeWidth={3} />
        </motion.span>
        <h1 className="mt-5 font-display text-[28px] text-ink">{title}</h1>
        <p className="mx-auto mt-2 max-w-sm text-[15px] text-ink-soft">{body}</p>
      </div>
      <div className="flex flex-col gap-2 p-5 sm:flex-row sm:justify-center">{children}</div>
    </motion.div>
  );
}

export function CheckInForm() {
  const { s, user, family } = useParent();
  const cal = familyCalendar(family);
  const existing = checkInThisWeek(s, family);
  const goals = familyGoals(s, family.id, "active");
  const coach = userName(s, family.practitionerIds[0]);
  const started = React.useRef(Date.now());
  const [editing, setEditing] = React.useState(!existing);
  const [done, setDone] = React.useState(false);
  const [mood, setMood] = React.useState<1 | 2 | 3 | 4 | 5 | null>(existing?.mood ?? null);
  const [practised, setPractised] = React.useState<string[]>(existing?.practisedGoalIds ?? []);
  const [wins, setWins] = React.useState(existing?.wins ?? "");
  const [struggles, setStruggles] = React.useState(existing?.struggles ?? "");
  const [support, setSupport] = React.useState(existing?.wantsSupport ?? false);

  if (done) {
    return (
      <SuccessScreen title={`Thank you, ${user.name}!`} body={`Your week ${cal.week} check-in is with ${coach}. ${support ? "They'll be in touch about support soon." : "Every check-in helps shape the right next steps."}`}>
        <Button asChild size="lg"><Link to="/parent">Back to this week</Link></Button>
        <Button asChild size="lg" variant="outline"><Link to="/parent/learnings">Share weekly learnings</Link></Button>
      </SuccessScreen>
    );
  }

  if (existing && !editing) {
    const m = MOODS.find((x) => x.v === existing.mood)!;
    return (
      <div className="mx-auto max-w-2xl">
        <Back />
        <PageHeader eyebrow={`Week ${cal.week}`} title="Weekly check-in" subtitle={`Sent ${fmtDateTime(existing.submittedAt)} — thank you!`} actions={<Button variant="outline" onClick={() => setEditing(true)}><PencilLine /> Update</Button>} />
        <Card className="space-y-5 p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: m.bg, color: m.fg }}><m.icon className="h-6 w-6" /></span>
            <div><div className="text-[13px] text-ink-faint">The week felt</div><div className="font-semibold text-ink">{m.label}</div></div>
          </div>
          <Summary label="Goals practised">
            <div className="flex flex-wrap gap-1.5">
              {existing.practisedGoalIds.map((id) => s.goals.find((g) => g.id === id)).filter(Boolean).map((g) => (
                <span key={g!.id} className="chip" style={{ background: AREAS[g!.area].soft, color: AREAS[g!.area].ink }}>{g!.title}</span>
              ))}
              {existing.practisedGoalIds.length === 0 && <span className="text-[13px] text-ink-faint">None selected</span>}
            </div>
          </Summary>
          <Summary label="What went well">{existing.wins || "—"}</Summary>
          <Summary label="What was challenging">{existing.struggles || "—"}</Summary>
          <Summary label="Support">{existing.wantsSupport ? `You asked ${coach} for some support.` : "No extra support requested."}</Summary>
        </Card>
      </div>
    );
  }

  const submit = () => {
    if (!mood) return;
    submitCheckIn(family.id, user.id, { mood, practisedGoalIds: practised, wins: wins.trim(), struggles: struggles.trim(), wantsSupport: support });
    recordTiming("Weekly check-in", Date.now() - started.current);
    celebrate("small");
    toast.success("Check-in sent", { description: `${coach} has been notified.` });
    setDone(true);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Back />
      <PageHeader eyebrow={`This week · week ${cal.week}`} title="Weekly check-in" subtitle="About five minutes. There are no right or wrong answers." />

      <div className="space-y-4">
        <Card className="p-5 sm:p-6">
          <Q n={1} title="How did your week go?" />
          <div className="grid grid-cols-5 gap-2" role="radiogroup">
            {MOODS.map((m) => {
              const on = mood === m.v;
              return (
                <button
                  key={m.v}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setMood(m.v)}
                  className={cn("flex flex-col items-center gap-2 rounded-2xl border-2 px-1 py-3 transition active:scale-95", on ? "shadow-soft" : "border-transparent hover:border-black/10")}
                  style={{ background: m.bg, borderColor: on ? m.fg : undefined }}
                >
                  <m.icon className={cn("h-7 w-7 transition", on && "scale-110")} style={{ color: m.fg }} />
                  <span className="text-center text-[11px] font-medium leading-tight sm:text-[12px]" style={{ color: m.fg }}>{m.label}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <Q n={2} title="Which goals did you practise?" hint="Tap all that apply." />
          <div className="flex flex-wrap gap-2">
            {goals.map((g) => {
              const on = practised.includes(g.id);
              const a = AREAS[g.area];
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPractised((p) => (on ? p.filter((x) => x !== g.id) : [...p, g.id]))}
                  className="flex items-center gap-1.5 rounded-full border px-3 py-2 text-[13px] font-medium transition active:scale-95"
                  style={on ? { background: a.soft, color: a.ink, borderColor: a.color } : { background: "#fff", color: "#55534E", borderColor: "rgba(0,0,0,.08)" }}
                >
                  {on ? <CheckCircle2 className="h-4 w-4" /> : <a.icon className="h-4 w-4" style={{ color: a.ink }} />}
                  {g.title}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <Q n={3} title="What went well?" />
          <Textarea value={wins} onChange={(e) => setWins(e.target.value)} placeholder="Big or small — e.g. “Bedtime was calmer three nights in a row.”" />
          <div className="mt-5"><Q n={4} title="What was challenging?" /></div>
          <Textarea value={struggles} onChange={(e) => setStruggles(e.target.value)} placeholder="Anything that got in the way this week." />
          <PrivacyNote className="mt-2" />
        </Card>

        <Card className="flex items-center gap-4 p-5 sm:p-6">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-pink/10 text-brand-pink"><HeartHandshake className="h-5 w-5" /></span>
          <div className="flex-1">
            <div className="text-[15px] font-semibold text-ink">Would you like some support from {coach}?</div>
            <div className="text-[13px] text-ink-soft">They'll reach out before your next call.</div>
          </div>
          <Switch checked={support} onCheckedChange={setSupport} aria-label="Request support" />
        </Card>
      </div>

      <div className="sticky bottom-20 z-10 mt-5 rounded-2xl bg-background/90 py-2 backdrop-blur lg:bottom-4">
        <Button variant="brand" size="lg" className="w-full" disabled={!mood} onClick={submit}>
          {existing ? "Update my check-in" : "Send my check-in"}
        </Button>
        {!mood && <p className="mt-2 text-center text-[12px] text-ink-faint">Choose how the week felt to continue.</p>}
      </div>
    </div>
  );
}

function Back() {
  return (
    <Link to="/parent" className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-soft hover:text-ink">
      <ArrowLeft className="h-4 w-4" /> This week
    </Link>
  );
}

export function Q({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-purple/10 text-[12px] font-semibold text-[#8A1DB3]">{n}</span>
        <h2 className="font-sans text-[16px] font-semibold text-ink">{title}</h2>
      </div>
      {hint && <p className="ml-8 mt-0.5 text-[12px] text-ink-faint">{hint}</p>}
    </div>
  );
}

function Summary({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="label-eyebrow mb-1">{label}</div>
      <div className="text-[14px] text-ink">{children}</div>
    </div>
  );
}
