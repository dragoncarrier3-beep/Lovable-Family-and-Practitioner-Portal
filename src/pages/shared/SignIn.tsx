import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, Clock, Eye, EyeOff, KeyRound, Lock, Mail, MessageSquare, ShieldCheck, Smartphone, UserRound, X,
} from "lucide-react";
import { DemoNote, useSwitchPersona } from "@/components/DemoBar";
import { Logo } from "@/components/domain";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/misc";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogBody } from "@/components/ui/dialog";
import { fmtDateTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

type Flow = "signin" | "create";
type Step = "creds" | "mfa" | "register" | "consent" | "mfa-setup" | "done";

export function SignInPreview() {
  const [flow, setFlow] = React.useState<Flow>("signin");
  const [step, setStep] = React.useState<Step>("creds");
  const [timeoutOpen, setTimeoutOpen] = React.useState(false);

  const changeFlow = (f: Flow) => {
    setFlow(f);
    setStep(f === "signin" ? "creds" : "register");
  };

  const stepsFor: Record<Flow, Step[]> = { signin: ["creds", "mfa", "consent", "done"], create: ["register", "consent", "mfa-setup", "done"] };
  const order = stepsFor[flow];
  const idx = order.indexOf(step);

  return (
    <div className="relative min-h-[calc(100dvh-40px)] bg-background px-4 pb-16 pt-8 sm:pt-12">
      <div className="pointer-events-none absolute inset-0 bg-dots opacity-50 [mask-image:radial-gradient(ellipse_at_top,black,transparent_65%)]" />
      <div className="relative mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/"><Logo /></Link>
          <Link to="/" className="inline-flex items-center gap-1 text-[13px] text-ink-soft hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" /> Demo home</Link>
        </div>

        <DemoNote className="mb-4">
          <b>Simulated authentication preview.</b> Any email, password and 6-digit code works. Nothing is sent or stored — production uses Lovable Cloud auth with enforced two-factor.
        </DemoNote>

        <div className="mb-4 flex justify-center">
          <Segmented<Flow> value={flow} onChange={changeFlow} options={[{ value: "signin", label: "Sign in" }, { value: "create", label: "Create account" }]} />
        </div>

        <div className="card overflow-hidden">
          <div className="flex gap-1.5 px-6 pt-5">
            {order.map((s, i) => (
              <div key={s} className={cn("h-1 flex-1 rounded-full transition-colors", i <= idx ? "bg-brand-purple" : "bg-black/[0.06]")} />
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={`${flow}-${step}`} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }} className="p-6 sm:p-7">
              {step === "creds" && <Credentials onNext={() => setStep("mfa")} />}
              {step === "mfa" && <TwoFactor onBack={() => setStep("creds")} onNext={() => setStep("consent")} />}
              {step === "register" && <Register onNext={() => setStep("consent")} />}
              {step === "consent" && <Consent onNext={() => setStep(flow === "signin" ? "done" : "mfa-setup")} />}
              {step === "mfa-setup" && <MfaSetup onNext={() => setStep("done")} />}
              {step === "done" && <Done flow={flow} />}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-5 flex flex-col items-center gap-2 text-center">
          <Button variant="outline" size="sm" onClick={() => setTimeoutOpen(true)}><Clock /> Preview session timeout</Button>
          <p className="max-w-xs text-[12px] text-ink-faint">Practitioners are signed out after 15 minutes of inactivity; parents after 60 minutes.</p>
        </div>
      </div>
      <TimeoutDialog open={timeoutOpen} onOpenChange={setTimeoutOpen} />
    </div>
  );
}

function Heading({ icon, title, body }: { icon: React.ReactNode; title: string; body?: React.ReactNode }) {
  return (
    <div className="mb-5">
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-brand-purple/10 text-[#8A1DB3] [&_svg]:h-5 [&_svg]:w-5">{icon}</div>
      <h1 className="font-display text-[24px] leading-tight text-ink">{title}</h1>
      {body && <p className="mt-1.5 text-[14px] text-ink-soft">{body}</p>}
    </div>
  );
}

function PasswordInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [show, setShow] = React.useState(false);
  return (
    <div className="relative">
      <Input type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} placeholder="••••••••" autoComplete="off" className="pr-11" />
      <button type="button" onClick={() => setShow((x) => !x)} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-ink-faint hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function Credentials({ onNext }: { onNext: () => void }) {
  const [email, setEmail] = React.useState("sarah@example.test");
  const [pw, setPw] = React.useState("demo-password");
  return (
    <form onSubmit={(e) => { e.preventDefault(); onNext(); }}>
      <Heading icon={<Lock />} title="Welcome back" body="Sign in to your PLECS portal." />
      <div className="space-y-4">
        <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" /></Field>
        <Field label="Password"><PasswordInput value={pw} onChange={setPw} /></Field>
      </div>
      <div className="mt-2 text-right"><button type="button" className="text-[12px] font-medium text-[#8A1DB3] hover:underline">Forgot password?</button></div>
      <Button type="submit" size="lg" className="mt-5 w-full" disabled={!email || !pw}>Continue <ArrowRight /></Button>
    </form>
  );
}

function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");
  const set = (i: number, d: string) => {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join("").slice(0, 6));
  };
  return (
    <div className="flex justify-between gap-2" onPaste={(e) => {
      const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
      if (t) {
        e.preventDefault();
        onChange(t);
        refs.current[Math.min(5, t.length)]?.focus();
      }
    }}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={d}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "").slice(-1);
            set(i, v);
            if (v && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i] && i > 0) refs.current[i - 1]?.focus();
          }}
          className="h-14 w-full min-w-0 rounded-xl border border-input bg-white text-center font-display text-2xl text-ink transition focus:border-brand-purple/50 focus:outline-none focus:ring-4 focus:ring-brand-purple/10"
        />
      ))}
    </div>
  );
}

