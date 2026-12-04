import { BookHeart, Lock, MessageCircleQuestion, ServerCog, ShieldAlert, Stethoscope } from "lucide-react";
import { AskNatPanel } from "@/components/AskNatPanel";
import { Card } from "@/components/ui/misc";
import { PageHeader } from "@/components/domain";
import { timeAgo } from "@/lib/dates";
import { useParent } from "./shared";

const HOW = [
  { icon: BookHeart, text: "Answers only from Natalie's PLECS guides — it never searches the internet or makes things up." },
  { icon: ServerCog, text: "In the real portal it runs securely on the server, never from your phone's browser." },
  { icon: Lock, text: "No child names or health results are ever sent to it." },
  { icon: Stethoscope, text: "It never gives medical or diagnostic advice." },
  { icon: ShieldAlert, text: "Worrying messages go straight to your practitioner, with who to contact." },
];

export function AskNatPage() {
  const { s, family } = useParent();
  const recent = s.askNat.filter((a) => a.familyId === family.id).slice(0, 6);
  return (
    <div>
      <PageHeader eyebrow="Support" title="Ask Nat" subtitle="Quick, warm answers to everyday questions — before you contact your practitioner." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <AskNatPanel familyId={family.id} />
        <aside className="space-y-4">
          <Card className="p-5">
            <div className="label-eyebrow mb-3">How Ask Nat works</div>
            <ul className="space-y-3">
              {HOW.map((h) => (
                <li key={h.text} className="flex gap-3 text-[13px] text-ink-soft">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-purple/10 text-[#8A1DB3]"><h.icon className="h-4 w-4" /></span>
                  <span className="pt-1">{h.text}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 rounded-xl bg-brand-cream px-3 py-2 text-[12px] text-ink-faint">
              Demo: answers here are illustrative samples, not written by Natalie. Your practitioner can see your Ask Nat questions so they know what's tricky.
            </p>
          </Card>
          <Card className="p-5">
            <div className="label-eyebrow mb-3">Your recent questions</div>
            {recent.length === 0 ? (
              <div className="text-[13px] text-ink-faint">Nothing yet.</div>
            ) : (
              <ul className="space-y-2.5">
                {recent.map((a) => (
                  <li key={a.id} className="flex gap-2.5 text-[13px]">
                    <MessageCircleQuestion className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" />
                    <span className="min-w-0">
                      <span className="block text-ink">{a.question}</span>
                      <span className="text-[11px] text-ink-faint">{timeAgo(a.at)}{a.urgent ? " · passed to your practitioner" : ""}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
