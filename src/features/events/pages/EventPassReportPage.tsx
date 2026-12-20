import React, { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Download, QrCode, Search, Ticket } from "lucide-react";
import { AccessRestricted, DataTable, EmptyState, StatusPill, type Column } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppSelector } from "@/app/hooks";
import { FEATURES } from "@/constants/featureCodes";
import { ROLE_CODE } from "@/constants/roleCodes";
import { useAuth } from "@/context/AuthContext";
import { usePageHeader } from "@/hooks/usePageHeader";
import { formatDateTime } from "@/utils/commonFunctions";
import { useGetEventPassesReportQuery } from "../api/eventsApi";
import type { EventPassReportCheckin, EventPassReportPass } from "../types";

const ALLOWED_ROLES = new Set<string>([
  ROLE_CODE.SUPER_ADMIN,
  ROLE_CODE.ADMIN,
  ROLE_CODE.BOARD_MEMBER,
]);

const csvCell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export const EventPassReportPage: React.FC = () => {
  const { account } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedEventId = searchParams.get("eventId")?.trim() || "";
  const activeAssociationId = useAppSelector((state) => state.ui.activeAssociationId);
  const isAuthorized = Boolean(account?.role_code && ALLOWED_ROLES.has(account.role_code));
  const [attendanceFilter, setAttendanceFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("booked");

  const reportQuery = useGetEventPassesReportQuery(
    {
      eventId: selectedEventId,
      associationId: activeAssociationId || undefined,
    },
    { skip: !isAuthorized || !selectedEventId },
  );

  const report = reportQuery.data;
  const events = report?.events || [];
  const selectedEvent = events.find((e) => String(e.id) === selectedEventId);

  usePageHeader({
    title: selectedEvent ? `${selectedEvent.title} — Event Report` : "Event Report",
    description: "Track who booked event passes, who attended, and who scanned each pass.",
  });

  const filteredPasses = useMemo(() => {
    const passes = report?.passes || [];
    const needle = search.trim().toLowerCase();
    return passes.filter((item) => {
      if (attendanceFilter === "CHECKED_IN" && item.checked_in_passes <= 0) return false;
      if (attendanceFilter === "NOT_CAME" && item.checked_in_passes > 0) return false;
      if (!needle) return true;
      return [
        item.event_title,
        item.buyer_name,
        item.buyer_mobile,
        item.user_email,
        item.pass_code,
        item.last_scanned_by_name,
        item.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [report?.passes, attendanceFilter, search]);

  const filteredCheckins = useMemo(() => {
    const checkins = report?.checkins || [];
    const needle = search.trim().toLowerCase();
    return checkins.filter((item) => {
      if (!needle) return true;
      return [
        item.event_title,
        item.attendee_name,
        item.attendee_mobile,
        item.pass_code,
        item.scanned_by_name,
        item.scanned_by_email,
        item.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [report?.checkins, search]);

  const exportCsv = () => {
    const headers =
      activeTab === "booked"
        ? [
            "Event",
            "Booked By",
            "Mobile",
            "Email",
            "Pass Code",
            "Total Passes",
            "Checked In",
            "Remaining",
            "Amount Paid",
            "Status",
            "Last Scanned By",
            "Last Scanned At",
            "Booked At",
          ]
        : [
            "Event",
            "Attendee",
            "Mobile",
            "Pass Code",
            "Admitted Count",
            "Scanned By",
            "Scanner Email",
            "Scanned At",
            "Notes",
          ];

    const rows =
      activeTab === "booked"
        ? filteredPasses.map((p) => [
            p.event_title,
            p.buyer_name || "Member",
            p.buyer_mobile || "",
            p.user_email || "",
            p.pass_code,
            p.total_passes,
            p.checked_in_passes,
            p.remaining_passes,
            p.amount_paid,
            p.status,
            p.last_scanned_by_name || "",
            p.last_checked_in_at || "",
            p.created_at,
          ])
        : filteredCheckins.map((c) => [
            c.event_title,
            c.attendee_name || "Member",
            c.attendee_mobile || "",
            c.pass_code,
            c.admitted_count,
            c.scanned_by_name || "",
            c.scanned_by_email || "",
            c.checked_in_at,
            c.notes || "",
          ]);

    const csvContent = [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `event-passes-${activeTab}-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!isAuthorized) {
    return <AccessRestricted moduleName="Event Pass Report" showAction />;
  }

  const passColumns: Column<EventPassReportPass>[] = [
    {
      key: "event_title",
      header: "Event",
      width: "18%",
      render: (item) => (
        <div>
          <p className="text-xs font-semibold text-slate-800">{item.event_title}</p>
          {item.event_starts_at ? (
            <p className="text-[11px] text-slate-500">{formatDateTime(item.event_starts_at)}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "buyer_name",
      header: "Booked By",
      width: "18%",
      render: (item) => (
        <div>
          <p className="text-xs font-semibold text-slate-800">{item.buyer_name || "Member"}</p>
          <p className="text-[11px] text-slate-500">
            {[item.buyer_mobile, item.user_email].filter(Boolean).join(" · ") || "—"}
          </p>
          {item.shared_from_pass_id ? (
            <span className="mt-1 inline-flex rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
              Shared pass
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "pass_code",
      header: "Pass Code",
      width: "13%",
      render: (item) => (
        <span className="font-mono text-xs font-semibold text-blue-700">{item.pass_code}</span>
      ),
    },
    {
      key: "total_passes",
      header: "Booked / Came",
      width: "14%",
      render: (item) => (
        <div className="text-xs">
          <span className="font-semibold text-slate-800">{item.checked_in_passes}</span>
          <span className="text-slate-500"> / {item.total_passes} came</span>
          <p className="text-[11px] text-slate-500">{item.remaining_passes} remaining</p>
        </div>
      ),
    },
    {
      key: "amount_paid",
      header: "Paid",
      width: "9%",
      render: (item) => (
        <span className="text-xs font-medium text-slate-800">
          {Number(item.amount_paid || 0) > 0 ? `₹${item.amount_paid}` : "Free"}
        </span>
      ),
    },
    {
      key: "last_scanned_by_name",
      header: "Last Scanned By",
      width: "16%",
      render: (item) =>
        item.last_checked_in_at ? (
          <div>
            <p className="text-xs font-medium text-slate-800">
              {item.last_scanned_by_name || "Staff / Admin"}
            </p>
            <p className="text-[11px] text-slate-500">{formatDateTime(item.last_checked_in_at)}</p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Not scanned yet</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      width: "12%",
      render: (item) => (
        <StatusPill
          variant={
            item.checked_in_passes > 0 && item.remaining_passes === 0
              ? "success"
              : item.checked_in_passes > 0
                ? "info"
                : "warning"
          }
          size="xs"
          dot
        >
          {item.status}
        </StatusPill>
      ),
    },
  ];

  const checkinColumns: Column<EventPassReportCheckin>[] = [
    {
      key: "event_title",
      header: "Event",
      width: "20%",
      render: (item) => <span className="text-xs font-semibold text-slate-800">{item.event_title}</span>,
    },
    {
      key: "attendee_name",
      header: "Attendee (Who Came)",
      width: "20%",
      render: (item) => (
        <div>
          <p className="text-xs font-semibold text-slate-800">{item.attendee_name || "Member"}</p>
          {item.attendee_mobile ? (
            <p className="text-[11px] text-slate-500">{item.attendee_mobile}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "pass_code",
      header: "Pass Code",
      width: "14%",
      render: (item) => (
        <span className="font-mono text-xs font-semibold text-blue-700">{item.pass_code}</span>
      ),
    },
    {
      key: "admitted_count",
      header: "Admitted",
      width: "10%",
      render: (item) => (
        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
          +{item.admitted_count}
        </span>
      ),
    },
    {
      key: "scanned_by_name",
      header: "Scanned By",
      width: "18%",
      render: (item) => (
        <div>
          <p className="text-xs font-semibold text-slate-800">{item.scanned_by_name || "—"}</p>
          {item.scanned_by_email && item.scanned_by_email !== item.scanned_by_name ? (
            <p className="text-[11px] text-slate-500">{item.scanned_by_email}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "checked_in_at",
      header: "Scanned At",
      width: "18%",
      render: (item) => (
        <div>
          <p className="text-xs text-slate-700">{formatDateTime(item.checked_in_at)}</p>
          {item.notes ? <p className="text-[11px] text-slate-500">{item.notes}</p> : null}
        </div>
      ),
    },
  ];

  const summary = report?.summary;

  if (!isAuthorized) {
    return <AccessRestricted moduleName="Event Report" showAction />;
  }

  if (!selectedEventId) {
    return (
      <EmptyState
        icon={Ticket}
        title="Select an event to view its report"
        description="Open an event from the Events page and click Show Event Report to inspect its passes and check-ins."
        action={
          <Button type="button" onClick={() => navigate(FEATURES.EVENTS.FEATURE_PATH)}>
            <ArrowLeft size={15} className="mr-1.5" /> Back to Events
          </Button>
        }
        className="min-h-[380px]"
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => navigate(FEATURES.EVENTS.FEATURE_PATH)}
            title="Back to events"
          >
            <ArrowLeft size={18} />
          </Button>
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              {selectedEvent?.title || "Event Pass Report"}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Event pass bookings, check-ins, and scan logs
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">Total Booked</p>
          <p className="mt-1 text-2xl font-bold text-blue-950">{summary?.total_passes_booked ?? 0}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">Came (Checked In)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-950">{summary?.total_checked_in ?? 0}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">Remaining</p>
          <p className="mt-1 text-2xl font-bold text-amber-950">{summary?.total_remaining ?? 0}</p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">Total Scans</p>
          <p className="mt-1 text-2xl font-bold text-indigo-950">{summary?.total_scans ?? 0}</p>
        </div>
        <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-700">Revenue</p>
          <p className="mt-1 text-2xl font-bold text-violet-950">₹{summary?.total_revenue ?? 0}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab === "booked" && (
            <div className="w-48">
              <Select
                value={attendanceFilter}
                onValueChange={setAttendanceFilter}
                options={[
                  { value: "ALL", label: "All Passes" },
                  { value: "CHECKED_IN", label: "Checked In (Came)" },
                  { value: "NOT_CAME", label: "Not Checked In" },
                ]}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="w-72">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search attendee, pass code, scanner..."
              leftIcon={<Search size={15} />}
            />
          </div>
          <Button type="button" variant="outline" onClick={exportCsv}>
            <Download size={15} /> Export CSV
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="booked" className="gap-1.5">
            <Ticket size={14} /> Booked Passes ({filteredPasses.length})
          </TabsTrigger>
          <TabsTrigger value="checkins" className="gap-1.5">
            <QrCode size={14} /> Scan & Check-In Logs ({filteredCheckins.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="booked" className="mt-4">
          <DataTable
            data={filteredPasses}
            columns={passColumns}
            density="compact"
            isLoading={reportQuery.isLoading}
            enablePagination
            pagination={{ isServer: false, pageSize: 10, pageSizeOptions: [10, 25, 50] }}
            emptyTitle="No booked event passes"
            emptyMessage="Event pass bookings will appear here."
          />
        </TabsContent>

        <TabsContent value="checkins" className="mt-4">
          <DataTable
            data={filteredCheckins}
            columns={checkinColumns}
            density="compact"
            isLoading={reportQuery.isLoading}
            enablePagination
            pagination={{ isServer: false, pageSize: 10, pageSizeOptions: [10, 25, 50] }}
            emptyTitle="No scan or check-in logs"
            emptyMessage="Event pass scans and check-ins will appear here."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default EventPassReportPage;
