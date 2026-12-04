import * as React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Clapperboard, KeyRound, ShieldCheck, Sprout } from "lucide-react";
import { useSwitchPersona } from "@/components/DemoBar";
import { Logo } from "@/components/domain";
import { cn } from "@/lib/utils";

function ParentArt() {
  return (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden>
      <circle cx="170" cy="30" r="44" fill="#FDEAF4" />
      <circle cx="40" cy="120" r="34" fill="#FFF6DB" />
      <rect x="62" y="22" width="96" height="108" rx="18" fill="#fff" stroke="#F7BEDC" strokeWidth="2" />
      <rect x="74" y="38" width="44" height="6" rx="3" fill="#E62291" opacity=".7" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(74 ${54 + i * 17})`}>
          <rect width="72" height="7" rx="3.5" fill={["#F5E8FC", "#E3FAF3", "#FFF6DB", "#E8ECFE"][i]} />
          <rect width={[56, 44, 36, 58][i]} height="7" rx="3.5" fill={["#B935E6", "#28DFB1", "#FFC219", "#3B54F4"][i]} opacity=".85" />
        </g>
      ))}
      <path d="M176 92c8-10 22-6 22 4 0 12-22 22-22 22s-22-10-22-22c0-10 14-14 22-4z" fill="#E62291" opacity=".85" />
      <circle cx="36" cy="44" r="5" fill="#B935E6" opacity=".35" />
      <circle cx="198" cy="128" r="4" fill="#28DFB1" opacity=".6" />
    </svg>
  );
}

function PractitionerArt() {
  return (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden>
      <circle cx="40" cy="28" r="40" fill="#F5E8FC" />
      <circle cx="190" cy="118" r="38" fill="#E8ECFE" />
      <rect x="30" y="26" width="160" height="96" rx="16" fill="#fff" stroke="#E3C0F5" strokeWidth="2" />
      <rect x="44" y="40" width="40" height="30" rx="8" fill="#F5E8FC" />
      <rect x="90" y="40" width="40" height="30" rx="8" fill="#E3FAF3" />
      <rect x="136" y="40" width="40" height="30" rx="8" fill="#FFF6DB" />
      <text x="64" y="61" textAnchor="middle" fontSize="13" fontFamily="Chelsea Market" fill="#8A1DB3">8</text>
      <text x="110" y="61" textAnchor="middle" fontSize="13" fontFamily="Chelsea Market" fill="#0B8A6B">6</text>
      <text x="156" y="61" textAnchor="middle" fontSize="13" fontFamily="Chelsea Market" fill="#9A6E00">4</text>
      <polyline points="46,108 70,96 92,100 116,86 140,90 172,78" fill="none" stroke="#B935E6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {[46, 70, 92, 116, 140, 172].map((x, i) => (
        <circle key={x} cx={x} cy={[108, 96, 100, 86, 90, 78][i]} r="3" fill="#fff" stroke="#B935E6" strokeWidth="2" />
      ))}
    </svg>
  );
}

function AdminArt() {
  return (
    <svg viewBox="0 0 220 140" className="h-full w-full" aria-hidden>
      <circle cx="180" cy="34" r="40" fill="#E3FAF3" />
      <circle cx="34" cy="116" r="32" fill="#FDEAF4" />
      <rect x="86" y="16" width="48" height="30" rx="10" fill="#1D1D1B" />
      <circle cx="110" cy="31" r="6" fill="#FFC219" />
      <path d="M110 46v14M110 60H58v14M110 60h52v14M110 60v14" stroke="#C9C2B7" strokeWidth="2" fill="none" />
      {[58, 110, 162].map((x, i) => (
        <g key={x}>
          <rect x={x - 24} y="74" width="48" height="26" rx="9" fill="#fff" stroke={["#E3C0F5", "#AEEFDD", "#BFC9FB"][i]} strokeWidth="2" />
          <circle cx={x - 10} cy="87" r="5" fill={["#B935E6", "#28DFB1", "#3B54F4"][i]} opacity=".8" />
          <rect x={x - 2} y="84" width="16" height="6" rx="3" fill="#EDE7DE" />
          {[0, 1].map((j) => <circle key={j} cx={x - 8 + j * 16} cy="118" r="6" fill={["#FDEAF4", "#FFF6DB"][j]} stroke="#EDE7DE" />)}
          <path d={`M${x} 100v8M${x - 8} 112v-4h16v4`} stroke="#E4DACB" strokeWidth="1.5" fill="none" />
        </g>
      ))}
    </svg>
  );
}

const ROLES = [
  {
    persona: "u-sarah", title: "Explore Parent Portal", who: "Sarah · parent of Oliver, 6", art: ParentArt, color: "#E62291", soft: "#FDEAF4",
    body: "A warm, phone-first home for the whole family year — what to do this week, goals, progress and help.",
    bullets: ["Progress across nine areas", "Tick off this week's activities", "Weekly check-in & Ask Nat"],
  },
  {
    persona: "u-emma", title: "Explore Practitioner Portal", who: "Emma · parent coach, 8 families", art: PractitionerArt, color: "#B935E6", soft: "#F5E8FC",
    body: "A calm caseload dashboard that shows who needs support, and turns every consult into actions.",
    bullets: ["Priority action centre", "Questionnaire-driven goal planning", "Reviews, graduation & insights"],
  },
  {
    persona: "u-admin", title: "Explore Admin Portal", who: "Program admin · all organisations", art: AdminArt, color: "#0B8A6B", soft: "#E3FAF3",
    body: "Run programs, people and content without code — built for more than one organisation from day one.",
    bullets: ["Users, roles & organisations", "Goal bank & allocation rules", "Content library & audit log"],
  },
];

export function Welcome() {
  const switchTo = useSwitchPersona();
  return (
    <div className="relative min-h-[calc(100dvh-40px)] overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-dots opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <div className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-brand-pink/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-10 h-80 w-80 rounded-full bg-brand-teal/10 blur-3xl" />

      <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pt-14">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="chip border border-black/5 bg-white text-ink-soft shadow-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-teal" /> Interactive Demo · Sample Data
          </span>
        </div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mx-auto mt-12 max-w-2xl text-center sm:mt-16">
          <div className="label-eyebrow mb-3">PLECS Family & Practitioner Portal</div>
          <h1 className="font-display text-[34px] leading-[1.12] text-ink sm:text-[46px]">
            One place for every child's goals
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-ink-soft sm:text-[17px]">
            For families and the practitioners who support them — set, practise and celebrate goals together across the whole 12-month journey.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {ROLES.map((r, i) => (
            <motion.button
              key={r.persona}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 + i * 0.08 }}
              onClick={() => switchTo(r.persona)}
              className="card card-hover group flex flex-col overflow-hidden text-left"
            >
              <div className="h-40 px-6 pt-5" style={{ background: `linear-gradient(180deg, ${r.soft}, #fff)` }}>
                <r.art />
              </div>
              <div className="flex flex-1 flex-col px-6 pb-6 pt-4">
                <div className="text-[12px] font-medium" style={{ color: r.color }}>{r.who}</div>
                <div className="mt-1 font-display text-[22px] text-ink">{r.title}</div>
                <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{r.body}</p>
                <ul className="mt-4 space-y-1.5">
                  {r.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-2 text-[13px] text-ink-soft">
                      <Sprout className="h-3.5 w-3.5 shrink-0" style={{ color: r.color }} /> {b}
                    </li>
                  ))}
                </ul>
                <span className="mt-6 inline-flex items-center gap-2 text-[14px] font-semibold text-ink">
                  Open demo <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </motion.button>
          ))}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SecondaryCard onClick={() => switchTo("u-jess")} icon={<Sprout />} color="#9A6E00" title="Compare a Foundations family" body="Jess & Mia · five areas, mostly remote" />
          <SecondaryCard onClick={() => switchTo("u-daniel")} icon={<Building2 />} color="#3B54F4" title="Partner centre practitioner" body="Daniel · a separate organisation" />
          <Link to="/signin" className="card card-hover flex items-center gap-3 p-4">
            <IconTile color="#0B8A6B"><KeyRound /></IconTile>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold">Sign-in & two-factor preview</div>
              <div className="text-[12px] text-ink-faint">Parent-only sign-up, consent, 2FA</div>
            </div>
          </Link>
          <div className="card flex items-center gap-3 border-dashed p-4">
            <IconTile color="#B935E6"><Clapperboard /></IconTile>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold">Presenter guide</div>
              <div className="text-[12px] text-ink-faint">Top bar · a guided 5-minute walkthrough</div>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-3xl items-start gap-3 rounded-2xl border border-black/5 bg-white/70 px-5 py-4 text-[12.5px] leading-relaxed text-ink-soft">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0B8A6B]" />
          <p>
            Every family, child and practitioner here is fictional. This demo keeps data in your browser and filters it in the interface only — that is <b>not</b> production security.
            The real portal will use Lovable Cloud with server-enforced row-level security, admin-only roles, two-factor sign-in and an independent security check.
          </p>
        </div>
      </div>
    </div>
  );
}

function IconTile({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl [&_svg]:h-[18px] [&_svg]:w-[18px]" style={{ background: `${color}14`, color }}>
      {children}
    </span>
  );
}

function SecondaryCard({ onClick, icon, color, title, body, className }: { onClick: () => void; icon: React.ReactNode; color: string; title: string; body: string; className?: string }) {
  return (
    <button onClick={onClick} className={cn("card card-hover flex items-center gap-3 p-4 text-left", className)}>
      <IconTile color={color}>{icon}</IconTile>
      <div className="min-w-0">
        <div className="text-[14px] font-semibold">{title}</div>
        <div className="text-[12px] text-ink-faint">{body}</div>
      </div>
    </button>
  );
}
