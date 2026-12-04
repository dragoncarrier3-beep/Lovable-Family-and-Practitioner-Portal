import type { AreaId, GoalTemplate, Level, Resource, AssessmentCode } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// SAMPLE GOAL BANK — illustrative demo content only.
// The ten gateway goals follow the wording in the PLECS brief. Every other goal,
// focus area, activity and resource below is invented for the demonstration.
// The official 339-goal PLECS bank is imported from the spreadsheet in production.
// ─────────────────────────────────────────────────────────────────────────────

const CODE: Record<AreaId, string> = {
  parent: "PC", sleep: "SL", nutrition: "NU", social: "SE", motor: "MM",
  literacy: "LI", numeracy: "NM", cognition: "CG", sensory: "SN",
};

interface FocusDefaults { why: string; activities: string[]; resources: string[] }

const FOCUS: Record<string, FocusDefaults> = {
  // Parent connection
  "Self-regulation": {
    why: "Children borrow our calm. When you can notice and settle your own stress, your child learns that big feelings can be handled safely.",
    activities: ["Pause and take three slow breaths before responding", "Write down one moment this week you stayed calm", "Choose a 'reset' phrase to use when things heat up"],
    resources: ["r-calm-parent", "r-radio-connection"],
  },
  "Connection time": {
    why: "Short, warm moments of one-on-one time fill your child's connection cup, which makes cooperation and learning easier.",
    activities: ["10 minutes of child-led play with no phones", "Name one thing you loved about today at bedtime", "Let your child choose a shared activity this weekend"],
    resources: ["r-special-time", "r-radio-connection"],
  },
  "Guidance": {
    why: "Clear, calm guidance helps your child know what to expect, which lowers stress for everyone.",
    activities: ["Give one instruction at a time, then wait", "Use 'when… then…' for one daily routine", "Praise the effort, not just the result"],
    resources: ["r-calm-parent", "r-routines-printable"],
  },
  // Sleep
  "Sleep duration": {
    why: "Children aged 5–8 need 9–11 hours of sleep. Good sleep helps attention, memory, mood and learning.",
    activities: ["Count back 10 hours from wake-up to set a bedtime", "Keep a simple sleep diary for one week", "Move bedtime earlier by 10 minutes a night"],
    resources: ["r-sleep-basics", "r-sleep-diary"],
  },
  "Wind-down": {
    why: "The hour before bed tells your child's body it's time to slow down. Screens and busy play keep the brain switched on.",
    activities: ["Turn screens off one hour before bedtime", "Follow a consistent bedtime routine", "Prepare a calm bedroom environment"],
    resources: ["r-wind-down", "r-routine-chart"],
  },
  "Sleep environment": {
    why: "A dark, cool, quiet room makes it easier to fall asleep and stay asleep.",
    activities: ["Check the room is dark at lights-out", "Swap bright lights for a warm lamp after dinner", "Keep the bed for sleep and stories only"],
    resources: ["r-sleep-basics"],
  },
  // Nutrition
  "Breakfast & drinks": {
    why: "Protein and fibre in the morning keep energy and focus steady through the school day. Water keeps the brain working well.",
    activities: ["Add an egg, yoghurt or nut-free spread to breakfast", "Pack a water bottle every day", "Offer water first with every meal"],
    resources: ["r-breakfast", "r-lunchbox-printable"],
  },
  "Variety": {
    why: "Eating a range of colours and whole foods gives the body and brain what they need to grow.",
    activities: ["Put one new food on the plate with two favourites", "Try a 'rainbow' tick chart for the week", "Let your child choose a vegetable at the shops"],
    resources: ["r-rainbow-chart", "r-fussy-eating"],
  },
  "Family meals": {
    why: "Eating together builds connection and helps children try new foods by watching you.",
    activities: ["Eat at the table together three nights this week", "Ask your child to help set the table", "Keep screens away from meals"],
    resources: ["r-fussy-eating"],
  },
  // Social & emotional
  "Feelings awareness": {
    why: "Children who can notice and name feelings find it easier to calm down and ask for help.",
    activities: ["Use a feelings chart at dinner", "Name your own feelings out loud during the day", "Read a story and talk about how the characters feel"],
    resources: ["r-feelings-chart", "r-big-feelings"],
  },
  "Calming strategies": {
    why: "Practising calming strategies when things are easy makes them easier to use when emotions run high.",
    activities: ["Practise 'smell the flower, blow the candle' breathing", "Set up a cosy calm corner together", "Choose a calming strategy card each morning"],
    resources: ["r-big-feelings", "r-calm-parent"],
  },
  "Friendships": {
    why: "Social skills like taking turns and joining in help your child feel confident with other children.",
    activities: ["Play a turn-taking board game", "Role-play asking to join a game", "Arrange a short, structured play date"],
    resources: ["r-feelings-chart"],
  },
  // Motor & movement
  "Reflexes": {
    why: "Daily reflex movements help the body and brain work together, which supports sitting still, attention and handwriting.",
    activities: ["Do the 5-minute reflex movement routine after school", "Tick off reflex movements on the chart", "Move together to music for 5 minutes"],
    resources: ["r-reflex-video", "r-movement-chart"],
  },
  "Active play": {
    why: "60 minutes of active play each day builds strength, coordination and better sleep.",
    activities: ["Walk or scoot to school or the park", "Play a chasing or ball game outside", "Try an obstacle course in the backyard"],
    resources: ["r-movement-chart", "r-radio-movement"],
  },
  "Coordination": {
    why: "Coordination skills help with everything from catching a ball to holding a pencil.",
    activities: ["Throw and catch a soft ball 20 times", "Practise hopping and balancing on one foot", "Play with playdough to build hand strength"],
    resources: ["r-reflex-video"],
  },
  // Literacy
  "Phonics": {
    why: "Knowing the sounds letters make is the foundation for reading and spelling.",
    activities: ["Play 'I spy' with letter sounds", "Practise 5 sound cards each day", "Find the sound in a favourite book"],
    resources: ["r-phonics-cards", "r-reading-together"],
  },
  "Reading together": {
    why: "Reading together every day builds vocabulary, listening and a love of stories.",
    activities: ["Read together for 10 minutes each day", "Ask one 'what do you think will happen?' question", "Let your child 'read' the pictures to you"],
    resources: ["r-reading-together"],
  },
  // Numeracy
  "Number sense": {
    why: "Understanding how numbers work helps children feel confident with maths at school.",
    activities: ["Count objects during everyday tasks", "Play a dice game together", "Spot numbers on a walk"],
    resources: ["r-number-games"],
  },
  "Patterns": {
    why: "Patterns and sorting build early maths thinking and problem solving.",
    activities: ["Make a bead or block pattern together", "Sort the washing by colour or size", "Clap a rhythm and copy it"],
    resources: ["r-number-games"],
  },
  // Cognition
  "Attention": {
    why: "Building attention in small, playful steps helps your child focus for longer at school.",
    activities: ["Play a short memory card game", "Try 'Simon says' with two-step instructions", "Use a visual timer for one task"],
    resources: ["r-attention-games"],
  },
  "Working memory": {
    why: "Working memory helps children follow instructions and hold ideas in mind while learning.",
    activities: ["Give a two-step instruction and celebrate success", "Play 'I went shopping and bought…'", "Repeat back a short sequence of numbers"],
    resources: ["r-attention-games"],
  },
  // Sensory
  "Sensory regulation": {
    why: "Helping your child's body feel 'just right' makes it easier to learn, play and rest.",
    activities: ["Do 5 minutes of heavy work (carrying, pushing) after school", "Use the listening program with over-ear headphones", "Create a quiet space for breaks"],
    resources: ["r-sensory-diet", "r-listening"],
  },
  "Sensory tolerance": {
    why: "Gently building comfort with new textures, sounds and places helps everyday routines go more smoothly.",
    activities: ["Explore a new texture together in play", "Prepare your child before a noisy outing", "Offer a choice of clothing textures"],
    resources: ["r-sensory-diet"],
  },
};

