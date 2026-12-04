// Ask Nat — deterministic demonstration answers.
// Production: Lovable's server-side AI answers only from approved PLECS guide content.
// These sample answers are illustrative and were not written by Natalie.

export interface NatAnswer {
  id: string;
  title: string;
  keywords: string[];
  paragraphs: string[];
  links: { label: string; to: string }[];
}

export const SUGGESTED_QUESTIONS = [
  "How do I complete my weekly check-in?",
  "Where can I find my child's activities?",
  "What happens during a six-weekly review?",
  "How can I contact my practitioner?",
  "Where are my learning resources?",
];

export const ANSWERS: NatAnswer[] = [
  {
    id: "checkin", title: "Weekly check-in",
    keywords: ["check-in", "checkin", "check in", "weekly form", "weekly check"],
    paragraphs: [
      "Your weekly check-in takes about five minutes. Tap **This week** on your home screen, then **Weekly check-in**.",
      "You'll share how the week felt, tick the goals you practised, and add a win and a struggle. There are no right or wrong answers — it simply helps your practitioner support you.",
    ],
    links: [{ label: "Open weekly check-in", to: "/parent/checkin" }],
  },
  {
    id: "activities", title: "Finding activities",
    keywords: ["activit", "find", "what to do", "tasks", "to-do", "todo"],
    paragraphs: [
      "Everything for this week is on your **Home** screen under *This week's activities*.",
      "Each goal also has its own page with suggested activities, linked videos and printables. Open **My goals** and tap any goal card.",
    ],
    links: [{ label: "Go to My goals", to: "/parent/goals" }],
  },
  {
    id: "review", title: "Six-weekly reviews",
    keywords: ["review", "six-week", "six week", "6 week", "rating", "rate"],
    paragraphs: [
      "Every six weeks you re-rate each active goal from 1 (Rarely) to 4 (Always). It's a gentle look at what's growing.",
      "When a goal holds at 3 or 4 for two reviews in a row, it graduates and the next goal comes in. Your points never go backwards — a tricky week doesn't undo your progress.",
    ],
    links: [{ label: "See my reviews", to: "/parent/goals?tab=review" }],
  },
  {
    id: "contact", title: "Contacting your practitioner",
    keywords: ["contact", "practitioner", "message", "talk to", "call", "coach", "emma"],
    paragraphs: [
      "You can message your practitioner any time with the button below, or comment on a specific goal — they'll be notified straight away.",
      "Your next coaching call is shown on your Home screen.",
    ],
    links: [{ label: "View upcoming bookings", to: "/parent" }],
  },
  {
    id: "resources", title: "Learning resources",
    keywords: ["resource", "video", "learn", "course", "training", "radio", "handout", "printable"],
    paragraphs: [
      "Your PLECS videos, handouts and printables are in **Learn**, in the order we suggest watching them.",
      "Courses and group call recordings live in **My courses** on the PLECS Learning website.",
    ],
    links: [{ label: "Open Learn", to: "/parent/learn" }],
  },
  {
    id: "sleep-routine", title: "Bedtime routines",
    keywords: ["bedtime", "sleep", "bed", "night", "wake", "routine", "tired"],
    paragraphs: [
      "Small, steady changes work best. Keep the same order every night — for example bath, pyjamas, teeth, two books, lights out — and start 10 minutes earlier if bedtime keeps drifting.",
      "Screens off an hour before bed helps the body wind down. Your Sleep goal page has a picture-chart printable you can make together.",
    ],
    links: [{ label: "Open my Sleep goals", to: "/parent/goals?area=sleep" }],
  },
  {
    id: "fussy-eating", title: "Trying new foods",
    keywords: ["vegetable", "food", "eat", "fussy", "picky", "breakfast", "lunch", "dinner", "meal"],
    paragraphs: [
      "Keep it low-pressure: put one new food on the plate next to two favourites, and let your child look, touch or smell without having to eat it.",
      "Eating together and naming what *you* enjoy about a food helps more than encouragement or rewards.",
    ],
    links: [{ label: "Open my Nutrition goals", to: "/parent/goals?area=nutrition" }],
  },
  {
    id: "feelings", title: "Big feelings",
    keywords: ["meltdown", "tantrum", "feeling", "upset", "angry", "cry", "calm", "emotion"],
    paragraphs: [
      "When feelings are big, connection comes first: get down to their level, keep your voice low and slow, and name what you see (\"You're really frustrated\").",
      "Practise calming tools when things are easy — like \"smell the flower, blow the candle\" breathing — so they're ready when needed.",
    ],
    links: [{ label: "Open Social & Emotional goals", to: "/parent/goals?area=social" }],
  },
  {
    id: "points", title: "Points and levels",
    keywords: ["point", "score", "level", "progress", "bar"],
    paragraphs: [
      "Each task you tick off and each improvement in a six-weekly rating earns points for that area. Points build towards the next level.",
      "Scores only ever count up. A \"needs a little attention\" marker just means an area could use a bit of focus — never that anything is wrong.",
    ],
    links: [{ label: "See my scores", to: "/parent/goals?tab=scores" }],
  },
];

const URGENT = [
  "hurt himself", "hurt herself", "hurt themselves", "hurt myself", "kill", "suicid", "self-harm", "self harm", "unsafe",
  "not safe", "abuse", "emergency", "can't cope", "cannot cope", "not coping", "crisis", "overdose", "unconscious",
  "not breathing", "danger", "hit me", "hits me", "violent",
];
const MEDICAL = [
  "diagnos", "adhd", "autism", "autistic", "medication", "medicine", "dose", "dosage", "supplement", "blood test",
  "prescri", "symptom", "allerg", "fever", "rash", "melatonin", "disorder",
];

export type NatReply =
  | { kind: "answer"; answer: NatAnswer }
  | { kind: "urgent" }
  | { kind: "medical" }
  | { kind: "unknown" };

export function askNat(question: string): NatReply {
  const q = question.toLowerCase();
  if (URGENT.some((k) => q.includes(k))) return { kind: "urgent" };
  if (MEDICAL.some((k) => q.includes(k))) return { kind: "medical" };
  let best: { a: NatAnswer; score: number } | null = null;
  for (const a of ANSWERS) {
    const score = a.keywords.reduce((s, k) => s + (q.includes(k) ? k.length : 0), 0);
    if (score > 0 && (!best || score > best.score)) best = { a, score };
  }
  return best ? { kind: "answer", answer: best.a } : { kind: "unknown" };
}

export const answerById = (id: string | null) => ANSWERS.find((a) => a.id === id);
