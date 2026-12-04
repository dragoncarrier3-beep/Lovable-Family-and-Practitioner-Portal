import * as React from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Check, ChevronDown, Clapperboard, LogIn, Play, RotateCcw, Timer, UserRound, Users, Shield, Building2,
} from "lucide-react";
import { resetDemo, setPersona, useCurrentUser, useDemo } from "@/store/store";
import { recordTiming } from "@/store/actions";
import { Dialog, DialogContent, DialogFooter, DialogHeader, SheetContent, SheetDescription, SheetTitle } from "./ui/dialog";
import * as D from "@radix-ui/react-dialog";
import { Dropdown, DropdownContent, DropdownItem, DropdownLabel, DropdownSeparator, DropdownTrigger } from "./ui/primitives";
import { Button } from "./ui/button";
import { Avatar } from "./ui/misc";
import { cn } from "@/lib/utils";

export const PERSONAS = [
  { id: "u-sarah", label: "Sarah", role: "Parent · Intensive", detail: "Oliver, 6 · Week 14", home: "/parent", color: "#E62291", icon: UserRound },
  { id: "u-jess", label: "Jess", role: "Parent · Foundations", detail: "Mia, 5 · Week 9", home: "/parent", color: "#FFB000", icon: UserRound },
  { id: "u-emma", label: "Emma", role: "Parent coach · PLECS Perth", detail: "8 families", home: "/practitioner", color: "#B935E6", icon: Users },
  { id: "u-daniel", label: "Daniel", role: "Partner centre practitioner", detail: "Different organisation", home: "/practitioner", color: "#3B54F4", icon: Building2 },
  { id: "u-admin", label: "Program Admin", role: "Admin · all organisations", detail: "Users, content, rules", home: "/admin", color: "#1D1D1B", icon: Shield },
];

export function useSwitchPersona() {
  const nav = useNavigate();
  return React.useCallback(
    (userId: string, to?: string) => {
      setPersona(userId);
      const p = PERSONAS.find((x) => x.id === userId);
      nav(to ?? p?.home ?? "/");
    },
    [nav],
  );
}

interface Step { n: number; title: string; persona: string; to: string; tip: string }
const STEPS: Step[] = [
  { n: 1, title: "Oliver's progress at a glance", persona: "u-sarah", to: "/parent", tip: "Nine colour-coded areas, the Round 2 journey, and 'what to do this week'. Tap any area card to open its goals." },
  { n: 2, title: "Complete a Sleep activity", persona: "u-sarah", to: "/parent", tip: "Tick “Practise the bedtime routine” in This week's activities." },
  { n: 3, title: "Points and progress update instantly", persona: "u-sarah", to: "/parent", tip: "Sleep moves from 70% to 75% — calculated from the points ledger, not hard-coded." },
  { n: 4, title: "Submit the weekly check-in", persona: "u-sarah", to: "/parent/checkin", tip: "One screen, friendly choices. Note the privacy reminder beside free text." },
  { n: 5, title: "Switch to the practitioner portal", persona: "u-emma", to: "/practitioner", tip: "Emma's KPIs now show 7 check-ins received. The priority action centre is calculated live." },
  { n: 6, title: "See the new check-in", persona: "u-emma", to: "/practitioner/forms", tip: "Oliver's check-in arrives at the top, marked new." },
  { n: 7, title: "Open Oliver's family workspace", persona: "u-emma", to: "/practitioner/family/fam-oliver", tip: "Everything about one child in one place. The view itself is logged in the audit trail." },
  { n: 8, title: "Questionnaire-driven recommendations", persona: "u-emma", to: "/practitioner/family/fam-oliver?tab=questionnaires", tip: "Complete the Nutrition Level 2 questionnaire 'together on a call' (use Fill sample answers), then see the explained recommendation." },
  { n: 9, title: "Approve the goal & publish a consult action", persona: "u-emma", to: "/practitioner/family/fam-oliver?tab=planning", tip: "Approve → set the date → Publish plan. Then Consult actions → add “Practise a consistent evening routine this week.”" },
  { n: 10, title: "Back to Sarah: the new goal and task", persona: "u-sarah", to: "/parent", tip: "The consult action and new goal appear in This week straight away." },
  { n: 11, title: "Six-weekly review & graduation", persona: "u-emma", to: "/practitioner/family/fam-oliver?tab=reviews", tip: "Rate “Build a consistent evening routine” 3 or 4 → it graduates and the next goal is recommended." },
  { n: 12, title: "Ask Nat", persona: "u-sarah", to: "/parent/ask-nat", tip: "Try a suggested question, then the safety demo to show escalation." },
  { n: 13, title: "Intensive vs Foundations", persona: "u-jess", to: "/parent", tip: "Jess (Foundations) sees five areas only — no literacy, centre-only steps or specialist questionnaires." },
  { n: 14, title: "Program insights & efficiency", persona: "u-emma", to: "/practitioner/insights", tip: "Live metrics from the sample records, plus an adjustable, clearly-labelled efficiency estimate." },
];

