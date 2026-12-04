import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import {
  BarChart3, Building2, CalendarDays, ClipboardCheck, ClipboardList, Gauge, GraduationCap, KeyRound,
  LayoutDashboard, Library, ListChecks, Megaphone, MessageCircleHeart, MessagesSquare, Network, Bell, ScrollText, Settings, Shapes,
  SlidersHorizontal, Target, Users, UserCog,
} from "lucide-react";
import { AppShell, ConsoleLayout, ParentLayout, type ConsoleNavGroup } from "@/components/Layouts";
import { useCurrentUser, useDemo } from "@/store/store";
import { practitionerKpis, priorityActions } from "@/store/selectors";

import { Welcome } from "@/pages/shared/Welcome";
import { SignInPreview } from "@/pages/shared/SignIn";
import { ProgramInsights } from "@/pages/shared/Insights";
import { NotificationsPage } from "@/pages/shared/Notifications";
import { NotFound } from "@/pages/shared/NotFound";

import { ParentHome } from "@/pages/parent/Home";
import { ParentGoals } from "@/pages/parent/Goals";
import { GoalDetail } from "@/pages/parent/GoalDetail";
import { CheckInForm } from "@/pages/parent/CheckIn";
import { LearningsForm } from "@/pages/parent/Learnings";
import { ParentQuestionnaires, QuestionnaireRunnerPage } from "@/pages/parent/Questionnaires";
import { SupportHub } from "@/pages/parent/Support";
import { AskNatPage } from "@/pages/parent/AskNat";
import { LearnPage } from "@/pages/parent/Learn";
import { FeedbackPage } from "@/pages/parent/Feedback";
import { SchoolDatesPage } from "@/pages/parent/School";
import { GetStarted } from "@/pages/parent/GetStarted";
import { ParentGuide } from "@/pages/parent/Guide";
import { AccountPage } from "@/pages/parent/Account";

import { PractitionerOverview } from "@/pages/practitioner/Overview";
import { Caseload } from "@/pages/practitioner/Caseload";
import { FamilyWorkspace } from "@/pages/practitioner/FamilyWorkspace";
import { GoalPlanningList } from "@/pages/practitioner/GoalPlanning";
import { WeeklyForms } from "@/pages/practitioner/WeeklyForms";
import { ReviewsPage } from "@/pages/practitioner/Reviews";
import { ConsultsPage } from "@/pages/practitioner/Consults";
import { SessionFeedbackPage } from "@/pages/practitioner/SessionFeedback";
import { PracSchoolDates } from "@/pages/practitioner/SchoolDates";
import { AskNatReview } from "@/pages/practitioner/AskNatReview";
import { PracSettings } from "@/pages/practitioner/Settings";

import { AdminOverview } from "@/pages/admin/Overview";
import { Organisations } from "@/pages/admin/Organisations";
import { UsersRoles } from "@/pages/admin/Users";
import { Assignments } from "@/pages/admin/Assignments";
import { Programs } from "@/pages/admin/Programs";
import { GoalBankAdmin } from "@/pages/admin/GoalBank";
import { AssessmentCodes } from "@/pages/admin/AssessmentCodes";
import { ContentLibrary } from "@/pages/admin/Content";
import { OnboardingEditor } from "@/pages/admin/Onboarding";
import { NoticesAdmin } from "@/pages/admin/Notices";
import { AllocationRules } from "@/pages/admin/Rules";
import { AuditLog } from "@/pages/admin/Audit";

function PractitionerShell() {
  const s = useDemo();
  const user = useCurrentUser();
  const k = practitionerKpis(s, user);
  const urgent = s.askNat.filter((a) => a.urgent && !a.reviewed && s.families.some((f) => f.id === a.familyId && f.practitionerIds.includes(user.id))).length;
  const unread = s.notifications.filter((n) => n.userId === user.id && !n.read).length;
  const nav: ConsoleNavGroup[] = [
    {
      items: [
        { to: "/practitioner", label: "Overview", icon: LayoutDashboard, end: true, badge: priorityActions(s, user).filter((a) => a.tone === "urgent").length || undefined },
        { to: "/practitioner/caseload", label: "My caseload", icon: Users, badge: k.families },
      ],
    },
    {
      label: "Goals",
      items: [
        { to: "/practitioner/planning", label: "Goal planning", icon: Target },
        { to: "/practitioner/forms", label: "Weekly forms", icon: ClipboardCheck, badge: k.checkinsAwaiting || undefined },
        { to: "/practitioner/reviews", label: "Six-weekly reviews", icon: GraduationCap, badge: k.readyToGraduate || undefined },
      ],
    },
    {
      label: "Sessions",
      items: [
        { to: "/practitioner/consults", label: "Consult actions", icon: ListChecks, badge: k.consultsAwaiting || undefined },
        { to: "/practitioner/feedback", label: "Session feedback", icon: MessagesSquare },
        { to: "/practitioner/school", label: "School dates", icon: CalendarDays },
        { to: "/practitioner/ask-nat", label: "Ask Nat review", icon: MessageCircleHeart, badge: urgent || undefined },
      ],
    },
    {
      label: "More",
      items: [
        { to: "/practitioner/insights", label: "Program insights", icon: BarChart3 },
        { to: "/practitioner/notifications", label: "Notifications", icon: Bell, badge: unread || undefined },
        { to: "/practitioner/settings", label: "Settings", icon: Settings },
      ],
    },
  ];
  return <ConsoleLayout nav={nav} role="practitioner" home="/practitioner" />;
}

