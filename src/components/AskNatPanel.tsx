import * as React from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { ArrowRight, ArrowUp, HeartHandshake, LifeBuoy, MessageCircleHeart, Phone, ShieldAlert, Sparkles } from "lucide-react";
import { askNat, SUGGESTED_QUESTIONS, type NatReply } from "@/lib/askNat";
import { logAskNat, messagePractitioner } from "@/store/actions";
import { useCurrentUser, useDemo } from "@/store/store";
import { familyById, userName } from "@/store/selectors";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { PrivacyNote, SampleTag } from "./domain";

interface Msg { id: string; from: "me" | "nat"; text?: string; reply?: NatReply; typing?: boolean }

function md(text: string) {
  // tiny markdown: **bold** and *italic*
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, i) =>
    part.startsWith("**") ? <b key={i} className="font-semibold text-ink">{part.slice(2, -2)}</b> : part.startsWith("*") ? <i key={i}>{part.slice(1, -1)}</i> : part,
  );
}

export function AskNatPanel({ familyId, goalId, compact, onNavigate }: { familyId: string; goalId?: string; compact?: boolean; onNavigate?: () => void }) {
  const s = useDemo();
  const user = useCurrentUser();
  const nav = useNavigate();
  const fam = familyById(s, familyId)!;
  const coach = userName(s, fam.practitionerIds[0]);
  const [input, setInput] = React.useState("");
  const [msgs, setMsgs] = React.useState<Msg[]>([
    { id: "hello", from: "nat", text: `Hi ${user.name}! I can help with questions about your portal, goals and PLECS routines. What's on your mind?` },
  ]);
  const scroller = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  const send = (q: string) => {
    const text = q.trim();
    if (!text) return;
    setInput("");
    const reply = askNat(text);
    const tid = `t${Date.now()}`;
    setMsgs((m) => [...m, { id: `q${Date.now()}`, from: "me", text }, { id: tid, from: "nat", typing: true }]);
    logAskNat(familyId, text, reply.kind === "answer" ? reply.answer.id : null, reply.kind === "urgent", goalId);
    setTimeout(() => setMsgs((m) => m.map((x) => (x.id === tid ? { id: tid, from: "nat", reply } : x))), reply.kind === "urgent" ? 500 : 900 + Math.random() * 500);
  };

  const go = (to: string) => {
    onNavigate?.();
    nav(to);
  };

  const contact = () => {
    messagePractitioner(familyId, user.id, "From Ask Nat");
    toast.success(`Message sent to ${coach}`, { description: "Simulated in this demo — they'll see it in their notifications." });
  };

  return (
    <div className={cn("flex h-full flex-col", !compact && "card overflow-hidden")}>
      <div className="flex items-center gap-3 border-b border-black/5 bg-white px-5 py-4">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-pink to-brand-purple text-white shadow-sm">
          <MessageCircleHeart className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-display text-lg leading-tight">Ask Nat</div>
          <div className="text-xs text-ink-faint">Answers from PLECS guides · never medical advice</div>
        </div>
        <SampleTag>Demo answers</SampleTag>
      </div>

      <div ref={scroller} className={cn("flex-1 space-y-3 overflow-y-auto bg-brand-cream/60 px-4 py-5 scrollbar-thin", compact ? "min-h-0" : "h-[460px]")}>
        <AnimatePresence initial={false}>
          {msgs.map((m) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("flex", m.from === "me" ? "justify-end" : "justify-start")}>
              {m.from === "me" ? (
                <div className="max-w-[85%] rounded-2xl rounded-br-md bg-brand-dark px-4 py-2.5 text-[14px] text-white">{m.text}</div>
              ) : m.typing ? (
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3.5 shadow-soft" aria-label="Nat is typing">
                  {[0, 1, 2].map((i) => (
                    <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-brand-purple/60" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }} />
                  ))}
                </div>
              ) : (
                <div className="max-w-[92%] rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[14px] leading-relaxed text-ink-soft shadow-soft">
                  {m.text && <p>{m.text}</p>}
                  {m.reply && <ReplyBody reply={m.reply} coach={coach} onGo={go} onContact={contact} />}
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="border-t border-black/5 bg-white px-4 pb-4 pt-3">
        <div className="scrollbar-none -mx-1 mb-3 flex gap-2 overflow-x-auto px-1">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button key={q} onClick={() => send(q)} className="shrink-0 rounded-full border border-black/10 bg-white px-3 py-1.5 text-[12px] text-ink-soft transition hover:border-brand-purple/30 hover:text-ink">
              {q}
            </button>
          ))}
          <button
            onClick={() => send("I'm worried my child might hurt himself")}
            className="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-brand-pink/40 bg-brand-pink/[0.04] px-3 py-1.5 text-[12px] text-[#B0136C]"
          >
            <ShieldAlert className="h-3 w-3" /> Safety escalation demo
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex items-end gap-2"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            placeholder="Ask a question…"
            className="max-h-28 min-h-[46px] flex-1 resize-none rounded-2xl border border-input bg-brand-cream/50 px-4 py-3 text-[15px] focus:border-brand-purple/40 focus:outline-none focus:ring-4 focus:ring-brand-purple/10 md:text-sm"
            aria-label="Your question"
          />
          <Button type="submit" variant="brand" size="icon" className="h-[46px] w-[46px] rounded-2xl" disabled={!input.trim()} aria-label="Send">
            <ArrowUp />
          </Button>
        </form>
        <PrivacyNote className="mt-2" />
      </div>
    </div>
  );
}