export function DemoBar() {
  const user = useCurrentUser();
  const switchTo = useSwitchPersona();
  const nav = useNavigate();
  const [guideOpen, setGuideOpen] = React.useState(false);
  const [resetOpen, setResetOpen] = React.useState(false);
  const current = PERSONAS.find((p) => p.id === user.id) ?? PERSONAS[0];

  return (
    <div className="sticky top-0 z-40 flex h-10 items-center justify-between gap-2 bg-brand-dark px-2 text-[12px] text-white/80 sm:px-4">
      <button onClick={() => nav("/")} className="flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-white/10">
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-teal opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-teal" />
        </span>
        <span className="truncate font-medium text-white">Interactive Demo</span>
        <span className="hidden text-white/50 sm:inline">· Sample data only</span>
      </button>

      <div className="flex items-center gap-1">
        <Dropdown>
          <DropdownTrigger asChild>
            <button className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-white/10" aria-label="Switch demo persona">
              <Avatar name={current.label} color={current.color === "#1D1D1B" ? "#ffffff" : current.color} size={22} />
              <span className="hidden text-white sm:inline">{current.label}</span>
              <span className="hidden text-white/50 md:inline">· {current.role}</span>
              <ChevronDown className="h-3.5 w-3.5 text-white/60" />
            </button>
          </DropdownTrigger>
          <DropdownContent className="w-72">
            <DropdownLabel>View the portal as…</DropdownLabel>
            {PERSONAS.map((p) => (
              <DropdownItem key={p.id} onSelect={() => switchTo(p.id)}>
                <Avatar name={p.label} color={p.color} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{p.label}</div>
                  <div className="truncate text-xs text-ink-faint">{p.role} · {p.detail}</div>
                </div>
                {p.id === user.id && <Check className="h-4 w-4 text-brand-purple" />}
              </DropdownItem>
            ))}
            <DropdownSeparator />
            <DropdownItem onSelect={() => nav("/signin")}>
              <LogIn className="h-4 w-4 text-ink-faint" /> Sign-in & two-factor preview
            </DropdownItem>
          </DropdownContent>
        </Dropdown>

        <button onClick={() => setGuideOpen(true)} className="flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-white/10" aria-label="Presenter guide">
          <Clapperboard className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Presenter guide</span>
        </button>
        <button onClick={() => setResetOpen(true)} className="flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-white/10" aria-label="Reset demo">
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Reset</span>
        </button>
      </div>

      <PresenterGuide open={guideOpen} onOpenChange={setGuideOpen} />

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader title="Reset the demo?" description="This restores all sample families, goals and forms to their starting point. Anything you've changed in this browser will be cleared." />
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                resetDemo();
                sessionStorage.removeItem("plecs-guide");
                setResetOpen(false);
                switchTo("u-sarah", "/parent");
                toast.success("Demo reset", { description: "Fresh sample data is ready." });
              }}
            >
              <RotateCcw /> Reset demo data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PresenterGuide({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const switchTo = useSwitchPersona();
  const s = useDemo();
  const [done, setDone] = React.useState<number[]>(() => JSON.parse(sessionStorage.getItem("plecs-guide") ?? "[]"));
  const [startedAt, setStartedAt] = React.useState<number | null>(() => Number(sessionStorage.getItem("plecs-guide-start")) || null);
  const save = (d: number[]) => {
    setDone(d);
    sessionStorage.setItem("plecs-guide", JSON.stringify(d));
  };
  const go = (st: Step) => {
    if (st.n === 1 && !startedAt) {
      const t = Date.now();
      setStartedAt(t);
      sessionStorage.setItem("plecs-guide-start", String(t));
    }
    save([...new Set([...done, st.n])]);
    switchTo(st.persona, st.to);
    onOpenChange(false);
  };
  const finish = () => {
    if (startedAt) {
      recordTiming("Full presentation walkthrough", Date.now() - startedAt);
      toast.success("Walkthrough time recorded", { description: "Shown under Program insights → Prototype measurements." });
    }
    sessionStorage.removeItem("plecs-guide-start");
    setStartedAt(null);
    save([]);
  };
  const lastTiming = s.timings.find((t) => t.label === "Full presentation walkthrough");

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <SheetContent className="max-w-md">
        <div className="border-b border-black/5 bg-white px-6 pb-5 pt-6">
          <div className="label-eyebrow mb-1">For the presenter</div>
          <SheetTitle className="font-display text-2xl text-ink">5-minute walkthrough</SheetTitle>
          <SheetDescription className="mt-1 text-sm text-ink-soft">
            Each step switches persona and opens the right screen. Progress is kept for this browser tab.
          </SheetDescription>
          <div className="mt-4 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/5">
              <div className="h-full rounded-full bg-brand-purple transition-all" style={{ width: `${(done.length / STEPS.length) * 100}%` }} />
            </div>
            <span className="text-xs font-medium text-ink-soft">{done.length}/{STEPS.length}</span>
          </div>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4 scrollbar-thin">
          {STEPS.map((st) => {
            const p = PERSONAS.find((x) => x.id === st.persona)!;
            const isDone = done.includes(st.n);
            return (
              <button
                key={st.n}
                onClick={() => go(st)}
                className={cn("group flex w-full gap-3 rounded-2xl border bg-white p-3.5 text-left transition hover:shadow-soft", isDone ? "border-brand-teal/40" : "border-black/5")}
              >
                <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold", isDone ? "bg-[#0B8A6B] text-white" : "bg-brand-sand text-ink-soft")}>
                  {isDone ? <Check className="h-3.5 w-3.5" /> : st.n}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">{st.title}</span>
                    <Play className="h-3.5 w-3.5 shrink-0 text-ink-faint opacity-0 transition group-hover:opacity-100" />
                  </span>
                  <span className="mt-0.5 block text-[12px] leading-relaxed text-ink-soft">{st.tip}</span>
                  <span className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium" style={{ color: p.color === "#FFB000" ? "#9A6E00" : p.color }}>
                    <Avatar name={p.label} color={p.color} size={16} /> {p.label} · {p.role}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-black/5 bg-white px-5 py-4">
          <div className="flex items-center gap-1.5 text-xs text-ink-faint">
            <Timer className="h-3.5 w-3.5" />
            {startedAt ? "Timing this walkthrough…" : lastTiming ? `Last run: ${Math.round(lastTiming.ms / 60000)} min ${Math.round((lastTiming.ms % 60000) / 1000)} s` : "Timer starts at step 1"}
          </div>
          <Button size="sm" variant="outline" onClick={finish}>{startedAt ? "Finish & record time" : "Clear progress"}</Button>
        </div>
      </SheetContent>
    </D.Root>
  );
}

/** Small banner used where the demo simplifies something that production secures server-side. */
export function DemoNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start gap-2 rounded-xl border border-dashed border-brand-blue/25 bg-brand-blue/[0.04] px-3 py-2 text-[12px] text-[#2238C8]", className)}>
      <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