type Row = [level: Level, focus: string, sequence: number, gateway: boolean, title: string, activities?: string[]];

const ROWS: Record<AreaId, Row[]> = {
  parent: [
    [1, "Self-regulation", 1, true, "Notice my own triggering signs"],
    [1, "Self-regulation", 2, true, "Use a strategy to settle myself"],
    [1, "Connection time", 3, false, "10 minutes of one-on-one time each day"],
    [1, "Guidance", 4, false, "Use calm, clear instructions"],
    [1, "Connection time", 5, false, "Notice and name what my child does well"],
    [1, "Guidance", 6, false, "Keep a predictable daily rhythm"],
    [2, "Connection time", 1, false, "Follow my child's lead in play"],
    [2, "Self-regulation", 2, false, "Repair and reconnect after a hard moment"],
    [2, "Guidance", 3, false, "Use 'when… then…' instead of warnings"],
    [2, "Connection time", 4, false, "Share a daily connection ritual"],
    [2, "Self-regulation", 5, false, "Model calm breathing together"],
    [3, "Guidance", 1, false, "Coach my child through big feelings"],
    [3, "Self-regulation", 2, false, "Make time for my own rest each week"],
  ],
  sleep: [
    [1, "Sleep duration", 1, true, "9–11 hours of sleep each night"],
    [1, "Wind-down", 2, true, "Screens off an hour before bed"],
    [1, "Sleep duration", 3, false, "A regular bedtime on school nights"],
    [1, "Sleep duration", 4, false, "Falls asleep within 20 minutes"],
    [1, "Sleep environment", 5, false, "Stays in their own bed through the night"],
    [1, "Wind-down", 6, false, "A calm wind-down before bed"],
    [2, "Wind-down", 1, false, "Build a consistent evening routine", [
      "Turn screens off one hour before bedtime",
      "Follow a consistent bedtime routine",
      "Prepare a calm bedroom environment",
    ]],
    [2, "Sleep duration", 2, false, "Wakes at the same time each morning"],
    [2, "Sleep environment", 3, false, "Bedroom is dark, cool and quiet"],
    [2, "Sleep environment", 4, false, "Settles back to sleep without help"],
    [2, "Sleep duration", 5, false, "Morning daylight within an hour of waking"],
    [3, "Wind-down", 1, false, "Leads their own bedtime routine with little help"],
    [3, "Sleep duration", 2, false, "Keeps the sleep routine on weekends"],
  ],
  nutrition: [
    [1, "Breakfast & drinks", 1, true, "Protein and fibre breakfast"],
    [1, "Breakfast & drinks", 2, true, "Water as the main drink"],
    [1, "Variety", 3, false, "Two serves of vegetables a day"],
    [1, "Family meals", 4, false, "Family meals at the table"],
    [1, "Breakfast & drinks", 5, false, "Lunchbox includes a protein food"],
    [1, "Family meals", 6, false, "Regular meal and snack times"],
    [1, "Variety", 7, false, "Tries one new food each week"],
    [2, "Variety", 1, false, "Five colours of food across the day"],
    [2, "Variety", 2, false, "Snacks are mostly whole foods"],
    [2, "Family meals", 3, false, "Helps prepare one meal a week"],
    [2, "Breakfast & drinks", 4, false, "Sweet drinks kept for special occasions"],
    [2, "Variety", 5, false, "Accepts a new vegetable on the plate"],
    [2, "Family meals", 6, false, "Eats without screens at mealtimes"],
    [3, "Variety", 1, false, "Chooses balanced lunchbox foods with help"],
  ],
  social: [
    [1, "Feelings awareness", 1, true, "Notice body signals of getting upset"],
    [1, "Feelings awareness", 2, true, "Name what I am feeling"],
    [1, "Calming strategies", 3, false, "Uses one calming strategy with help"],
    [1, "Friendships", 4, false, "Takes turns in a simple game"],
    [1, "Feelings awareness", 5, false, "Notices how others are feeling"],
    [1, "Calming strategies", 6, false, "Practise naming feelings each day"],
    [1, "Friendships", 7, false, "Asks to join in play"],
    [1, "Calming strategies", 8, false, "Accepts small changes to plans"],
    [2, "Calming strategies", 1, false, "Chooses a calming strategy on their own"],
    [2, "Friendships", 2, false, "Copes with losing a game"],
    [2, "Feelings awareness", 3, false, "Talks about a worry with a grown-up"],
    [3, "Friendships", 1, false, "Solves a small disagreement with a friend"],
  ],
  motor: [
    [1, "Reflexes", 1, true, "Daily reflex movements"],
    [1, "Active play", 2, true, "60 minutes of active play each day"],
    [1, "Coordination", 3, false, "Throws and catches a large ball"],
    [1, "Coordination", 4, false, "Balances on one foot for 5 seconds"],
    [1, "Active play", 5, false, "Climbs and plays on playground equipment"],
    [1, "Coordination", 6, false, "Uses playdough or clay to build hand strength"],
    [2, "Reflexes", 1, false, "Completes the full reflex routine independently"],
    [2, "Coordination", 2, false, "Hops five times on each foot"],
    [2, "Active play", 3, false, "Rides a bike or scooter with confidence"],
    [2, "Coordination", 4, false, "Crosses the midline in play"],
    [2, "Coordination", 5, false, "Skips with a steady rhythm"],
    [3, "Coordination", 1, false, "Catches a small ball with two hands"],
  ],
  literacy: [
    [1, "Phonics", 1, false, "Knows the sounds of the first 10 letters"],
    [1, "Phonics", 2, false, "Hears the first sound in a word"],
    [1, "Reading together", 3, false, "Enjoys a shared story each day"],
    [1, "Phonics", 4, false, "Blends three sounds into a word"],
    [1, "Reading together", 5, false, "Retells a simple story in order"],
    [1, "Phonics", 6, false, "Reads 10 common sight words"],
    [1, "Phonics", 7, false, "Writes their first name"],
    [1, "Reading together", 8, false, "Reads a short decodable book with help"],
  ],
  numeracy: [
    [1, "Number sense", 1, false, "Counts objects to 10"],
    [1, "Number sense", 2, false, "Recognises numbers to 10"],
    [1, "Patterns", 3, false, "Copies a simple pattern"],
    [1, "Number sense", 4, false, "Counts on from a number"],
    [1, "Patterns", 5, false, "Sorts objects by size or colour"],
    [1, "Number sense", 6, false, "Adds two small groups together"],
    [1, "Number sense", 7, false, "Recognises numbers to 20"],
  ],
  cognition: [
    [1, "Attention", 1, false, "Stays with a short activity for 5 minutes"],
    [1, "Working memory", 2, false, "Follows a two-step instruction"],
    [1, "Attention", 3, false, "Finishes a simple puzzle"],
    [1, "Working memory", 4, false, "Remembers three items in a sequence"],
    [1, "Attention", 5, false, "Uses a visual timer to stay on task"],
    [1, "Working memory", 6, false, "Plays a memory card game with 6 pairs"],
    [1, "Attention", 7, false, "Waits for a turn without reminders"],
    [1, "Working memory", 8, false, "Follows a three-step instruction"],
  ],
  sensory: [
    [1, "Sensory regulation", 1, false, "Daily heavy-work activities"],
    [1, "Sensory regulation", 2, false, "Completes listening program sessions"],
    [1, "Sensory tolerance", 3, false, "Tolerates new clothing textures"],
    [1, "Sensory regulation", 4, false, "Uses a quiet space to reset"],
    [1, "Sensory tolerance", 5, false, "Manages noisy places with support"],
    [1, "Sensory regulation", 6, false, "Settles after active play"],
    [1, "Sensory tolerance", 7, false, "Tries a new texture in play"],
    [1, "Sensory regulation", 8, false, "Asks for a movement break when needed"],
    [1, "Sensory tolerance", 9, false, "Copes with hair brushing and nail cutting"],
  ],
};