function AdminShell() {
  const nav: ConsoleNavGroup[] = [
    { items: [{ to: "/admin", label: "Overview", icon: Gauge, end: true }, { to: "/admin/insights", label: "Program insights", icon: BarChart3 }] },
    {
      label: "People",
      items: [
        { to: "/admin/organisations", label: "Organisations", icon: Building2 },
        { to: "/admin/users", label: "Users & roles", icon: UserCog },
        { to: "/admin/assignments", label: "Family assignments", icon: Network },
      ],
    },
    {
      label: "Program",
      items: [
        { to: "/admin/programs", label: "Programs", icon: Shapes },
        { to: "/admin/goal-bank", label: "Goal bank", icon: Target },
        { to: "/admin/assessment-codes", label: "Assessment codes", icon: KeyRound },
        { to: "/admin/rules", label: "Allocation rules", icon: SlidersHorizontal },
      ],
    },
    {
      label: "Content",
      items: [
        { to: "/admin/content", label: "Content library", icon: Library },
        { to: "/admin/onboarding", label: "Get Started editor", icon: ClipboardList },
        { to: "/admin/notices", label: "Important notices", icon: Megaphone },
      ],
    },
    { label: "Security", items: [{ to: "/admin/audit", label: "Audit log", icon: ScrollText }] },
  ];
  return <ConsoleLayout nav={nav} role="admin" home="/admin" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Welcome />} />
          <Route path="/signin" element={<SignInPreview />} />

          <Route path="/parent" element={<ParentLayout />}>
            <Route index element={<ParentHome />} />
            <Route path="checkin" element={<CheckInForm />} />
            <Route path="learnings" element={<LearningsForm />} />
            <Route path="goals" element={<ParentGoals />} />
            <Route path="goals/:goalId" element={<GoalDetail />} />
            <Route path="questionnaires" element={<ParentQuestionnaires />} />
            <Route path="questionnaire/:runId" element={<QuestionnaireRunnerPage />} />
            <Route path="support" element={<SupportHub />} />
            <Route path="ask-nat" element={<AskNatPage />} />
            <Route path="learn" element={<LearnPage />} />
            <Route path="feedback" element={<FeedbackPage />} />
            <Route path="school" element={<SchoolDatesPage />} />
            <Route path="get-started" element={<GetStarted />} />
            <Route path="guide" element={<ParentGuide />} />
            <Route path="account" element={<AccountPage />} />
          </Route>

          <Route path="/practitioner" element={<PractitionerShell />}>
            <Route index element={<PractitionerOverview />} />
            <Route path="caseload" element={<Caseload />} />
            <Route path="family/:familyId" element={<FamilyWorkspace />} />
            <Route path="planning" element={<GoalPlanningList />} />
            <Route path="forms" element={<WeeklyForms />} />
            <Route path="reviews" element={<ReviewsPage />} />
            <Route path="consults" element={<ConsultsPage />} />
            <Route path="feedback" element={<SessionFeedbackPage />} />
            <Route path="school" element={<PracSchoolDates />} />
            <Route path="ask-nat" element={<AskNatReview />} />
            <Route path="insights" element={<ProgramInsights />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<PracSettings />} />
          </Route>

          <Route path="/admin" element={<AdminShell />}>
            <Route index element={<AdminOverview />} />
            <Route path="insights" element={<ProgramInsights />} />
            <Route path="organisations" element={<Organisations />} />
            <Route path="users" element={<UsersRoles />} />
            <Route path="assignments" element={<Assignments />} />
            <Route path="programs" element={<Programs />} />
            <Route path="goal-bank" element={<GoalBankAdmin />} />
            <Route path="assessment-codes" element={<AssessmentCodes />} />
            <Route path="rules" element={<AllocationRules />} />
            <Route path="content" element={<ContentLibrary />} />
            <Route path="onboarding" element={<OnboardingEditor />} />
            <Route path="notices" element={<NoticesAdmin />} />
            <Route path="audit" element={<AuditLog />} />
            <Route path="family/:familyId" element={<FamilyWorkspace />} />
          </Route>

          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