function TwoFactor({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const [code, setCode] = React.useState("");
  const [method, setMethod] = React.useState<"app" | "sms" | "email">("app");
  const [fallbackOpen, setFallbackOpen] = React.useState(false);
  const label = method === "app" ? "Enter the 6-digit code from your authenticator app." : method === "sms" ? "We've sent a code by SMS to your mobile ending in ••82." : "We've sent a code to s•••@example.test.";
  return (
    <form onSubmit={(e) => { e.preventDefault(); onNext(); }}>
      <Heading icon={method === "app" ? <Smartphone /> : method === "sms" ? <MessageSquare /> : <Mail />} title="Two-step check" body={label} />
      <CodeInput value={code} onChange={setCode} />
      <Button type="submit" size="lg" className="mt-5 w-full" disabled={code.length < 6}>Verify <ArrowRight /></Button>
      <div className="mt-4 rounded-xl bg-brand-sand/60 p-3">
        {!fallbackOpen ? (
          <button type="button" onClick={() => setFallbackOpen(true)} className="w-full text-center text-[13px] font-medium text-[#8A1DB3]">Use SMS or email code instead</button>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {(["app", "sms", "email"] as const).map((m) => (
              <button key={m} type="button" onClick={() => { setMethod(m); setCode(""); }}
                className={cn("rounded-lg px-2 py-2 text-[12px] font-medium transition", method === m ? "bg-white text-ink shadow-soft" : "text-ink-soft hover:text-ink")}>
                {m === "app" ? "Authenticator" : m === "sms" ? "SMS code" : "Email code"}
              </button>
            ))}
          </div>
        )}
        <p className="mt-2 text-center text-[11px] text-ink-faint">SMS and email codes are a fallback for parents who can't use an authenticator app.</p>
      </div>
      <button type="button" onClick={onBack} className="mt-4 inline-flex items-center gap-1 text-[13px] text-ink-soft hover:text-ink"><ArrowLeft className="h-3.5 w-3.5" /> Back</button>
    </form>
  );
}

function Register({ onNext }: { onNext: () => void }) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [pw, setPw] = React.useState("");
  const strong = pw.length >= 10;
  return (
    <form onSubmit={(e) => { e.preventDefault(); onNext(); }}>
      <Heading icon={<UserRound />} title="Create your family account" body="It takes about two minutes." />
      <div className="space-y-4">
        <Field label="Your first name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sarah" autoComplete="off" /></Field>
        <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="off" /></Field>
        <Field label="Password" hint={<span className={strong ? "text-[#0B8A6B]" : undefined}>{strong ? "✓ Looks good" : "At least 10 characters"}</span>}>
          <PasswordInput value={pw} onChange={setPw} />
        </Field>
      </div>
      <div className="mt-5 flex gap-2.5 rounded-xl border border-brand-teal/30 bg-[#E3FAF3]/60 p-3 text-[12.5px] leading-relaxed text-[#0B6E56]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          <b>Every new sign-up becomes a parent.</b> There is no role choice here. Practitioner and admin roles can only be granted by an admin, enforced in the database.
        </span>
      </div>
      <Button type="submit" size="lg" className="mt-5 w-full" disabled={!name || !email || !strong}>Continue <ArrowRight /></Button>
    </form>
  );
}

