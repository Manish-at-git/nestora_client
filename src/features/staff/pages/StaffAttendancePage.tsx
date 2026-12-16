import { useMemo, useState } from "react";
import { Clock, RotateCcw } from "lucide-react";
import {
  AccessRestricted,
  DataTable,
  FormField,
  LoadingSpinner,
  StatusPill,
  type Column,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { DateRangePicker, type DateRangeValue } from "@/components/ui/date-picker";
import { Select } from "@/components/ui/select";
import { FEATURES } from "@/constants/featureCodes";
import { usePageHeader } from "@/hooks/usePageHeader";
import { usePermission } from "@/hooks/usePermission";
import { useGetStaffAttendanceQuery } from "../api";
import { STAFF_WORK_TYPES } from "../constants";
import type { StaffAttendance } from "../types";

const formatDateTime = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : "—";

const formatDuration = (checkInAt: string, checkOutAt?: string | null) => {
  const start = new Date(checkInAt).getTime();
  const end = checkOutAt ? new Date(checkOutAt).getTime() : Date.now();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return "—";
  const totalMinutes = Math.floor((end - start) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
};

const toLocalDateKey = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "S";

export function StaffAttendancePage() {
  usePageHeader({
    title: "Staff Attendance",
    description: "Monitor staff check-ins, check-outs, and shift durations across gates.",
  });

  const { canView, isLoading: permissionLoading } = usePermission(
    FEATURES.STAFF_ATTENDANCE.FEATURE_CODE,
  );
  const attendance = useGetStaffAttendanceQuery(undefined, {
    skip: !canView,
    refetchOnMountOrArgChange: true,
  });

  const [dateRange, setDateRange] = useState<DateRangeValue>({});
  const [workType, setWorkType] = useState("");
  const [gateFilter, setGateFilter] = useState("");

  const records = attendance.data || [];

  const gateOptions = useMemo(() => {
    const distinct = Array.from(
      new Set(
        records
          .map((row) => row.gate?.trim())
          .filter((gate): gate is string => Boolean(gate)),
      ),
    ).sort();
    return distinct.map((gate) => ({ value: gate, label: gate }));
  }, [records]);

  const fromDate = typeof dateRange.from === "string"
    ? dateRange.from.slice(0, 10)
    : dateRange.from instanceof Date
      ? toLocalDateKey(dateRange.from.toISOString())
      : "";
  const toDate = typeof dateRange.to === "string"
    ? dateRange.to.slice(0, 10)
    : dateRange.to instanceof Date
      ? toLocalDateKey(dateRange.to.toISOString())
      : "";

  const filteredRecords = useMemo(() => {
    return records.filter((row) => {
      if (workType && row.designation !== workType) return false;
      if (gateFilter && (row.gate?.trim() || "") !== gateFilter) return false;

      const checkInDateKey = toLocalDateKey(row.check_in_at);
      if (fromDate && (!checkInDateKey || checkInDateKey < fromDate)) return false;
      if (toDate && (!checkInDateKey || checkInDateKey > toDate)) return false;

      return true;
    });
  }, [records, workType, gateFilter, fromDate, toDate]);

  const hasActiveFilters =
    Boolean(fromDate) ||
    Boolean(toDate) ||
    Boolean(workType) ||
    Boolean(gateFilter);

  const resetFilters = () => {
    setDateRange({});
    setWorkType("");
    setGateFilter("");
  };

  if (permissionLoading) return <LoadingSpinner />;
  if (!canView) return <AccessRestricted moduleName="Staff Attendance" showAction />;
  if (attendance.isError) {
    return <p className="text-sm text-red-600">Unable to load staff attendance.</p>;
  }

  const columns: Column<StaffAttendance>[] = [
    {
      key: "staff_name",
      header: "Staff Member",
      width: "22%",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
            {initials(row.staff_name)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-800">{row.staff_name}</p>
            <p className="truncate font-mono text-[11px] text-slate-500">{row.staff_code}</p>
          </div>
        </div>
      ),
    },
    {
      key: "designation",
      header: "Work Type",
      width: "12%",
      render: (row) => (
        <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
          {row.designation}
        </span>
      ),
    },
    {
      key: "association_name",
      header: "Association",
      width: "14%",
      render: (row) => <span className="text-xs text-slate-600">{row.association_name}</span>,
    },
    {
      key: "check_out_at",
      header: "Status",
      width: "11%",
      render: (row) =>
        row.check_out_at ? (
          <StatusPill variant="success" size="xs" dot>
            Checked Out
          </StatusPill>
        ) : (
          <StatusPill variant="info" size="xs" dot>
            Inside
          </StatusPill>
        ),
    },
    {
      key: "check_in_at",
      header: "Checked In",
      width: "15%",
      render: (row) => <span className="text-xs text-slate-700">{formatDateTime(row.check_in_at)}</span>,
    },
    {
      key: "checked_out_display",
      header: "Checked Out",
      width: "15%",
      sortable: false,
      render: (row) =>
        row.check_out_at ? (
          <span className="text-xs text-slate-700">{formatDateTime(row.check_out_at)}</span>
        ) : (
          <span className="text-xs font-medium text-blue-600">Still inside</span>
        ),
    },
    {
      key: "duration",
      header: "Duration",
      width: "9%",
      sortable: false,
      render: (row) => (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
          <Clock size={12} className="text-slate-400" />
          {formatDuration(row.check_in_at, row.check_out_at)}
        </span>
      ),
    },
    {
      key: "gate",
      header: "Gate",
      width: "10%",
      render: (row) => <span className="text-xs text-slate-600">{row.gate || "—"}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
          <FormField label="Date Range" className="min-w-[240px]">
            <DateRangePicker
              value={dateRange}
              onChange={(value: DateRangeValue | undefined) => setDateRange(value || {})}
              onClear={() => setDateRange({})}
              placeholder="Select date range..."
              isClearable
              presets
            />
          </FormField>

            <FormField label="Work Type" className="min-w-[155px]">
              <Select
                value={workType || "ALL"}
                onValueChange={(value) => setWorkType(value === "ALL" ? "" : value)}
                options={[
                  { value: "ALL", label: "All work types" },
                  ...STAFF_WORK_TYPES.map((type) => ({ value: type, label: type })),
                ]}
              />
            </FormField>

            <FormField label="Gate" className="min-w-[140px]">
              <Select
                value={gateFilter || "ALL"}
                onValueChange={(value) => setGateFilter(value === "ALL" ? "" : value)}
                options={[{ value: "ALL", label: "All gates" }, ...gateOptions]}
              />
            </FormField>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetFilters}
                className="h-9"
              >
                <RotateCcw size={14} /> Reset
              </Button>
            )}
        </div>
      </div>

      <DataTable
        data={filteredRecords}
        columns={columns}
        density="compact"
        enableGlobalFilter
        enableSorting
        searchKeys={["staff_name", "staff_code", "designation", "association_name", "gate"]}
        searchPlaceholder="Search staff name, code, work type, or gate..."
        enablePagination
        pagination={{ isServer: false, pageSize: 15, pageSizeOptions: [15, 25, 50] }}
        isLoading={attendance.isLoading}
        emptyTitle="No attendance records match"
        emptyMessage={
          hasActiveFilters
            ? "Try adjusting or resetting your filters."
            : "Staff check-ins and check-outs will appear here."
        }
      />
    </div>
  );
}
