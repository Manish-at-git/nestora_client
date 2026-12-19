import React, { useEffect } from "react";
import { Check, PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { AccessRestricted, DataTable, LoadingSpinner, type Column } from "@/components/common";
import { Button } from "@/components/ui/button";
import { FEATURES } from "@/constants/featureCodes";
import { isResidentVisitorRole } from "@/constants/roleCodes";
import { useAuth } from "@/context/AuthContext";
import { usePageHeader } from "@/hooks/usePageHeader";
import { usePermission } from "@/hooks/usePermission";
import { resolveMediaUrl } from "@/lib/cloudUploader";
import { listenSocketMessage } from "@/services/realtime";
import {
  useApproveDeliveryRequestMutation,
  useGetResidentPendingDeliveriesQuery,
} from "../api";
import type { DeliveryRow } from "../types";

const formatRequestedAt = (value?: string | null) =>
  value ? new Date(value).toLocaleString() : "—";

export const DeliveryApprovalsPage: React.FC = () => {
  const { account } = useAuth();
  const isResident = isResidentVisitorRole(account?.role_code);
  const { canView, isLoading: isPermissionLoading } = usePermission(
    FEATURES.DELIVERY_APPROVALS.FEATURE_CODE,
  );
  const pendingQuery = useGetResidentPendingDeliveriesQuery(undefined, {
    skip: !isResident || !canView,
  });
  const [approve, approveState] = useApproveDeliveryRequestMutation();

  usePageHeader({
    title: "Delivery Approvals",
    description: "Decide whether incoming deliveries at the gate should be allowed inside or kept at the gate.",
  });

  useEffect(() => {
    if (!isResident || !canView) return;

    return listenSocketMessage((event) => {
      const notification = event.notification as { type?: string } | undefined;
      if (event.type === "notification.created" && notification?.type === "delivery") {
        void pendingQuery.refetch();
      }
    });
  }, [isResident, canView, pendingQuery.refetch]);

  if (isPermissionLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isResident || !canView) {
    return <AccessRestricted moduleName="Delivery Approvals" showAction />;
  }

  const processRequest = async (
    deliveryId: string,
    handlingPreference: "Inside Premises" | "Collected at Gate",
  ) => {
    try {
      await approve({ deliveryId, handling_preference: handlingPreference }).unwrap();
      toast.success(
        handlingPreference === "Collected at Gate"
          ? "Delivery set to keep at gate"
          : "Delivery allowed inside",
      );
    } catch (error: any) {
      toast.error(error?.data?.detail || "Unable to process the delivery request");
    }
  };

  const columns: Column<DeliveryRow>[] = [
    {
      key: "company_name",
      header: "Delivery",
      width: "22%",
      sortable: false,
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
      header: "Delivery Person",
      width: "20%",
      sortable: false,
      render: (request) => (
        <div>
          <p className="text-xs text-slate-800">{request.delivery_person_name || "—"}</p>
          {request.mobile ? <p className="text-[11px] text-slate-500">{request.mobile}</p> : null}
        </div>
      ),
    },
    {
      key: "package_photo_url",
      header: "Photo",
      width: "12%",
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
      key: "created_at",
      header: "Requested At",
      width: "16%",
      sortable: false,
      render: (request) => formatRequestedAt(request.created_at),
    },
    {
      key: "actions",
      header: "Decision",
      width: "16%",
      sortable: false,
      className: "text-right",
      headerClassName: "justify-end text-right",
      render: (request) => (
        <div className="flex items-center justify-end gap-2 whitespace-nowrap">
          <Button
            type="button"
            size="sm"
            disabled={approveState.isLoading}
            onClick={() => processRequest(request.id, "Inside Premises")}
          >
            <Check size={14} /> Allow inside
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={approveState.isLoading}
            onClick={() => processRequest(request.id, "Collected at Gate")}
          >
            <PackageCheck size={14} /> Keep at gate
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      data={pendingQuery.data?.requests || []}
      columns={columns}
      density="compact"
      isLoading={pendingQuery.isLoading}
      emptyTitle="No pending delivery approvals"
      emptyMessage="New delivery approval requests from security will appear here."
      enableColumnFilters={false}
      enableSorting={false}
    />
  );
};

export default DeliveryApprovalsPage;