export function buildGoalBank(): GoalTemplate[] {
  const out: GoalTemplate[] = [];
  (Object.keys(ROWS) as AreaId[]).forEach((areaId) => {
    ROWS[areaId].forEach(([level, focus, sequence, gateway, title, acts]) => {
      const f = FOCUS[focus];
      out.push({
        id: `${CODE[areaId]}${level}-${String(sequence).padStart(2, "0")}`,
        area: areaId,
        level,
        focus,
        sequence,
        gateway,
        title,
        parentWording: title,
        why: f.why,
        activities: acts ?? f.activities,
        resourceIds: f.resources,
      });
    });
  });
  return out;
}

export const GATEWAY_NOTE =
  "Gateway goals follow the wording in the PLECS brief. All other goals are sample content for this demo.";

export function buildResources(): Resource[] {
  const r = (
    id: string, title: string, kind: Resource["kind"], minutes: number, area: AreaId | null, description: string, order: number,
  ): Resource => ({ id, title, kind, minutes, area, description, order });
  return [
    r("r-welcome", "Welcome to your PLECS year", "Video", 8, null, "A gentle introduction to the year ahead and how the portal helps.", 1),
    r("r-calm-parent", "Staying calm when it's hard", "Video", 12, "parent", "Training clip: noticing your own signals and settling yourself first.", 2),
    r("r-special-time", "Ten minutes that change the day", "Handout", 4, "parent", "How to run short, child-led one-on-one time.", 3),
    r("r-radio-connection", "Radio talk: connection before correction", "Radio talk", 18, "parent", "Sample radio segment on connection-first parenting.", 4),
    r("r-sleep-basics", "Sleep basics for 5–8 year olds", "Video", 10, "sleep", "How much sleep children need and why it matters for learning.", 5),
    r("r-wind-down", "Building a wind-down hour", "Video", 9, "sleep", "Training clip: a calm hour before bed, step by step.", 6),
    r("r-routine-chart", "Bedtime routine picture chart", "Printable", 2, "sleep", "Print, cut and stick up a picture routine with your child.", 7),
    r("r-sleep-diary", "One-week sleep diary", "Printable", 2, "sleep", "A simple diary to spot patterns before your next consult.", 8),
    r("r-breakfast", "Protein and fibre breakfasts", "Handout", 5, "nutrition", "Quick breakfast ideas for busy school mornings.", 9),
    r("r-lunchbox-printable", "Lunchbox builder", "Printable", 2, "nutrition", "Mix-and-match lunchbox planner.", 10),
    r("r-rainbow-chart", "Eat a rainbow tick chart", "Printable", 2, "nutrition", "A fun weekly chart for trying colourful foods.", 11),
    r("r-fussy-eating", "Gentle steps with fussy eating", "Video", 14, "nutrition", "Training clip: low-pressure ways to try new foods.", 12),
    r("r-feelings-chart", "Feelings faces chart", "Printable", 2, "social", "Help your child name and point to how they feel.", 13),
    r("r-big-feelings", "Helping with big feelings", "Video", 11, "social", "Training clip: co-regulation and simple calming tools.", 14),
    r("r-reflex-video", "Daily reflex movement routine", "Video", 6, "motor", "Follow-along routine for the reflex movements.", 15),
    r("r-movement-chart", "Active play tick chart", "Printable", 2, "motor", "Track 60 minutes of active play across the week.", 16),
    r("r-radio-movement", "Radio talk: why movement matters for learning", "Radio talk", 15, "motor", "Sample radio segment on movement and the brain.", 17),
    r("r-phonics-cards", "Letter sound cards", "Printable", 3, "literacy", "Sample sound cards for quick daily practice.", 18),
    r("r-reading-together", "Reading together at home", "Video", 9, "literacy", "Simple ways to make shared reading fun.", 19),
    r("r-number-games", "Number games for the car and kitchen", "Handout", 4, "numeracy", "Everyday maths games that take two minutes.", 20),
    r("r-attention-games", "Playful attention games", "Handout", 4, "cognition", "Short games to build attention and memory.", 21),
    r("r-sensory-diet", "A 'just right' sensory day", "Video", 10, "sensory", "Training clip: heavy work, breaks and calm spaces.", 22),
    r("r-listening", "Getting started with your listening program", "Handout", 3, "sensory", "Set-up checklist for headphones and app sessions.", 23),
    r("r-routines-printable", "Morning routine planner", "Printable", 2, "parent", "A visual planner for calmer mornings.", 24),
  ];
}