function StillStuck({ coach, onContact }: { coach: string; onContact: () => void }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-sand/60 px-3 py-2">
      <span className="text-[13px] font-medium text-ink">Still stuck? Message your practitioner.</span>
      <Button size="sm" variant="outline" onClick={onContact}>
        <HeartHandshake /> Message {coach}
      </Button>
    </div>
  );
}

function ReplyBody({ reply, coach, onGo, onContact }: { reply: NatReply; coach: string; onGo: (to: string) => void; onContact: () => void }) {
  if (reply.kind === "urgent") {
    return (
      <div>
        <div className="mb-2 flex items-center gap-2 font-semibold text-[#B0136C]">
          <LifeBuoy className="h-4 w-4" /> Let's get you some support straight away
        </div>
        <p>I'm not the right place for this, and I've stopped here so a real person can help. Your message has been flagged to {coach} as urgent.</p>
        <div className="mt-3 space-y-2 rounded-xl border border-brand-pink/20 bg-brand-pink/[0.04] p-3 text-[13px]">
          <div className="flex items-start gap-2"><Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B0136C]" /><span>If anyone is in immediate danger, call <b>000</b>.</span></div>
          <div className="flex items-start gap-2"><Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B0136C]" /><span>For support any time: <b>Lifeline 13 11 14</b> · <b>Parentline WA 1800 654 432</b></span></div>
        </div>
        <p className="mt-2 text-[11px] text-ink-faint">Demo: the urgent flag appears in the practitioner's Ask Nat review and notifications. No real message is sent.</p>
        <StillStuck coach={coach} onContact={onContact} />
      </div>
    );
  }
  if (reply.kind === "medical") {
    return (
      <div>
        <p>That's a really good question for your practitioner or GP — I can't give medical or diagnostic advice, and I'd hate to point you the wrong way.</p>
        <p className="mt-2">I can help with routines, goals and finding things in your portal any time.</p>
        <StillStuck coach={coach} onContact={onContact} />
      </div>
    );
  }
  if (reply.kind === "unknown") {
    return (
      <div>
        <p>I couldn't find that in the PLECS guides, and I'd rather not guess. Try one of the suggestions below, or ask {coach} directly.</p>
        <StillStuck coach={coach} onContact={onContact} />
      </div>
    );
  }
  const a = reply.answer;
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#8A1DB3]">
        <Sparkles className="h-3 w-3" /> {a.title}
      </div>
      {a.paragraphs.map((p, i) => (
        <p key={i} className={i ? "mt-2" : ""}>{md(p)}</p>
      ))}
      <div className="mt-3 flex flex-wrap gap-2">
        {a.links.map((l) => (
          <button key={l.to} onClick={() => onGo(l.to)} className="inline-flex items-center gap-1 rounded-full bg-brand-purple/10 px-3 py-1 text-[12px] font-medium text-[#8A1DB3] transition hover:bg-brand-purple/15">
            {l.label} <ArrowRight className="h-3 w-3" />
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-ink-faint">Illustrative demo answer · production answers come only from approved PLECS guide content.</p>
      <StillStuck coach={coach} onContact={onContact} />
    </div>
  );
}
