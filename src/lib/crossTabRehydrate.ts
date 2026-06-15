import { notifyAdmissionsUpdated } from "@/lib/admissionsSync";
import { notifyDataUpdated } from "@/lib/dataSync";
import { notifySatDataUpdated } from "@/lib/satSync";
import { ACTIVITY_UPDATED_EVENT } from "@/lib/studyActivity";
import { STUDY_INTENT_UPDATED_EVENT } from "@/lib/studyIntent";

/** Broadcast domain refresh signals after cross-tab storage writes. */
export function notifyCrossTabDomainRefresh(): void {
  notifyDataUpdated();
  notifyAdmissionsUpdated();
  notifySatDataUpdated();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ACTIVITY_UPDATED_EVENT));
    window.dispatchEvent(new Event(STUDY_INTENT_UPDATED_EVENT));
  }
}