// Invented assessment codes for the demo (clearly not official PLECS codes).
export function buildAssessmentCodes(): AssessmentCode[] {
  return [
    { code: "DEMO-LIT-PH1", area: "literacy", label: "Letter sounds: s a t p i n", templateIds: ["LI1-01"] },
    { code: "DEMO-LIT-PH2", area: "literacy", label: "Initial sound identification", templateIds: ["LI1-02"] },
    { code: "DEMO-LIT-BL1", area: "literacy", label: "CVC blending", templateIds: ["LI1-04"] },
    { code: "DEMO-LIT-SW1", area: "literacy", label: "Sight words set 1", templateIds: ["LI1-06"] },
    { code: "DEMO-LIT-NM1", area: "literacy", label: "Writes own name", templateIds: ["LI1-07"] },
    { code: "DEMO-LIT-RT1", area: "literacy", label: "Story retell", templateIds: ["LI1-05", "LI1-03"] },
    { code: "DEMO-LIT-DB1", area: "literacy", label: "Decodable text level A", templateIds: ["LI1-08"] },
    { code: "DEMO-NUM-CT1", area: "numeracy", label: "Counts a collection to 10", templateIds: ["NM1-01"] },
    { code: "DEMO-NUM-ID1", area: "numeracy", label: "Numeral identification 0–10", templateIds: ["NM1-02"] },
    { code: "DEMO-NUM-PT1", area: "numeracy", label: "Repeating patterns AB", templateIds: ["NM1-03"] },
    { code: "DEMO-NUM-CO1", area: "numeracy", label: "Counting on", templateIds: ["NM1-04"] },
    { code: "DEMO-NUM-SO1", area: "numeracy", label: "Sorting by attribute", templateIds: ["NM1-05"] },
    { code: "DEMO-NUM-AD1", area: "numeracy", label: "Combining groups", templateIds: ["NM1-06"] },
    { code: "DEMO-NUM-ID2", area: "numeracy", label: "Numeral identification 0–20", templateIds: ["NM1-07"] },
  ];
}
