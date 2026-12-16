import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  UserCheck,
  Truck,
  BellRing,
  Plus,
  Clock,
  IdCard,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  useGetActiveDeliveriesQuery,
  useGetDeliveryHistoryQuery,
  useGetSecurityDeliveryRequestsQuery,
  useGetSecurityGateRequestsQuery,
  useGetVisitorCheckinsQuery,
  useGetVisitorHistoryQuery,
} from "@/features/visitor-management/api";
import {
  useGetActiveStaffInsideQuery,
  useGetStaffAttendanceQuery,
} from "@/features/staff/api";

interface GateFeedItem {
  id: string;
  name: string;
  unit: string;
  type: "Visitor" | "Delivery" | "Staff";
  timestamp: number;
  time: string;
  status: "Checked In" | "Checked Out" | "Collected at Gate";
}

const formatFeedTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const formatUnitLabel = (block?: string | null, unit?: string | null) => {
  if (block && unit) return `${block} · Unit ${unit}`;
  if (unit) return `Unit ${unit}`;
  if (block) return block;
  return "Gate";
};

export const SecurityDashboard: React.FC = () => {
  const navigate = useNavigate();
  const pollOptions = { pollingInterval: 15000, refetchOnMountOrArgChange: true };

  const activeVisitorsQuery = useGetVisitorCheckinsQuery(undefined, pollOptions);
  const visitorHistoryQuery = useGetVisitorHistoryQuery(undefined, pollOptions);
  const visitorRequestsQuery = useGetSecurityGateRequestsQuery(undefined, pollOptions);

  const activeDeliveriesQuery = useGetActiveDeliveriesQuery(undefined, pollOptions);
  const deliveryHistoryQuery = useGetDeliveryHistoryQuery(undefined, pollOptions);
  const deliveryRequestsQuery = useGetSecurityDeliveryRequestsQuery(undefined, pollOptions);

  const activeStaffQuery = useGetActiveStaffInsideQuery(undefined, pollOptions);
  const staffAttendanceQuery = useGetStaffAttendanceQuery(undefined, pollOptions);

  const activeVisitors = activeVisitorsQuery.data?.visitors || [];
  const visitorHistory = visitorHistoryQuery.data?.visitors || [];
  const visitorRequests = visitorRequestsQuery.data?.requests || [];

  const activeDeliveries = activeDeliveriesQuery.data?.deliveries || [];
  const deliveryHistory = deliveryHistoryQuery.data?.deliveries || [];
  const deliveryRequests = deliveryRequestsQuery.data?.requests || [];

  const activeStaff = activeStaffQuery.data || [];
  const staffAttendance = staffAttendanceQuery.data || [];

  const preApprovedInsideCount = useMemo(
    () => activeVisitors.filter((v) => v.source_type === "pre_approved").length,
    [activeVisitors],
  );

  const pendingVisitorRequestsCount = useMemo(
    () => visitorRequests.filter((r) => r.status === "Pending" || r.status === "Approved").length,
    [visitorRequests],
  );

  const pendingDeliveryRequestsCount = useMemo(
    () => deliveryRequests.filter((r) => r.status === "Pending" || r.status === "Approved").length,
    [deliveryRequests],
  );

  const totalPendingRequests = pendingVisitorRequestsCount + pendingDeliveryRequestsCount;

  const liveFeed = useMemo<GateFeedItem[]>(() => {
    const items: GateFeedItem[] = [];

    for (const v of activeVisitors) {
      const ts = v.check_in ? new Date(v.check_in).getTime() : 0;
      items.push({
        id: `visitor-in-${v.entry_id || v.log_id || v.visitor_name}-${ts}`,
        name: v.visitor_name,
        unit: formatUnitLabel(v.block_name, v.unit_number),
        type: "Visitor",
        timestamp: ts,
        time: formatFeedTime(v.check_in),
        status: "Checked In",
      });
    }

    for (const v of visitorHistory) {
      if (!v.check_out) continue;
      const ts = new Date(v.check_out).getTime();
      items.push({
        id: `visitor-out-${v.entry_id || v.log_id || v.visitor_name}-${ts}`,
        name: v.visitor_name,
        unit: formatUnitLabel(v.block_name, v.unit_number),
        type: "Visitor",
        timestamp: ts,
        time: formatFeedTime(v.check_out),
        status: "Checked Out",
      });
    }

    for (const d of activeDeliveries) {
      const timeVal = d.check_in || d.created_at;
      const ts = timeVal ? new Date(timeVal).getTime() : 0;
      items.push({
        id: `delivery-in-${d.id}`,
        name: [d.company_name || d.delivery_type, d.delivery_person_name].filter(Boolean).join(" - "),
        unit: formatUnitLabel(d.block_name, d.unit_number),
        type: "Delivery",
        timestamp: ts,
        time: formatFeedTime(timeVal),
        status: "Checked In",
      });
    }

    for (const d of deliveryHistory) {
      const timeVal = d.check_out || d.check_in || d.created_at;
      const ts = timeVal ? new Date(timeVal).getTime() : 0;
      items.push({
        id: `delivery-out-${d.id}`,
        name: [d.company_name || d.delivery_type, d.delivery_person_name].filter(Boolean).join(" - "),
        unit: formatUnitLabel(d.block_name, d.unit_number),
        type: "Delivery",
        timestamp: ts,
        time: formatFeedTime(timeVal),
        status: d.status === "Collected at Gate" ? "Collected at Gate" : "Checked Out",
      });
    }

    for (const s of activeStaff) {
      const ts = s.check_in_at ? new Date(s.check_in_at).getTime() : 0;
      items.push({
        id: `staff-in-${s.id}`,
        name: `${s.staff_name} (${s.designation})`,
        unit: s.association_name || "Gate",
        type: "Staff",
        timestamp: ts,
        time: formatFeedTime(s.check_in_at),
        status: "Checked In",
      });
    }

    for (const s of staffAttendance) {
      if (!s.check_out_at) continue;
      const ts = new Date(s.check_out_at).getTime();
      items.push({
        id: `staff-out-${s.id}`,
        name: `${s.staff_name} (${s.designation})`,
        unit: s.association_name || "Gate",
        type: "Staff",
        timestamp: ts,
        time: formatFeedTime(s.check_out_at),
        status: "Checked Out",
      });
    }

    return items
      .filter((item) => !Number.isNaN(item.timestamp) && item.timestamp > 0)
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 10);
  }, [
    activeVisitors,
    visitorHistory,
    activeDeliveries,
    deliveryHistory,
    activeStaff,
    staffAttendance,
  ]);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card
          onClick={() => navigate("/visitor-management/new")}
          className="border-slate-200 bg-white shadow-sm p-5 rounded-3xl cursor-pointer hover:border-slate-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Active Visitors Inside
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <UserCheck size={18} />
            </div>
          </div>
          <p className="text-3xl font-bold font-mono text-slate-900 mt-2">
            {activeVisitors.length}
          </p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">
            ● {preApprovedInsideCount} Pre-approved
          </p>
        </Card>

        <Card
          onClick={() => navigate("/deliveries/active")}
          className="border-slate-200 bg-white shadow-sm p-5 rounded-3xl cursor-pointer hover:border-slate-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Active Deliveries Inside
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Truck size={18} />
            </div>
          </div>
          <p className="text-3xl font-bold font-mono text-slate-900 mt-2">
            {activeDeliveries.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Currently inside premises
          </p>
        </Card>

        <Card
          onClick={() => navigate("/staff/active")}
          className="border-slate-200 bg-white shadow-sm p-5 rounded-3xl cursor-pointer hover:border-slate-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Staff Inside
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck size={18} />
            </div>
          </div>
          <p className="text-3xl font-bold font-mono text-slate-900 mt-2">
            {activeStaff.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Currently inside premises</p>
        </Card>

        <Card
          onClick={() =>
            navigate(
              pendingDeliveryRequestsCount > 0 && pendingVisitorRequestsCount === 0
                ? "/deliveries/active"
                : "/visitor-management/new",
            )
          }
          className="border-slate-200 bg-white shadow-sm p-5 rounded-3xl cursor-pointer hover:border-slate-300 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Pending Gate Requests
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <BellRing size={18} />
            </div>
          </div>
          <p className="text-3xl font-bold font-mono text-slate-900 mt-2">
            {totalPendingRequests}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {totalPendingRequests > 0
              ? `${pendingVisitorRequestsCount} visitors · ${pendingDeliveryRequestsCount} deliveries`
              : "All gate requests processed"}
          </p>
        </Card>
      </div>

      {/* Quick Gate Actions */}
      <div className="p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl text-white shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-display">Gatehouse Quick Entry Wizard</h2>
          <p className="text-xs text-white/70 mt-1">
            Fast-track visitor check-in, parcel acceptance, or verify OTP passes.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            onClick={() => navigate("/visitor-management/new")}
            className="bg-moss hover:bg-moss-dark text-white rounded-xl cursor-pointer"
          >
            <Plus size={15} className="mr-1" /> New Visitor Entry
          </Button>
          <Button
            onClick={() => navigate("/deliveries/active?new=1")}
            variant="secondary"
            className="bg-white/10 hover:bg-white/20 text-white border-white/20 rounded-xl cursor-pointer"
          >
            <Truck size={15} className="mr-1" /> Log Delivery
          </Button>
        </div>
      </div>

      {/* Recent Gate Logs Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden rounded-3xl">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">
            Live Gate Entry Feed
          </h3>
          <Badge variant="outline" className="text-xs font-mono">
            Realtime
          </Badge>
        </div>
        {liveFeed.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No recent gate entries yet. Visitor, delivery, and staff activity will appear here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {liveFeed.map((log) => (
              <div
                key={log.id}
                className="p-4 flex items-center justify-between hover:bg-slate-50/60 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-600 font-semibold text-xs">
                    {log.type === "Delivery" ? (
                      <Truck size={16} />
                    ) : log.type === "Staff" ? (
                      <IdCard size={16} />
                    ) : (
                      <UserCheck size={16} />
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-800">{log.name}</p>
                    <p className="text-xs text-slate-500">
                      {log.unit} • {log.type}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                    <Clock size={12} /> {log.time}
                  </span>
                  <Badge
                    variant={log.status === "Checked In" ? "moss" : "default"}
                    className="text-[10px]"
                  >
                    {log.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default SecurityDashboard;
