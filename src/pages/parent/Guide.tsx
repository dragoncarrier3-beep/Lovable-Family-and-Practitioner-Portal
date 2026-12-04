import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  Apple, ArrowRight, BookOpen, CalendarPlus, ClipboardCheck, ExternalLink, GraduationCap, Megaphone, MessagesSquare, Radio, Sparkles, Users, Video,
} from "lucide-react";
import { ROUNDS } from "@/lib/dates";
import { familyCalendar, userName } from "@/store/selectors";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/misc";
import { PageHeader, SampleTag } from "@/components/domain";
import { COURSES_URL } from "@/components/Layouts";
import { useParent } from "./shared";

const ROUND_COLORS = ["#E62291", "#B935E6", "#3B54F4", "#0B8A6B"];

export function ParentGuide() {
  const { s, family } = useParent();
  const cal = familyCalendar(family);
  const notices = s.notices.filter((n) => n.active);
  const coach = userName(s, family.practitionerIds[0]);
  const sim = (what: string) => toast.success(`${what} (simulated)`, { description: "Links to the real PLECS booking and group pages in production." });
  const radio = s.resources.filter((r) => r.kind === "Radio talk" || r.kind === "Video").slice(0, 4);

  return (
    <div>
      <PageHeader eyebrow="Get Started & Parent Guide" title="Parent Guide" subtitle="Everything you might want to come back to, all in one place." actions={<Button asChild variant="outline"><Link to="/parent/get-started">Get Started checklist</Link></Button>} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Section icon={Megaphone} color="#9A6E00" title="Important notices">
          {notices.length === 0 ? <p className="text-[13px] text-ink-faint">No notices right now.</p> : notices.map((n) => (
            <div key={n.id} className="rounded-xl bg-brand-cream px-4 py-3">
              <div className="text-[14px] font-semibold text-ink">{n.title}</div>
              <div className="text-[13px] text-ink-soft">{n.body}</div>
            </div>
          ))}
        </Section>

        <Section icon={Sparkles} color="#B935E6" title="Program overview" sub="What's ahead across the four Rounds">
          <ol className="space-y-2.5">
            {ROUNDS.map((r, i) => {
              const now = cal.week >= r.from && cal.week <= r.to;
              return (
                <li key={r.n} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5", now ? "bg-brand-purple/[0.06]" : "")}>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full font-display text-white" style={{ background: ROUND_COLORS[i] }}>{r.n}</span>
                  <div className="flex-1">
                    <div className="text-[14px] font-semibold text-ink">{r.name} · weeks {r.from}–{r.to}</div>
                    <div className="text-[12px] text-ink-soft">{r.theme} · goal reviews every six weeks</div>
                  </div>
                  {now && <span className="chip bg-white text-ink">You're here</span>}
                </li>
              );
            })}
          </ol>
        </Section>

        <Section icon={CalendarPlus} color="#E62291" title="Booking links">
          <div className="grid gap-2 sm:grid-cols-2">
            <Button variant="outline" className="h-auto justify-start py-3" onClick={() => sim("Parent consult booking opened")}>
              <Users className="text-brand-purple" /> <span className="text-left"><b className="block font-semibold">Parent consults</b><span className="text-[12px] text-ink-faint">with {coach}</span></span>
            </Button>
            {family.enabledAreas.includes("nutrition") && (
              <Button variant="outline" className="h-auto justify-start py-3" onClick={() => sim("Nutrition consult booking opened")}>
                <Apple className="text-[#0B8A6B]" /> <span className="text-left"><b className="block font-semibold">Nutrition consults</b><span className="text-[12px] text-ink-faint">with your nutrition practitioner</span></span>
              </Button>
            )}
          </div>
        </Section>

        <Section icon={ClipboardCheck} color="#0B8A6B" title="Weekly forms" sub="Two short forms each week">
          <div className="space-y-2.5 text-[13px] text-ink-soft">
            <p><b className="text-ink">Weekly check-in</b> — how the week went, which goals you practised, a win and a struggle. About 5 minutes.</p>
            <p><b className="text-ink">Weekly learnings</b> — what you learned from this week's video or training, and one thing you'll try.</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button asChild size="sm" variant="soft"><Link to="/parent/checkin">Weekly check-in <ArrowRight /></Link></Button>
              <Button asChild size="sm" variant="soft"><Link to="/parent/learnings">Weekly learnings <ArrowRight /></Link></Button>
            </div>
          </div>
        </Section>

        <Section icon={Radio} color="#3B54F4" title="Resources" sub="Nat's radio talks, videos and more" action={<SampleTag>Sample</SampleTag>}>
          <ul className="space-y-1.5">
            {radio.map((r) => (
              <li key={r.id} className="flex items-center gap-2 text-[13px]">
                {r.kind === "Video" ? <Video className="h-4 w-4 text-ink-faint" /> : <Radio className="h-4 w-4 text-ink-faint" />}
                <span className="flex-1 text-ink">{r.title}</span>
                <span className="text-ink-faint">{r.minutes} min</span>
              </li>
            ))}
          </ul>
          <Button asChild size="sm" variant="link" className="mt-2"><Link to="/parent/learn">See everything in Learn <ArrowRight /></Link></Button>
        </Section>

        <Section icon={MessagesSquare} color="#8A1DB3" title="Group calls" sub="Connect with other PLECS families">
          <div className="rounded-xl bg-brand-cream px-4 py-3 text-[13px]">
            <div className="font-semibold text-ink">Fortnightly parent group call</div>
            <div className="text-ink-soft">Tuesdays · 7:30pm (Perth time) · 45 minutes · recordings go to My courses</div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => sim("Group call joining link opened")}><Video /> Join the call</Button>
            <Button size="sm" variant="outline" onClick={() => sim("Group chat opened")}><MessagesSquare /> Group chat</Button>
          </div>
        </Section>

        <Section icon={GraduationCap} color="#2238C8" title="Courses & the Learning Library" className="lg:col-span-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <p className="flex-1 text-[13px] text-ink-soft">
              Group call recordings, courses and the PLECS Learning Library live on the PLECS Learning website. Relevant goals and Get Started steps link straight to the right course or video.
              <span className="mt-1 block text-[12px] text-ink-faint">Single sign-on and showing course progress here are not part of this demo — they're quoted separately.</span>
            </p>
            <Button asChild variant="brand"><a href={COURSES_URL} target="_blank" rel="noreferrer"><BookOpen /> My courses <ExternalLink /></a></Button>
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({ icon: Icon, color, title, sub, children, action, className }: { icon: typeof Megaphone; color: string; title: string; sub?: string; children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <Card className={cn("p-5", className)}>
      <div className="mb-4 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl" style={{ background: `${color}14`, color }}><Icon className="h-5 w-5" /></span>
        <div className="flex-1">
          <h2 className="font-sans text-[16px] font-semibold text-ink">{title}</h2>
          {sub && <div className="text-[12px] text-ink-faint">{sub}</div>}
        </div>
        {action}
      </div>
      <div className="space-y-2">{children}</div>
    </Card>
  );
}
