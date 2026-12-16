import React, { useState } from "react";
import { LogIn } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog, DataTable, StatusPill, type Column } from "@/components/common";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl } from "@/lib/cloudUploader";
import { useCheckInDeliveryMutation } from "../api";
import type { DeliveryRow } from "../types";

interface DeliveryGateRequestTableProps {
  requests: DeliveryRow[];
  isLoading: boolean;
}

const formatRequestedAt = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : "—";

const statusVariant = (status: string) => {
  if (status === "Approved") return "success";
  if (status === "Denied") return "danger";
  return "warning";
};

export const DeliveryGateRequestTable: React.FC<DeliveryGateRequestTableProps> = ({
  requests,
  isLoading,
}) => {
  const [selectedRequest, setSelectedRequest] = useState<DeliveryRow | null>(null);
  const [checkInDelivery, checkInState] = useCheckInDeliveryMutation();

  const confirmCheckIn = async () => {
    if (!selectedRequest) return;
    try {
      await checkInDelivery({
        deliveryId: selectedRequest.id,
        handling_preference:
          selectedRequest.handling_preference === "Collected at Gate"
            ? "Collected at Gate"
            : "Inside Premises",
        package_photo_url: selectedRequest.package_photo_url || undefined,
      }).unwrap();
      toast.success(
        selectedRequest.handling_preference === "Collected at Gate"
          ? "Package recorded as collected at gate"
          : `${selectedRequest.company_name || "Delivery"} checked in`,
      );
      setSelectedRequest(null);
    } catch (error: any) {
      toast.error(error?.data?.detail || "Unable to check in this delivery");
    }
  };

  const columns: Column<DeliveryRow>[] = [
    {
      key: "company_name",
      header: "Delivery",
      width: "18%",
      render: (request) => (
        <div>
          <p className="text-xs font-semibold text-slate-800">
            {request.company_name || request.delivery_type}
          </p>
          <p className="text-[11px] text-slate-500">{request.delivery_type}</p>
        </div>
      ),
    },
    {
      key: "delivery_person_name",
      header: "Delivery person",
      width: "18%",
      render: (request) => (
        <div>
          <p className="text-xs text-slate-800">{request.delivery_person_name || "—"}</p>
          {request.mobile ? <p className="text-[11px] text-slate-500">{request.mobile}</p> : null}
        </div>
      ),
    },
    {
      key: "unit_number",
      header: "Destination",
      width: "16%",
      render: (request) =>
        `${request.block_name ? `${request.block_name} · ` : ""}Unit ${request.unit_number || "—"}`,
    },
    {
      key: "handling_preference",
      header: "Handling",
      width: "14%",
      render: (request) => (
        <span className="text-xs text-slate-600">
          {request.handling_preference === "Collected at Gate" ? "Keep at gate" : "Allow inside"}
        </span>
      ),
    },
    {
      key: "package_photo_url",
      header: "Photo",
      width: "8%",
      sortable: false,
      render: (request) =>
        request.package_photo_url ? (
          <a
            href={resolveMediaUrl(request.package_photo_url)}
            target="_blank"
            rel="noreferrer"
            className="text-blue-700 underline"
          >
            View
          </a>
        ) : (
          "—"
        ),
    },
    {
      key: "status",
      header: "Status",
      width: "12%",
      render: (request) => (
        <StatusPill variant={statusVariant(request.status)} size="xs" dot>
          {request.status}
        </StatusPill>
      ),
    },
    {
      key: "created_at",
      header: "Requested",
      width: "16%",
      render: (request) => formatRequestedAt(request.created_at),
    },
    {
      key: "actions",
      header: "Action",
      width: "150px",
      sortable: false,
      className: "text-right",
      headerClassName: "justify-end text-right",
      render: (request) => (
        <div className="flex justify-end">
          {request.status === "Approved" ? (
            <Button type="button" size="sm" onClick={() => setSelectedRequest(request)}>
              <LogIn size={14} />{" "}
              {request.handling_preference === "Collected at Gate" ? "Keep at Gate" : "Check In"}
            </Button>
          ) : (
            <StatusPill variant={statusVariant(request.status)} size="xs" dot>
              {request.status === "Pending" ? "Awaiting approval" : "Rejected"}
            </StatusPill>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <DataTable
        data={requests}
        columns={columns}
        density="compact"
        enableGlobalFilter
        searchKeys={[
          "company_name",
          "delivery_type",
          "delivery_person_name",
          "mobile",
          "unit_number",
          "block_name",
          "status",
        ]}
        searchPlaceholder="Search delivery gate requests..."
        enablePagination
        pagination={{ isServer: false, pageSize: 10, pageSizeOptions: [10, 25, 50] }}
        isLoading={isLoading}
        emptyTitle="No gate requests"
        emptyMessage="Submitted delivery approval requests will appear here until they are checked in."
      />
      <ConfirmDialog
        isOpen={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        onConfirm={confirmCheckIn}
        title={
          selectedRequest?.handling_preference === "Collected at Gate"
            ? "Record Gate Collection"
            : "Check In Delivery"
        }
        description={
          selectedRequest
            ? `Proceed with ${selectedRequest.company_name || "delivery"} for Unit ${selectedRequest.unit_number || "—"}?`
            : undefined
        }
        confirmText={
          selectedRequest?.handling_preference === "Collected at Gate"
            ? "Keep at Gate"
            : "Check In"
        }
        isLoading={checkInState.isLoading}
      />
    </>
  );
};

export default DeliveryGateRequestTable;
