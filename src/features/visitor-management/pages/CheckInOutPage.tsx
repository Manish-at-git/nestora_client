import { useMemo, useState } from "react";
import { AccessRestricted, DataTable, LoadingSpinner, type Column } from "@/components/common";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FEATURES } from "@/constants/featureCodes";
import { usePageHeader } from "@/hooks/usePageHeader";
import { usePermission } from "@/hooks/usePermission";
import { useGetActiveStaffInsideQuery, useGetStaffAttendanceQuery } from "@/features/staff/api";
import type { StaffAttendance } from "@/features/staff/types";
import {
  useGetActiveDeliveriesQuery,
  useGetDeliveryHistoryQuery,
  useGetVisitorCheckinsQuery,
  useGetVisitorHistoryQuery,
} from "../api";
import type { DeliveryRow, VisitorGateRow } from "../types";

type Tab = "in" | "out";
type MovementKind = "Visitor" | "Delivery" | "Staff";

interface MovementRow {
  id: string;
  kind: MovementKind;
  name: string;
  details: string;
  destination: string;
  gate: string;
  checkedIn: string;
  checkedOut: string | null;
}

const unitAddress = (block?: string | null, unit?: string | null) =>
  [block, unit].filter(Boolean).join(" / ") || "—";

const formatTime = (value: string | null) =>
  value ? new Date(value).toLocaleString() : "—";

const visitorRow = (visitor: VisitorGateRow): MovementRow => ({
  id: `visitor-${visitor.entry_id || visitor.log_id || visitor.pass_id || `${visitor.visitor_name}-${visitor.check_in}`}`,
  kind: "Visitor",
  name: visitor.visitor_name,
  details: [visitor.visitor_type || visitor.entry_type, visitor.mobile].filter(Boolean).join(" · ") || "—",
  destination: unitAddress(visitor.block_name, visitor.unit_number),
  gate: visitor.gate || "—",
  checkedIn: visitor.check_in || "",
  checkedOut: visitor.check_out || null,
});

const deliveryRow = (delivery: DeliveryRow): MovementRow => ({
  id: `delivery-${delivery.id}`,
  kind: "Delivery",
  name: delivery.delivery_person_name || delivery.company_name || delivery.delivery_type,
  details: [delivery.company_name, delivery.delivery_type].filter(Boolean).join(" · ") || "—",
  destination: unitAddress(delivery.block_name, delivery.unit_number),
  gate: delivery.gate || "—",
  checkedIn: delivery.check_in || "",
  checkedOut: delivery.check_out || null,
});

const staffRow = (staff: StaffAttendance): MovementRow => ({
  id: `staff-${staff.id}`,
  kind: "Staff",
  name: staff.staff_name,
  details: [staff.staff_code, staff.designation].filter(Boolean).join(" · ") || "—",
  destination: staff.association_name || "—",
  gate: staff.gate || "—",
  checkedIn: staff.check_in_at,
  checkedOut: staff.check_out_at || null,
});

