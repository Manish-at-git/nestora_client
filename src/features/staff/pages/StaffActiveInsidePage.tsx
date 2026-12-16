import { useState } from "react";
import { toast } from "sonner";
import { AccessRestricted, DataTable, LoadingSpinner, type Column } from "@/components/common";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FEATURES } from "@/constants/featureCodes";
import { usePageHeader } from "@/hooks/usePageHeader";
import { usePermission } from "@/hooks/usePermission";
import { useCheckOutStaffMutation, useGetActiveStaffInsideQuery } from "../api";
import { StaffCheckInModal, StaffScannerModal } from "../components";
import type { StaffAttendance } from "../types";

export function StaffActiveInsidePage() {
  usePageHeader({
    title: "Active Staff",
    description: "See staff currently inside, record arrivals, and check out staff who leave.",
  });
  const { canView, canUpdate, isLoading } = usePermission(FEATURES.ACTIVE_INSIDE.FEATURE_CODE);
  const [entryOpen, setEntryOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);
  const active = useGetActiveStaffInsideQuery(undefined, {
    skip: !canView,
    refetchOnMountOrArgChange: true,
  });
  const [checkOut] = useCheckOutStaffMutation();

  if (isLoading) return <LoadingSpinner />;
  if (!canView) return <AccessRestricted moduleName="Active Staff" showAction />;

  const checkOutStaff = async (staffId: string) => {
    setCheckingOutId(staffId);
    try {
      const attendance = await checkOut({ staffId }).unwrap();
      toast.success(`${attendance.staff_name} checked out`);
    } catch {
      toast.error("Unable to check out staff. Refresh the list and try again.");
    } finally {
      setCheckingOutId(null);
    }
  };

  const columns: Column<StaffAttendance>[] = [
    {
      key: "staff_name",
      header: "Staff member",
      width: "20%",
      render: (staff) => <span className="block truncate font-semibold text-slate-800" title={staff.staff_name}>{staff.staff_name}</span>,
    },
    { key: "staff_code", header: "Staff ID", width: "15%" },
    { key: "designation", header: "Work type", width: "17%" },
    {
      key: "check_in_at",
      header: "Checked in",
      width: "20%",
      render: (staff) => new Date(staff.check_in_at).toLocaleString(),
    },
    { key: "gate", header: "Gate", width: "10%", render: (staff) => staff.gate || "—" },
    ...(canUpdate ? [{
      key: "actions",
      header: "Action",
      width: "18%",
      sortable: false,
      className: "text-right",
      headerClassName: "text-right",
      render: (staff: StaffAttendance) => (
        <Button
          type="button"
          size="sm"
          disabled={checkingOutId !== null}
          onClick={() => void checkOutStaff(staff.staff_id)}
        >
          <Icon name="LogOut" size={15} aria-hidden="true" />
          {checkingOutId === staff.staff_id ? "Checking out…" : "Check out"}
        </Button>
      ),
    }] : []),
  ];

  return (
    <>
      {active.isError ? (
        <p className="text-sm text-red-600">Unable to load active staff.</p>
      ) : (
        <DataTable
          data={active.data || []}
          columns={columns}
          density="compact"
          className="[&_table]:!min-w-0"
          tableContainerClassName="overflow-x-hidden"
          enableGlobalFilter
          enableSorting
          searchKeys={["staff_name", "staff_code", "designation", "association_name", "gate"]}
          searchPlaceholder="Search active staff..."
          pagination={{ isServer: false, pageSize: 10, pageSizeOptions: [10, 25, 50] }}
          isLoading={active.isLoading}
          emptyTitle="No staff currently inside"
          headerActions={canUpdate ? (
            <>
              <Button type="button" onClick={() => setEntryOpen(true)}>Add staff entry</Button>
              <Button type="button" variant="outline" onClick={() => setScannerOpen(true)}>
                Scan Staff QR
              </Button>
            </>
          ) : undefined}
        />
      )}
      {canUpdate && (
        <>
          <StaffCheckInModal isOpen={entryOpen} onClose={() => setEntryOpen(false)} />
          <StaffScannerModal isOpen={scannerOpen} onClose={() => setScannerOpen(false)} />
        </>
      )}
    </>
  );
}
