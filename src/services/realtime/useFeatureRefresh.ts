import { useEffect } from "react";
import { useAppDispatch } from "@/app/hooks";
import { baseApi } from "@/services/api/baseApi";
import { connectSocket, listenSocketMessage } from "./socketClient";

export type RefreshDomain =
  | "Announcements" | "Events" | "Polls" | "Meetings" | "Marketplace"
  | "Committees" | "CommitteeMembers" | "Violations" | "ServiceRequests";

export const FEATURE_REFRESH_EVENT = "nestora:feature-refresh";
const ALL_DOMAINS: RefreshDomain[] = [
  "Announcements", "Events", "Polls", "Meetings", "Marketplace",
  "Committees", "CommitteeMembers", "Violations", "ServiceRequests",
];
const NOTIFICATION_DOMAINS: Record<string, RefreshDomain[]> = {
  announcement: ["Announcements"], event: ["Events"], event_pass: ["Events"],
  poll: ["Polls"], meeting: ["Meetings"], marketplace_item: ["Marketplace"],
  marketplace_chat: ["Marketplace"], committee: ["Committees", "CommitteeMembers"],
  committee_member: ["Committees", "CommitteeMembers"], board_member: ["Committees"],
  violation: ["Violations"], service_request: ["ServiceRequests"],
};

/** Refresh authorized HTTP queries; socket notifications are only invalidation hints. */
export function useFeatureRefresh(enabled: boolean): void {
  const dispatch = useAppDispatch();
  useEffect(() => {
    if (!enabled) return;
    const refresh = (domains: RefreshDomain[]) => {
      dispatch(baseApi.util.invalidateTags(domains));
      window.dispatchEvent(new CustomEvent(FEATURE_REFRESH_EVENT, { detail: domains }));
    };
    const reconnectAndRefresh = () => {
      if (document.visibilityState !== "visible") return;
      void connectSocket().catch(() => undefined);
      refresh(ALL_DOMAINS);
    };
    const unsubscribe = listenSocketMessage((event) => {
      if (event.type !== "notification.created") return;
      const notification = event.notification as { entity_type?: string; type?: string } | undefined;
      const domains = NOTIFICATION_DOMAINS[notification?.entity_type || ""]
        || NOTIFICATION_DOMAINS[notification?.type || ""];
      if (domains) refresh(domains);
    });
    void connectSocket().catch(() => undefined);
    const timer = window.setInterval(reconnectAndRefresh, 30_000);
    window.addEventListener("focus", reconnectAndRefresh);
    window.addEventListener("online", reconnectAndRefresh);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
      window.removeEventListener("focus", reconnectAndRefresh);
      window.removeEventListener("online", reconnectAndRefresh);
    };
  }, [dispatch, enabled]);
}
