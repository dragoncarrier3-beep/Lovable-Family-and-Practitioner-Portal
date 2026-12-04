// Domain model for the PLECS portal demo.
// These types mirror the tables planned for Lovable Cloud (see README → "Production mapping"),
// so the UI can later swap the local-storage repository for real queries without a rewrite.

export type AreaId =
  | "parent"
  | "sleep"
  | "nutrition"
  | "social"
  | "motor"
  | "literacy"
  | "numeracy"
  | "cognition"
  | "sensory";

export type Role = "parent" | "practitioner" | "admin";
export type Rating = 1 | 2 | 3 | 4;
export type Level = 1 | 2 | 3;

export interface Organisation {
  id: string;
  name: string;
  kind: "PLECS" | "Partner centre" | "Certified practitioner";
  city: string;
  createdAt: string;
}

export interface Program {
  id: string;
  name: string;
  description: string;
  delivery: string;
  areas: AreaId[];
  centreSessions: boolean;
}

export interface User {
  id: string;
  name: string;
  role: Role;
  orgId: string | null; // null = PLECS-wide admin
  title: string;
  email: string; // fictional
  status: "active" | "invited" | "removed";
  twoFactor: "app" | "sms" | "email" | "pending";
  notifyPref?: "instant" | "daily";
}

export interface Family {
  id: string;
  orgId: string;
  childFirstName: string;
  childAge: number;
  schoolYear: string;
  parentUserId: string;
  parentFirstName: string;
  programId: string;
  enabledAreas: AreaId[];
  practitionerIds: string[];
  programStart: string; // ISO date (Monday)
  consentAt: string;
  status: "active" | "archived";
}

export type GoalSource = "questionnaire" | "call" | "manual" | "assessment" | "consult" | "screener";
export type GoalStatus = "suggested" | "active" | "achieved" | "paused" | "upcoming";

export interface GoalTemplate {
  id: string;
  area: AreaId;
  level: Level;
  focus: string;
  sequence: number;
  gateway: boolean;
  title: string;
  parentWording: string; // How the parent rates it: "I/We ..."
  why: string;
  activities: string[];
  resourceIds: string[];
}

export interface RatingEntry {
  review: number; // six-weekly review number (1..8); 0 = screener/questionnaire baseline
  rating: Rating;
  by: string; // userId
  at: string;
  confirmed: boolean; // practitioner confirmed
}

export interface Recommendation {
  id: string;
  by: string;
  text: string;
  at: string;
}

export interface Comment {
  id: string;
  by: string;
  text: string;
  at: string;
}

export interface FamilyGoal {
  id: string;
  familyId: string;
  templateId: string | null;
  title: string;
  area: AreaId;
  level: Level;
  status: GoalStatus;
  source: GoalSource;
  addedBy: string;
  addedAt: string;
  note?: string;
  overrideReason?: string;
  replacedTemplateId?: string;
  accountabilityDate: string;
  startWeek: number;
  endWeek: number;
  ratings: RatingEntry[];
  achievedAt?: string;
  pausedReason?: string;
  recommendations: Recommendation[];
  comments: Comment[];
  extraResourceIds: string[];
  explanation?: string; // why the engine suggested it
}

export type TaskKind = "activity" | "learning" | "form" | "consult-action" | "one-off";

export interface Task {
  id: string;
  familyId: string;
  goalId: string | null;
  area: AreaId | null;
  title: string;
  kind: TaskKind;
  minutes: number;
  dueDate: string;
  week: number;
  status: "todo" | "done";
  completedAt?: string;
  note?: string;
  points: number;
  createdBy: string;
  createdAt: string;
  confirmedBy?: string;
  consultId?: string;
  feedbackId?: string;
  resourceId?: string;
  formType?: "checkin" | "learnings";
}

export interface PointEvent {
  id: string;
  familyId: string;
  area: AreaId;
  points: number;
  reason: "task" | "rating-improvement" | "adjustment" | "history";
  goalId?: string;
  taskId?: string;
  note?: string;
  by: string;
  at: string;
}

export interface CheckIn {
  id: string;
  familyId: string;
  week: number;
  submittedAt: string;
  mood: 1 | 2 | 3 | 4 | 5;
  practisedGoalIds: string[];
  wins: string;
  struggles: string;
  wantsSupport: boolean;
  readByPractitioner: boolean;
}

