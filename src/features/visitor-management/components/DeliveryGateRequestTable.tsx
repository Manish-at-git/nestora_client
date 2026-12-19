import React, { useState } from "react";
import { Camera, LogIn } from "lucide-react";
import { toast } from "sonner";
import {
  ConfirmDialog,
  DataTable,
  FileUploadZone,
  FormField,
  FormModal,
  StatusPill,
  type Column,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl, uploadMediaAsset } from "@/lib/cloudUploader";
import { useCheckInDeliveryMutation } from "../api";
import { CameraCaptureModal, isCameraSupported } from "./CameraCaptureModal";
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
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [checkInDelivery, checkInState] = useCheckInDeliveryMutation();

  const isGateCollection = selectedRequest?.handling_preference === "Collected at Gate";

  const openActionModal = (request: DeliveryRow) => {
    setSelectedRequest(request);
    setPhotoUrl(request.package_photo_url || "");
    setPhotoError("");
  };

  const closeActionModal = () => {
    if (checkInState.isLoading || uploading) return;
    setSelectedRequest(null);
    setPhotoUrl("");
    setPhotoError("");
  };

  const confirmCheckIn = async () => {
    if (!selectedRequest) return;
    if (isGateCollection && !photoUrl) {
      setPhotoError("Add a package photo");
      return;
    }
    try {
      await checkInDelivery({
        deliveryId: selectedRequest.id,
        handling_preference: isGateCollection ? "Collected at Gate" : "Inside Premises",
        package_photo_url: isGateCollection ? photoUrl : undefined,
      }).unwrap();
      toast.success(
        isGateCollection
          ? "Package recorded as collected at gate"
          : `${selectedRequest.company_name || "Delivery"} checked in`,
      );
      setSelectedRequest(null);
      setPhotoUrl("");
      setPhotoError("");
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
          {request.status === "Pending"
            ? "Awaiting HO"
            : request.handling_preference === "Collected at Gate"
              ? "Keep at gate"
              : "Allow inside"}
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
            <Button type="button" size="sm" onClick={() => openActionModal(request)}>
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
        isOpen={Boolean(selectedRequest) && !isGateCollection}
        onClose={closeActionModal}
        onConfirm={confirmCheckIn}
        title="Check In Delivery"
        description={
          selectedRequest
            ? `Proceed with ${selectedRequest.company_name || "delivery"} for Unit ${selectedRequest.unit_number || "—"}?`
            : undefined
        }
        confirmText="Check In"
        isLoading={checkInState.isLoading}
      />
      <FormModal
        isOpen={Boolean(selectedRequest) && isGateCollection}
        onClose={closeActionModal}
        title="Record Gate Collection"
        description={
          selectedRequest
            ? `Upload or capture a photo of the ${selectedRequest.company_name || "delivery"} package for Unit ${selectedRequest.unit_number || "—"}.`
            : undefined
        }
        onSubmit={() => void confirmCheckIn()}
        isSubmitting={checkInState.isLoading}
        submitText="Keep at Gate"
        loadingText="Saving..."
        submitDisabled={uploading || checkInState.isLoading}
        cancelText="Cancel"
        onCancel={closeActionModal}
        preventOutsideClose={uploading || checkInState.isLoading}
      >
        <FormField
          label="Package photo"
          required
          error={photoError}
          helperText="Take a photo with the camera or choose an image of the package."
        >
          <div className="space-y-2.5">
            {isCameraSupported() && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading || checkInState.isLoading}
                  onClick={() => setIsCameraOpen(true)}
                >
                  <Camera size={15} /> Open Camera
                </Button>
              </div>
            )}
            <FileUploadZone
              value={photoUrl}
              onChange={(url) => {
                setPhotoUrl(url);
                setPhotoError("");
              }}
              onUpload={async (file) => {
                const result = await uploadMediaAsset(file);
                if (!result.ok || !result.url) throw new Error("Unable to upload package photo");
                return result.url;
              }}
              onUploadingChange={setUploading}
              onError={(message) => {
                if (message) setPhotoUrl("");
              }}
              accept="image/*"
              maxSizeMB={10}
              label="Upload package photo"
              disabled={checkInState.isLoading}
            />
          </div>
        </FormField>
      </FormModal>
      <CameraCaptureModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        isUploading={uploading}
        onCapture={async (file) => {
          setUploading(true);
          try {
            const result = await uploadMediaAsset(file);
            if (!result.ok || !result.url) {
              toast.error("Unable to upload package photo");
              return;
            }
            setPhotoUrl(result.url);
            setPhotoError("");
            toast.success("Package photo captured");
          } catch {
            toast.error("Unable to upload package photo");
          } finally {
            setUploading(false);
          }
        }}
      />
    </>
  );
};

export default DeliveryGateRequestTable;
