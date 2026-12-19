import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AccessRestricted, ConfirmDialog, DataTable, LoadingSpinner, StatusPill, type Column } from "@/components/common";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { isResidentVisitorRole, isVisitorOperationsRole } from "@/constants/roleCodes";
import { FEATURES } from "@/constants/featureCodes";
import { usePageHeader } from "@/hooks/usePageHeader";
import { usePermission } from "@/hooks/usePermission";
import { resolveMediaUrl } from "@/lib/cloudUploader";
import {
  useCheckOutVisitorMutation,
  useCompleteDeliveryMutation,
  useGetActiveDeliveriesQuery,
  useGetDeliveryHistoryQuery,
  useGetResidentDeliveriesQuery,
  useGetResidentDeliveryRequestHistoryQuery,
  useGetSecurityDeliveryRequestHistoryQuery,
  useGetSecurityDeliveryRequestsQuery,
  useGetVisitorCheckinsQuery,
  useGetVisitorCheckoutsQuery,
  useGetVisitorHistoryQuery,
} from "../api";
import { DeliveryGateRequestTable, VisitorCheckoutButton } from "../components";
import { DeliveryFormModal } from "../components/DeliveryFormModal";
import type { DeliveryRow } from "../types";

type Mode = "checkin" | "checkout" | "history" | "delivery" | "delivery-history";

export interface VisitorOperationsPageProps { mode: Mode; }

const formatDate = (value?: string | null) => (value ? new Date(value).toLocaleString() : "—");

const requestStatusVariant = (status: string) => {
  if (status === "Approved" || status === "Completed" || status === "Collected at Gate") return "success";
  if (status === "Denied") return "danger";
  if (status === "Inside Premises") return "info";
  return "warning";
};