export interface LearningForm {
  id: string;
  familyId: string;
  week: number;
  submittedAt: string;
  resourceId: string;
  learned: string;
  willTry: string;
  question: string;
  readByPractitioner: boolean;
}

export interface Consult {
  id: string;
  familyId: string;
  type: "Parent coaching" | "Nutrition consult" | "Literacy session" | "Onboarding call";
  practitionerId: string;
  at: string;
  goalUpdateDoneAt?: string;
}

export interface SessionFeedback {
  id: string;
  familyId: string;
  practitionerId: string;
  sessionLabel: string;
  at: string;
  workedOn: string;
  wentWell: string;
  practiseAtHome: string;
  linkedGoalIds: string[];
  addedTaskIds: string[];
  parentReply?: { text: string; at: string };
}

export interface SchoolDate {
  id: string;
  familyId: string;
  title: string;
  kind: "School visit" | "Teacher meeting" | "Key date";
  at: string;
  note?: string;
  addedBy: string;
}

export interface AskNatMessage {
  id: string;
  familyId: string;
  question: string;
  answerId: string | null;
  at: string;
  urgent: boolean;
  reviewed: boolean;
  goalId?: string;
}

export interface Notification {
  id: string;
  userId: string;
  at: string;
  title: string; // never contains health details
  link: string;
  read: boolean;
  tone: "info" | "celebrate" | "attention" | "urgent";
}

export interface AuditEntry {
  id: string;
  at: string;
  actorId: string;
  familyId: string | null;
  action: string;
  detail: string;
}

export interface Resource {
  id: string;
  title: string;
  kind: "Video" | "Handout" | "Printable" | "Radio talk" | "Course link";
  minutes: number;
  area: AreaId | null;
  description: string;
  order: number; // Learn sequence
  url?: string;
}

export interface OnboardingStep {
  id: string;
  stage: 1 | 2 | 3 | 4;
  title: string;
  detail: string;
  action?: "video" | "link" | "booking" | "download" | "form";
  centreOnly?: boolean;
  areas?: AreaId[]; // only shown when one of these areas is enabled
  order: number;
}

export interface Notice {
  id: string;
  title: string;
  body: string;
  at: string;
  tone: "info" | "celebrate";
  active: boolean;
}

export interface QuestionnaireRun {
  id: string;
  familyId: string;
  kind: "screener" | "level";
  area: AreaId | null; // null for screener
  level: Level | null;
  status: "ready" | "in-progress" | "completed";
  answers: Record<string, Rating>; // templateId -> rating
  openedAt: string;
  dueDate: string;
  completedAt?: string;
  completedWith?: "parent" | "together";
  currentIndex: number;
}

export interface AssessmentCode {
  code: string; // invented demo codes
  area: AreaId;
  label: string;
  templateIds: string[];
}

export interface AssessmentResult {
  id: string;
  familyId: string;
  area: AreaId;
  at: string;
  by: string;
  results: Record<string, "achieved" | "not-yet">;
}

export interface AllocationConfig {
  maxActivePerArea: number;
  maxActiveTotal: number;
  gatewayMode: "first" | "sequence-zero";
  graduationReviews: number;
  graduationMinPoints: number;
  pointsPerLevel: number;
  pointsPerTask: number;
  pointsPerRatingStep: number;
  levelUnlockShare: number; // e.g. 0.75 of Level goals achieved
  goalsPerLevelTarget: number;
}

export interface DemoState {
  version: number;
  seededAt: string;
  config: AllocationConfig;
  organisations: Organisation[];
  programs: Program[];
  users: User[];
  families: Family[];
  goalBank: GoalTemplate[];
  goals: FamilyGoal[];
  tasks: Task[];
  points: PointEvent[];
  checkIns: CheckIn[];
  learningForms: LearningForm[];
  consults: Consult[];
  feedback: SessionFeedback[];
  schoolDates: SchoolDate[];
  askNat: AskNatMessage[];
  notifications: Notification[];
  audit: AuditEntry[];
  resources: Resource[];
  onboarding: OnboardingStep[];
  onboardingDone: Record<string, string[]>; // familyId -> stepIds
  notices: Notice[];
  dismissedNotices: Record<string, string[]>; // userId -> noticeIds
  questionnaires: QuestionnaireRun[];
  assessmentCodes: AssessmentCode[];
  assessments: AssessmentResult[];
  timings: { label: string; ms: number; at: string }[];
}