function Consent({ onNext }: { onNext: () => void }) {
  const [agree, setAgree] = React.useState(false);
  const [now] = React.useState(() => new Date());
  return (
    <div>
      <Heading icon={<ShieldCheck />} title="Your family's privacy" body="Before we start, here's what the portal keeps — in plain words." />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-[#E3FAF3]/60 p-3.5">
          <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-[#0B8A6B]">We keep</div>
          <ul className="space-y-1.5 text-[13px] text-ink-soft">
            {["Your child's first name and age or school year", "Goals, ratings and weekly forms", "Progress and points"].map((x) => (
              <li key={x} className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B8A6B]" />{x}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl bg-brand-sand/70 p-3.5">
          <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-ink-faint">We never keep</div>
          <ul className="space-y-1.5 text-[13px] text-ink-soft">
            {["Surnames, birth dates, addresses or school names", "Reports, blood tests or consult notes", "Photos or videos of your child"].map((x) => (
              <li key={x} className="flex gap-2"><X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" />{x}</li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-4 text-[13px] leading-relaxed text-ink-soft">
        Goal ratings about sleep, eating and feelings are health-related information. We use them only to support your child's PLECS program, and only your family and your assigned practitioners can see them.
      </p>
      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-black/10 p-3.5 transition hover:border-black/20">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#B935E6]" />
        <span className="text-[13.5px] text-ink">
          I agree to PLECS collecting and using this information as described, and I've read the{" "}
          <a href="https://plecslearning.com.au" target="_blank" rel="noreferrer" className="font-medium text-[#8A1DB3] underline-offset-2 hover:underline">PLECS privacy policy</a>.
        </span>
      </label>
      <div className="mt-2 text-[11px] text-ink-faint">We'll store: consent v1.0 · {fmtDateTime(now)} · this account</div>
      <Button size="lg" className="mt-5 w-full" disabled={!agree} onClick={onNext}>I agree <ArrowRight /></Button>
    </div>
  );
}

function QrPattern() {
  // deterministic pseudo-QR made of squares (placeholder, not a real code)
  const cells = 21;
  const on = (x: number, y: number) => {
    const finder = (cx: number, cy: number) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7;
    if (finder(0, 0) || finder(14, 0) || finder(0, 14)) {
      const lx = x >= 14 ? x - 14 : x, ly = y >= 14 ? y - 14 : y;
      return lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4);
    }
    return ((x * 7 + y * 13 + x * y) % 5) < 2;
  };
  return (
    <svg viewBox={`0 0 ${cells} ${cells}`} className="h-36 w-36" shapeRendering="crispEdges" aria-label="Placeholder QR pattern">
      <rect width={cells} height={cells} fill="#fff" />
      {Array.from({ length: cells * cells }, (_, i) => {
        const x = i % cells, y = Math.floor(i / cells);
        return on(x, y) ? <rect key={i} x={x} y={y} width="1" height="1" fill="#1D1D1B" /> : null;
      })}
    </svg>
  );
}

function MfaSetup({ onNext }: { onNext: () => void }) {
  const [code, setCode] = React.useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); onNext(); }}>
      <Heading icon={<KeyRound />} title="Set up two-step sign-in" body="Scan this with an authenticator app (like Google or Microsoft Authenticator), then enter the code it shows." />
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-brand-cream p-4 sm:flex-row sm:items-center">
        <div className="rounded-xl bg-white p-2 shadow-soft"><QrPattern /></div>
        <div className="text-center sm:text-left">
          <div className="text-[12px] text-ink-faint">Can't scan? Enter this key:</div>
          <div className="mt-1 font-mono text-[13px] tracking-wider text-ink">DEMO 7K3Q PL3C S2FA</div>
          <div className="mt-2 text-[11px] text-ink-faint">Placeholder pattern — not a real code.</div>
        </div>
      </div>
      <div className="mt-5"><CodeInput value={code} onChange={setCode} /></div>
      <Button type="submit" size="lg" className="mt-5 w-full" disabled={code.length < 6}>Turn on two-step sign-in <ArrowRight /></Button>
      <button type="button" onClick={onNext} className="mt-3 w-full text-center text-[12px] text-ink-faint hover:text-ink">I can't use an app — send me SMS or email codes instead</button>
    </form>
  );
}

function Done({ flow }: { flow: Flow }) {
  const switchTo = useSwitchPersona();
  return (
    <div className="py-2 text-center">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-[#E3FAF3] text-[#0B8A6B]">
        <CheckCircle2 className="h-8 w-8" />
      </motion.div>
      <h1 className="font-display text-[26px]">{flow === "signin" ? "You're signed in" : "Welcome to PLECS!"}</h1>
      <p className="mx-auto mt-2 max-w-xs text-[14px] text-ink-soft">
        {flow === "signin" ? "Two-step sign-in verified. Your portal is ready." : "Your parent account is ready. Next, your Get Started checklist walks you through the first weeks."}
      </p>
      <Button size="lg" variant="brand" className="mt-6 w-full" onClick={() => switchTo("u-sarah", flow === "signin" ? "/parent" : "/parent/get-started")}>
        {flow === "signin" ? "Open my portal" : "Start Get Started"} <ArrowRight />
      </Button>
      <p className="mt-3 text-[11px] text-ink-faint">Demo: opens the sample parent account (Sarah).</p>
    </div>
  );
}

function TimeoutDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const nav = useNavigate();
  const [left, setLeft] = React.useState(60);
  React.useEffect(() => {
    if (!open) return;
    setLeft(60);
    const t = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(t);
  }, [open]);
  const expired = left === 0;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader
          icon={<span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-yellow/20 text-[#8A6200]"><Clock className="h-5 w-5" /></span>}
          title={expired ? "You've been signed out" : "Still there?"}
          description={expired ? "For your family's privacy, we sign you out after a while without activity." : "For your family's privacy, we'll sign you out soon because the portal has been idle."}
        />
        <DialogBody>
          {!expired ? (
            <div className="flex items-center gap-4 rounded-2xl bg-brand-cream p-4">
              <div className="font-display text-4xl tabular-nums text-ink">0:{String(left).padStart(2, "0")}</div>
              <div className="text-[13px] text-ink-soft">until you're signed out. Anything you've saved stays safe.</div>
            </div>
          ) : (
            <div className="rounded-2xl bg-brand-cream p-4 text-[13px] text-ink-soft">Sign in again with your password and two-step code to carry on.</div>
          )}
          <p className="mt-3 text-[12px] text-ink-faint">Practitioners: 15 minutes idle · Parents: 60 minutes idle (shortened to 60 seconds for this preview).</p>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => { onOpenChange(false); nav("/"); }}>Sign out</Button>
          <Button onClick={() => (expired ? onOpenChange(false) : setLeft(60))}>{expired ? "Sign in again" : "Stay signed in"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