export const VisitorOperationsPage: React.FC<VisitorOperationsPageProps> = ({ mode }) => {
  const { account } = useAuth();
  const isSecurity = isVisitorOperationsRole(account?.role_code);
  const isResident = isResidentVisitorRole(account?.role_code);
  const { canView, canUpdate, isLoading: permissionLoading } = usePermission();
  const activePermission = usePermission(FEATURES.ACTIVE_DELIVERIES.FEATURE_CODE);
  const legacyCreatePermission = usePermission(FEATURES.NEW_DELIVERY.FEATURE_CODE);
  const canCreateDelivery = activePermission.canCreate || legacyCreatePermission.canCreate;
  const [searchParams, setSearchParams] = useSearchParams();
  const isNewDeliveryOpen = mode === "delivery" && searchParams.get("new") === "1" && canCreateDelivery;
  const [checkoutDelivery, setCheckoutDelivery] = useState<DeliveryRow | null>(null);
  const [deliveryTab, setDeliveryTab] = useState("active");
  const [historyTab, setHistoryTab] = useState("entries");

  usePageHeader({
    title: mode === "delivery" ? "Active Deliveries" : mode === "delivery-history" ? "Delivery History" : "Visitor Gate Operations",
    description: mode === "delivery"
      ? "View deliveries inside and send approval requests for new arrivals."
      : mode === "delivery-history"
        ? isSecurity
          ? "Review deliveries and gate approval requests sent from the gate."
          : "Review deliveries and gate approval requests for your unit."
        : "Review gate activity.",
  });

  const checkins = useGetVisitorCheckinsQuery(undefined, { skip: !isSecurity || mode !== "checkin" });
  const checkouts = useGetVisitorCheckoutsQuery(undefined, { skip: !isSecurity || mode !== "checkout" });
  const history = useGetVisitorHistoryQuery(undefined, { skip: !isSecurity || mode !== "history" });
  const deliveries = useGetActiveDeliveriesQuery(undefined, {
    skip: !isSecurity || !canView || mode !== "delivery",
  });
  const deliveryRequests = useGetSecurityDeliveryRequestsQuery(undefined, {
    skip: !isSecurity || !canView || mode !== "delivery",
    pollingInterval: isSecurity && canView && mode === "delivery" ? 5000 : 0,
  });
  const deliveryHistory = useGetDeliveryHistoryQuery(undefined, {
    skip: !isSecurity || !canView || mode !== "delivery-history",
  });
  const residentDeliveries = useGetResidentDeliveriesQuery(undefined, {
    skip: !isResident || !canView || mode !== "delivery-history",
  });
  const securityRequestHistory = useGetSecurityDeliveryRequestHistoryQuery(undefined, {
    skip: !isSecurity || !canView || mode !== "delivery-history",
  });
  const residentRequestHistory = useGetResidentDeliveryRequestHistoryQuery(undefined, {
    skip: !isResident || !canView || mode !== "delivery-history",
  });
  const [checkOutVisitor, { isLoading: isCheckingOut }] = useCheckOutVisitorMutation();
  const [completeDelivery, { isLoading: isCompleting }] = useCompleteDeliveryMutation();

  if (mode === "delivery-history") {
    if (!isSecurity && !isResident) return <AccessRestricted moduleName="Delivery History" showAction />;
  } else if (!isSecurity) {
    return <AccessRestricted moduleName={mode === "delivery" ? "Delivery" : "Visitor Management"} showAction />;
  }
  if (permissionLoading) return <LoadingSpinner />;
  if ((mode === "delivery" || mode === "delivery-history") && !canView) {
    return <AccessRestricted moduleName="Delivery" showAction />;
  }
  const isLoading =
    checkins.isLoading ||
    checkouts.isLoading ||
    history.isLoading ||
    deliveries.isLoading ||
    deliveryHistory.isLoading ||
    residentDeliveries.isLoading;
  if (isLoading) return <div className="flex h-64 items-center justify-center"><LoadingSpinner /></div>;
  const visitors = mode === "checkin" ? checkins.data?.visitors || [] : mode === "checkout" ? checkouts.data?.visitors || [] : history.data?.visitors || [];
  const deliveryRows =
    mode === "delivery"
      ? deliveries.data?.deliveries || []
      : isSecurity
        ? deliveryHistory.data?.deliveries || []
        : residentDeliveries.data?.deliveries || [];
  const deliveryRequestRows = deliveryRequests.data?.requests || [];
  const activeDeliveryRequestCount = deliveryRequestRows.filter(
    (request) => request.status === "Pending" || request.status === "Approved",
  ).length;
  const deliveryRequestHistoryRows = isSecurity
    ? securityRequestHistory.data?.requests || []
    : residentRequestHistory.data?.requests || [];

  const deliveryColumns: Column<DeliveryRow>[] = [
    {
      key: "company_name",
      header: "Delivery",
      width: "14%",
      render: (delivery) => (
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-800" title={delivery.company_name || delivery.delivery_type}>{delivery.company_name || delivery.delivery_type}</p>
          <p className="truncate text-slate-500">{delivery.delivery_type}</p>
        </div>
      ),
    },
    {
      key: "delivery_person_name",
      header: "Delivery person",
      width: "14%",
      render: (delivery) => (
        <div className="min-w-0">
          <p className="truncate" title={delivery.delivery_person_name || undefined}>{delivery.delivery_person_name || "—"}</p>
          {delivery.mobile && <p className="truncate text-slate-500">{delivery.mobile}</p>}
        </div>
      ),
    },
    {
      key: "unit_number",
      header: "Address",
      width: "14%",
      render: (delivery) => `${delivery.block_name || "Block"} / ${delivery.unit_number || "—"}`,
    },
    {
      key: "check_in",
      header: "Arrived",
      width: "14%",
      render: (delivery) => formatDate(delivery.check_in),
    },
    ...(mode === "delivery-history" ? [{
      key: "check_out",
      header: "Checked out",
      width: "17%",
      render: (delivery: DeliveryRow) => formatDate(delivery.check_out),
    }] : []),
    {
      key: "status",
      header: "Status",
      width: "10%",
      render: (delivery) => (
        <StatusPill variant={requestStatusVariant(delivery.status)} size="xs" dot>
          {delivery.status}
        </StatusPill>
      ),
    },
    {
      key: "gate",
      header: "Gate",
      width: "9%",
      render: (delivery) => delivery.gate || "—",
    },
    {
      key: "package_photo_url",
      header: "Photo",
      width: "8%",
      sortable: false,
      render: (delivery) => delivery.package_photo_url ? (
        <a href={resolveMediaUrl(delivery.package_photo_url)} target="_blank" rel="noreferrer"
          className="text-blue-700 underline">
          View
        </a>
      ) : "—",
    },
    ...(mode === "delivery" && canUpdate ? [{
      key: "actions",
      header: "Action",
      width: "130px",
      sortable: false,
      className: "text-right",
      headerClassName: "justify-end text-right",
      render: (delivery: DeliveryRow) => (
        <div className="flex justify-end">
          <Button size="sm" disabled={isCompleting} onClick={() => setCheckoutDelivery(delivery)}>
            <Icon name="LogOut" size={15} aria-hidden="true" />
            Check out
          </Button>
        </div>
      ),
    }] : []),
  ];

  const requestHistoryColumns: Column<DeliveryRow>[] = [
    {
      key: "company_name",
      header: "Delivery",
      width: "20%",
      render: (request) => (
        <div>
          <p className="text-xs font-semibold text-slate-800">{request.company_name || request.delivery_type}</p>
          <p className="text-[11px] text-slate-500">{request.delivery_type}</p>
        </div>
      ),
    },
    {
      key: "unit_number",
      header: isSecurity ? "Sent To" : "For Your Unit",
      width: "18%",
      render: (request) => `${request.block_name || "Block"} / ${request.unit_number || "—"}`,
    },
    {
      key: "handling_preference",
      header: "Handling",
      width: "16%",
      render: (request) =>
        request.status === "Pending"
          ? "Awaiting HO"
          : request.handling_preference === "Collected at Gate"
            ? "Keep at gate"
            : "Allow inside",
    },
    {
      key: "status",
      header: "Request Status",
      width: "16%",
      render: (request) => (
        <StatusPill variant={requestStatusVariant(request.status)} size="xs" dot>
          {request.status}
        </StatusPill>
      ),
    },
    {
      key: "created_at",
      header: "Requested At",
      width: "20%",
      render: (request) => formatDate(request.created_at),
    },
  ];

  if (mode === "delivery") return (
    <div className="space-y-4">
      <Tabs value={deliveryTab} onValueChange={setDeliveryTab} className="space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <TabsList className="h-10 rounded-xl bg-slate-100 p-1">
            <TabsTrigger value="active" className="rounded-lg px-4 py-1.5 text-xs font-semibold">
              Active Deliveries
            </TabsTrigger>
            <TabsTrigger value="requests" className="rounded-lg px-4 py-1.5 text-xs font-semibold">
              Gate Requests
              {activeDeliveryRequestCount > 0 ? (
                <span className="ml-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                  {activeDeliveryRequestCount}
                </span>
              ) : null}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="active" className="mt-0 focus-visible:outline-none">
          {deliveries.isError ? (
            <p className="text-sm text-red-600">Unable to load deliveries. Please try again.</p>
          ) : (
            <DataTable
              data={deliveryRows}
              columns={deliveryColumns}
              density="compact"
              className="[&_table]:!min-w-0"
              tableContainerClassName="overflow-x-hidden"
              enableGlobalFilter
              enableSorting
              searchKeys={["company_name", "delivery_type", "delivery_person_name", "mobile", "block_name", "unit_number", "status", "gate"]}
              searchPlaceholder="Search deliveries..."
              pagination={{ isServer: false, pageSize: 15, pageSizeOptions: [15, 25, 50] }}
              emptyTitle="No active deliveries"
              emptyMessage="Checked-in deliveries inside the premises will appear here."
              headerActions={canCreateDelivery ? (
                <Button onClick={() => setSearchParams({ new: "1" })}>New delivery</Button>
              ) : undefined}
            />
          )}
        </TabsContent>

        <TabsContent value="requests" className="mt-0 focus-visible:outline-none">
          <DeliveryGateRequestTable
            requests={deliveryRequestRows}
            isLoading={deliveryRequests.isLoading}
          />
        </TabsContent>
      </Tabs>

      <DeliveryFormModal
        isOpen={isNewDeliveryOpen}
        onClose={() => setSearchParams({}, { replace: true })}
        onCreated={() => setDeliveryTab("requests")}
      />
      <ConfirmDialog
        isOpen={Boolean(checkoutDelivery)}
        onClose={() => setCheckoutDelivery(null)}
        onConfirm={async () => {
          if (!checkoutDelivery) return;
          try {
            await completeDelivery(checkoutDelivery.id).unwrap();
            toast.success("Delivery person checked out");
            setCheckoutDelivery(null);
          } catch {
            toast.error("Unable to check out delivery person");
          }
        }}
        title="Check out delivery person?"
        description={checkoutDelivery ? (
          `Record the departure of ${checkoutDelivery.delivery_person_name || checkoutDelivery.company_name || "this delivery person"} from ${checkoutDelivery.block_name || "Block"} / ${checkoutDelivery.unit_number || "—"}? The delivery will move to History.`
        ) : undefined}
        confirmText="Check out"
        variant="default"
        icon={<Icon name="LogOut" size={18} aria-hidden="true" />}
        isLoading={isCompleting}
      />
    </div>
  );

  if (mode === "delivery-history") return (
    <Tabs value={historyTab} onValueChange={setHistoryTab} className="space-y-4">
      <div className="border-b border-slate-200 pb-3">
        <TabsList className="h-10 rounded-xl bg-slate-100 p-1">
          <TabsTrigger value="entries" className="rounded-lg px-4 py-1.5 text-xs font-semibold">
            Delivery Entries
          </TabsTrigger>
          <TabsTrigger value="requests" className="rounded-lg px-4 py-1.5 text-xs font-semibold">
            Gate Request History
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="entries" className="mt-0 focus-visible:outline-none">
        {(isSecurity ? deliveryHistory.isError : residentDeliveries.isError) ? (
          <p className="text-sm text-red-600">Unable to load deliveries. Please try again.</p>
        ) : (
          <DataTable
            data={deliveryRows}
            columns={deliveryColumns}
            density="compact"
            className="[&_table]:!min-w-0"
            tableContainerClassName="overflow-x-hidden"
            enableGlobalFilter
            enableSorting
            searchKeys={["company_name", "delivery_type", "delivery_person_name", "mobile", "block_name", "unit_number", "status", "gate"]}
            searchPlaceholder="Search deliveries..."
            pagination={{ isServer: false, pageSize: 15, pageSizeOptions: [15, 25, 50] }}
            emptyTitle="No delivery history"
            emptyMessage="Checked-out deliveries and gate handoffs will appear here."
          />
        )}
      </TabsContent>

      <TabsContent value="requests" className="mt-0 focus-visible:outline-none">
        <DataTable
          data={deliveryRequestHistoryRows}
          columns={requestHistoryColumns}
          density="compact"
          className="[&_table]:!min-w-0"
          tableContainerClassName="overflow-x-hidden"
          enableGlobalFilter
          enableSorting
          searchKeys={["company_name", "delivery_type", "block_name", "unit_number", "status"]}
          searchPlaceholder="Search delivery request history..."
          pagination={{ isServer: false, pageSize: 15, pageSizeOptions: [15, 25, 50] }}
          isLoading={securityRequestHistory.isLoading || residentRequestHistory.isLoading}
          emptyTitle="No gate request history"
          emptyMessage={
            isSecurity
              ? "Delivery requests sent from the gate will appear here."
              : "Delivery requests received for your unit will appear here."
          }
        />
      </TabsContent>
    </Tabs>
  );

  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-lg font-semibold text-slate-800">{mode === "checkin" ? "Visitors currently inside" : mode === "checkout" ? "Recent visitor check-outs" : "Visitor history"}</h2><div className="space-y-3">{visitors.map((visitor) => <div key={visitor.log_id || visitor.pass_id} className="flex items-center justify-between rounded-xl border border-slate-100 p-4"><div><p className="font-medium text-slate-800">{visitor.visitor_name}</p><p className="text-sm text-slate-500">Unit {visitor.unit_number || "—"} · {visitor.mobile} · In {formatDate(visitor.check_in)}{visitor.check_out ? ` · Out ${formatDate(visitor.check_out)}` : ""}</p></div>{mode === "checkin" && visitor.log_id && <VisitorCheckoutButton disabled={isCheckingOut} onClick={async () => { try { await checkOutVisitor(visitor.log_id).unwrap(); toast.success("Visitor checked out"); } catch { toast.error("Unable to check out visitor"); } }} />}</div>)}{!visitors.length && <p className="py-10 text-center text-sm text-slate-500">No visitors found.</p>}</div></div>;
};

export default VisitorOperationsPage;
