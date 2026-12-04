import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { ArrowUpRight, BookOpen, CalendarDays, ClipboardList, GraduationCap, HeartHandshake, MessageCircleHeart, MessagesSquare, type LucideIcon } from "lucide-react";
import { messagePractitioner } from "@/store/actions";
import { openQuestionnaires, userName } from "@/store/selectors";
import { daysFrom } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Avatar, Card } from "@/components/ui/misc";
import { PageHeader } from "@/components/domain";
import { COURSES_URL } from "@/components/Layouts";
import { useParent } from "./shared";

export function SupportHub() {
  const { s, user, family } = useParent();
  const coach = userName(s, family.practitionerIds[0]);
  const feedbackCount = s.feedback.filter((f) => f.familyId === family.id).length;
  const unreplied = s.feedback.filter((f) => f.familyId === family.id && !f.parentReply).length;
  const school = s.schoolDates.filter((d) => d.familyId === family.id && daysFrom(d.at) >= 0).length;
  const qs = openQuestionnaires(s, family.id).length;

  const tiles: { to: string; title: string; body: string; icon: LucideIcon; color: string; badge?: string; external?: boolean }[] = [
    { to: "/parent/ask-nat", title: "Ask Nat", body: "Quick answers from PLECS guides, any time.", icon: MessageCircleHeart, color: "#E62291" },
    { to: "/parent/learn", title: "Learn", body: "PLECS training videos, talks and printables, in order.", icon: BookOpen, color: "#B935E6" },
    { to: "/parent/feedback", title: "Session feedback", body: "What you worked on in each session, in plain words.", icon: MessagesSquare, color: "#3B54F4", badge: unreplied ? `${unreplied} to reply` : `${feedbackCount}` },
    { to: "/parent/school", title: "School dates", body: "Upcoming visits, meetings and key dates.", icon: CalendarDays, color: "#9A6E00", badge: school ? `${school} upcoming` : undefined },
    { to: "/parent/questionnaires", title: "My questionnaires", body: "Short questionnaires that choose the next goals.", icon: ClipboardList, color: "#0B8A6B", badge: qs ? `${qs} ready` : undefined },
    { to: COURSES_URL, title: "My courses", body: "Courses, group call recordings and the Learning Library on the PLECS website.", icon: GraduationCap, color: "#2238C8", external: true },
  ];

  return (
    <div>
      <PageHeader eyebrow="Support" title="Help is always close by" subtitle="Find answers, learning and everything your practitioners share with you." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((t, i) => {
          const inner = (
            <>
              <div className="flex items-start justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-2xl" style={{ background: `${t.color}14`, color: t.color }}><t.icon className="h-5 w-5" /></span>
                {t.badge && <span className="chip bg-black/[0.04] text-ink-soft">{t.badge}</span>}
                {t.external && <ArrowUpRight className="h-4 w-4 text-ink-faint" />}
              </div>
              <div className="mt-4 text-[16px] font-semibold text-ink">{t.title}</div>
              <div className="mt-1 text-[13px] text-ink-soft">{t.body}</div>
            </>
          );
          return (
            <motion.div key={t.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              {t.external ? (
                <a href={t.to} target="_blank" rel="noreferrer" className="card card-hover block h-full p-5">{inner}</a>
              ) : (
                <Link to={t.to} className="card card-hover block h-full p-5">{inner}</Link>
              )}
            </motion.div>
          );
        })}
      </div>

      <Card className="mt-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <Avatar name={coach} color="#B935E6" size={52} />
        <div className="flex-1">
          <div className="text-[16px] font-semibold text-ink">Still stuck? Message {coach}</div>
          <div className="text-[13px] text-ink-soft">Your parent coach. They'll get a notification and reply in the portal — usually within one working day.</div>
        </div>
        <Button
          variant="brand"
          size="lg"
          onClick={() => {
            messagePractitioner(family.id, user.id, "From Support");
            toast.success(`Message sent to ${coach}`, { description: "Simulated in this demo — they'll see it in their notifications." });
          }}
        >
          <HeartHandshake /> Message {coach}
        </Button>
      </Card>
    </div>
  );
}