export function CheckInOutPage() {
  usePageHeader({
    title: "Check in & Check out",
    description: "Review visitor, delivery, and staff arrivals and departures.",
  });

  const { canView, isLoading: permissionLoading } = usePermission(FEATURES.CHECK_IN_OUT.FEATURE_CODE);
  const [tab, setTab] = useState<Tab>("in");
  const queryOptions = { skip: !canView || tab !== "in", refetchOnMountOrArgChange: true };
  const historyOptions = { skip: !canView || tab !== "out", refetchOnMountOrArgChange: true };
  const activeVisitors = useGetVisitorCheckinsQuery(undefined, queryOptions);
  const activeDeliveries = useGetActiveDeliveriesQuery(undefined, queryOptions);
  const activeStaff = useGetActiveStaffInsideQuery(undefined, queryOptions);
  const visitorHistory = useGetVisitorHistoryQuery(undefined, historyOptions);
  const deliveryHistory = useGetDeliveryHistoryQuery(undefined, historyOptions);
  const staffHistory = useGetStaffAttendanceQuery(undefined, historyOptions);

  const rows = useMemo(() => {
    const combined = tab === "in"
      ? [
          ...(activeVisitors.data?.visitors || []).map(visitorRow),
          ...(activeDeliveries.data?.deliveries || []).map(deliveryRow),
          ...(activeStaff.data || []).map(staffRow),
        ]
      : [
          ...(visitorHistory.data?.visitors || []).filter((visitor) => Boolean(visitor.check_out)).map(visitorRow),
          ...(deliveryHistory.data?.deliveries || [])
            .filter((delivery) => Boolean(delivery.check_out) && delivery.status !== "Collected at Gate")
            .map(deliveryRow),
          ...(staffHistory.data || []).filter((staff) => Boolean(staff.check_out_at)).map(staffRow),
        ];
    return combined.sort((left, right) =>
      new Date(tab === "in" ? right.checkedIn : right.checkedOut || "").getTime() -
      new Date(tab === "in" ? left.checkedIn : left.checkedOut || "").getTime(),
    );
  }, [tab, activeVisitors.data, activeDeliveries.data, activeStaff.data, visitorHistory.data, deliveryHistory.data, staffHistory.data]);

  const queries = tab === "in"
    ? [activeVisitors, activeDeliveries, activeStaff]
    : [visitorHistory, deliveryHistory, staffHistory];
  const isLoading = queries.some((query) => query.isLoading);
  const hasError = queries.some((query) => query.isError);

  const columns: Column<MovementRow>[] = [
    { key: "kind", header: "Type", width: tab === "in" ? "10%" : "9%" },
    { key: "name", header: "Name", width: tab === "in" ? "20%" : "16%", render: (row) => <span className="block truncate font-semibold" title={row.name}>{row.name}</span> },
    { key: "details", header: "Details", width: tab === "in" ? "20%" : "18%", render: (row) => <span className="block truncate" title={row.details}>{row.details}</span> },
    { key: "destination", header: "Unit / association", width: tab === "in" ? "20%" : "17%", render: (row) => <span className="block truncate" title={row.destination}>{row.destination}</span> },
    { key: "gate", header: "Gate", width: tab === "in" ? "10%" : "8%" },
    { key: "checkedIn", header: "Checked in", width: tab === "in" ? "20%" : "16%", render: (row) => <span className="block truncate" title={formatTime(row.checkedIn)}>{formatTime(row.checkedIn)}</span> },
    ...(tab === "out" ? [{ key: "checkedOut", header: "Checked out", width: "16%", render: (row: MovementRow) => <span className="block truncate" title={formatTime(row.checkedOut)}>{formatTime(row.checkedOut)}</span> }] : []),
  ];

  if (permissionLoading) return <LoadingSpinner />;
  if (!canView) return <AccessRestricted moduleName="Check in & Check out" showAction />;

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} className="space-y-4">
      <TabsList className="h-10 rounded-xl bg-slate-100 p-1">
        <TabsTrigger value="in" className="rounded-lg px-4 py-1.5 text-xs font-semibold">Checked in</TabsTrigger>
        <TabsTrigger value="out" className="rounded-lg px-4 py-1.5 text-xs font-semibold">Checked out</TabsTrigger>
      </TabsList>
      {hasError && <p className="text-sm text-red-600">Some records could not be loaded. Refresh the page to try again.</p>}
      <TabsContent value={tab} className="mt-0">
        <DataTable
          key={tab}
          data={rows}
          columns={columns}
          density="compact"
          className="[&_table]:!min-w-0"
          tableContainerClassName="overflow-x-hidden"
          enableGlobalFilter
          enableSorting
          searchKeys={["kind", "name", "details", "destination", "gate"]}
          searchPlaceholder="Search name, type, unit, or gate..."
          pagination={{ isServer: false, pageSize: 15, pageSizeOptions: [15, 25, 50] }}
          isLoading={isLoading}
          emptyTitle={tab === "in" ? "Nobody is checked in" : "No check outs found"}
          emptyMessage={tab === "in" ? "Active visitors, delivery people, and staff will appear here." : "Completed visits, deliveries, and staff shifts will appear here."}
        />
      </TabsContent>
    </Tabs>
  );
}
