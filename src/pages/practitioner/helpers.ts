// Practitioner-side helper mutations not covered by the shared actions file.
import { mutate } from "@/store/store";
import { iso } from "@/lib/dates";

let n = 0;
const id = (p: string) => `${p}-${Date.now().toString(36)}p${(++n).toString(36)}`;

/** Simulated gentle reminder to a parent (in-app notification + audit). */
export function remindParent(familyId: string, by: string, what: string) {
  mutate((d) => {
    const f = d.families.find((x) => x.id === familyId);
    if (!f) return;
    d.notifications.unshift({
      id: id("nt"), userId: f.parentUserId, at: iso(new Date()), title: "A gentle reminder from your PLECS team",
      link: what === "questionnaire" ? "/parent/questionnaires" : what === "checkin" ? "/parent/checkin" : "/parent", read: false, tone: "info",
    });
    d.audit.unshift({ id: id("au"), at: iso(new Date()), actorId: by, familyId, action: "Reminder sent", detail: what });
  });
}

export function markOneCheckInRead(kind: "checkin" | "learning", formId: string) {
  mutate((d) => {
    const list = kind === "checkin" ? d.checkIns : d.learningForms;
    const f = list.find((x) => x.id === formId);
    if (f) f.readByPractitioner = true;
  });
}
