import { useEffect, useState } from "react";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { FileUploadZone, FormField, FormModal, StatusPill } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { uploadMediaAsset } from "@/lib/cloudUploader";
import {
  useCheckInDeliveryMutation,
  useCreateDeliveryMutation,
  useGetDeliveryStatusQuery,
  useLazySearchResidentsQuery,
} from "../api";
import { CameraCaptureModal, isCameraSupported } from "./CameraCaptureModal";
import type { ResidentSearchResult } from "../types";

type DeliveryType = "Courier" | "Food" | "Parcel" | "Other";
type DeliveryStatus = "Inside Premises" | "Collected at Gate";

const deliveryTypes = [
  { value: "Courier", label: "Courier / Mail" },
  { value: "Food", label: "Food Delivery" },
  { value: "Parcel", label: "E-commerce Parcel" },
  { value: "Other", label: "Other" },
];
const companies = ["Amazon", "Flipkart", "Zomato", "Swiggy", "Blinkit", "Zepto", "FedEx", "BlueDart", "Delhivery"];

interface DeliveryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

export function DeliveryFormModal({ isOpen, onClose, onCreated }: DeliveryFormModalProps) {
  const [deliveryType, setDeliveryType] = useState<DeliveryType | "">("");
  const [companyChoice, setCompanyChoice] = useState("");
  const [otherCompany, setOtherCompany] = useState("");
  const [personName, setPersonName] = useState("");
  const [mobile, setMobile] = useState("");
  const [query, setQuery] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");
  const [selectedResident, setSelectedResident] = useState<ResidentSearchResult | null>(null);
  const [status, setStatus] = useState<DeliveryStatus>("Inside Premises");
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [deliveryId, setDeliveryId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [searchResidents, searchState] = useLazySearchResidentsQuery();
  const [createDelivery, createState] = useCreateDeliveryMutation();
  const [checkInDelivery, checkInState] = useCheckInDeliveryMutation();
  const statusQuery = useGetDeliveryStatusQuery(deliveryId || "", {
    skip: !deliveryId,
    pollingInterval: deliveryId ? 5000 : 0,
  });
  const deliveryStatus = String(statusQuery.data?.status || "Pending");
  const isLocked = Boolean(deliveryId);
  const isBusy = uploading || createState.isLoading || checkInState.isLoading;

  const resetForm = () => {
    setDeliveryType("");
    setCompanyChoice("");
    setOtherCompany("");
    setPersonName("");
    setMobile("");
    setQuery("");
    setSearchedQuery("");
    setSelectedResident(null);
    setStatus("Inside Premises");
    setPhotoUrl("");
    setDeliveryId(null);
    setErrors({});
  };

  useEffect(() => {
    if (!isOpen) return;
    resetForm();
  }, [isOpen]);

  const close = () => {
    if (!isBusy) onClose();
  };

  const findResident = async () => {
    const term = query.trim();
    if (term.length < 2) {
      setErrors((current) => ({ ...current, resident: "Enter at least two characters" }));
      return;
    }
    setSelectedResident(null);
    setSearchedQuery("");
    try {
      await searchResidents(term).unwrap();
      setSearchedQuery(term);
    } catch {
      setErrors((current) => ({ ...current, resident: "Unable to search residents" }));
    }
  };

  const submitRequest = async () => {
    const companyName = companyChoice === "Other" ? otherCompany.trim() : companyChoice;
    const nextErrors: Record<string, string> = {};
    if (!deliveryType) nextErrors.deliveryType = "Select a delivery type";
    if (!companyName) nextErrors.company = "Select or enter a company";
    if (mobile && !/^\d{10}$/.test(mobile)) nextErrors.mobile = "Enter a 10 digit mobile number";
    if (!selectedResident) nextErrors.resident = "Select the resident and unit";
    if (status === "Collected at Gate" && !photoUrl) nextErrors.photo = "Add a package photo";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || !deliveryType || !selectedResident) return;

    try {
      const response = await createDelivery({
        unit_id: selectedResident.unit_id,
        delivery_type: deliveryType,
        company_name: companyName,
        delivery_person_name: personName.trim() || undefined,
        mobile: mobile || undefined,
        status,
        gate: "Main Gate",
        package_photo_url: status === "Collected at Gate" ? photoUrl : undefined,
      }).unwrap();
      if (response.id) {
        onCreated?.();
        toast.success("Approval request sent to the resident");
        onClose();
      }
    } catch {
      toast.error("Unable to send delivery approval request. Please try again.");
    }
  };

  const confirmCheckIn = async () => {
    if (!deliveryId) return;
    try {
      await checkInDelivery({
        deliveryId,
        handling_preference: status,
        package_photo_url: status === "Collected at Gate" ? photoUrl : undefined,
      }).unwrap();
      toast.success(
        status === "Collected at Gate"
          ? "Package recorded as collected at gate"
          : "Delivery checked in",
      );
      onClose();
    } catch (error: any) {
      toast.error(error?.data?.detail || "Unable to check in this delivery");
    }
  };

  const isApprovalPending = Boolean(deliveryId) && !["Approved", "Denied"].includes(deliveryStatus);
  const submitText = deliveryId && deliveryStatus === "Approved"
    ? (status === "Collected at Gate" ? "Keep at Gate" : "Check In Delivery")
    : deliveryId && deliveryStatus === "Denied"
      ? "Start New Entry"
      : "Send Approval Request";

  const submit = async () => {
    if (deliveryId && deliveryStatus === "Approved") {
      await confirmCheckIn();
      return;
    }
    if (deliveryId && deliveryStatus === "Denied") {
      resetForm();
      return;
    }
    await submitRequest();
  };

  const residentOptions = searchedQuery === query.trim() && searchedQuery
    ? searchState.data?.residents || []
    : [];

  return (
    <FormModal
      isOpen={isOpen}
      onClose={close}
      title="New delivery"
      description="Find the destination resident, then send a delivery approval request."
      size="2xl"
      bodyClassName="max-h-[72vh] overflow-y-auto"
      onSubmit={() => void submit()}
      isSubmitting={createState.isLoading || checkInState.isLoading}
      submitText={submitText}
      loadingText="Submitting..."
      submitDisabled={uploading || isApprovalPending}
      cancelText="Cancel"
      onCancel={close}
      preventOutsideClose={isBusy}
    >
      <div className="space-y-5">
        {deliveryId ? (
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <span className="text-xs font-medium text-slate-600">
              Resident approval status
            </span>
            <StatusPill status={deliveryStatus}>{deliveryStatus}</StatusPill>
          </div>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Delivery type" required error={errors.deliveryType}>
            <Select value={deliveryType} onValueChange={(value) => {
              setDeliveryType(value as DeliveryType);
              setErrors((current) => ({ ...current, deliveryType: "" }));
            }} options={deliveryTypes} placeholder="Select type" disabled={isBusy || isLocked} />
          </FormField>
          <FormField label="Company or app" required error={errors.company}>
            <Select value={companyChoice} onValueChange={(value) => {
              setCompanyChoice(value);
              setErrors((current) => ({ ...current, company: "" }));
            }} options={[...companies, "Other"]} placeholder="Select company" searchable disabled={isBusy || isLocked} />
          </FormField>
          {companyChoice === "Other" && (
            <FormField label="Company name" required error={errors.company}>
              <Input value={otherCompany} maxLength={150} placeholder="Enter company or app"
                onChange={(event) => {
                  setOtherCompany(event.target.value);
                  setErrors((current) => ({ ...current, company: "" }));
                }} disabled={isBusy || isLocked} />
            </FormField>
          )}
          <FormField label="Delivery person">
            <Input value={personName} maxLength={150} placeholder="Optional"
              onChange={(event) => setPersonName(event.target.value)} disabled={isBusy || isLocked} />
          </FormField>
          <FormField label="Mobile number" error={errors.mobile}>
            <Input value={mobile} inputMode="numeric" maxLength={10} placeholder="Optional"
              onChange={(event) => {
                setMobile(event.target.value.replace(/\D/g, "").slice(0, 10));
                setErrors((current) => ({ ...current, mobile: "" }));
              }} disabled={isBusy || isLocked} />
          </FormField>
        </div>

        <section className="space-y-3 border-t border-slate-100 pt-4">
          <h3 className="text-sm font-semibold text-slate-800">Delivery address</h3>
          <FormField label="Find resident or unit" required error={errors.resident}
            helperText="Search by name, mobile number, or flat number.">
            <div className="flex items-center gap-2">
              <Input className="min-w-0 flex-1" value={query} placeholder="Search resident or flat" disabled={isBusy || isLocked}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchedQuery("");
                  setSelectedResident(null);
                  setErrors((current) => ({ ...current, resident: "" }));
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void findResident();
                  }
                }} />
              <Button type="button" variant="outline" className="shrink-0"
                onClick={() => void findResident()} disabled={isBusy || isLocked || searchState.isFetching}>
                Search address
              </Button>
            </div>
          </FormField>
          {searchedQuery && searchedQuery === query.trim() && (
            <FormField label="Resident and unit" required error={errors.resident}>
              <Select
                value={selectedResident ? `${selectedResident.user_id}:${selectedResident.unit_id}` : ""}
                onValueChange={(value) => {
                  const resident = residentOptions.find((item) => `${item.user_id}:${item.unit_id}` === value);
                  setSelectedResident(resident || null);
                  setErrors((current) => ({ ...current, resident: "" }));
                }}
                options={residentOptions.map((resident) => ({
                  value: `${resident.user_id}:${resident.unit_id}`,
                  label: `${resident.name} · ${resident.block_name || "Block"} / ${resident.unit_number}`,
                }))}
                placeholder={residentOptions.length ? "Select resident and unit" : "No residents found"}
                searchable
                disabled={isBusy || isLocked || residentOptions.length === 0}
              />
            </FormField>
          )}
        </section>

        {selectedResident && (
          <section className="space-y-3 border-t border-slate-100 pt-4">
            <RadioGroup
              label="Package handling"
              value={status}
              onChange={(value) => setStatus(value as DeliveryStatus)}
              orientation="horizontal"
              disabled={isBusy || isLocked}
              options={[
                { value: "Inside Premises", label: "Allow inside" },
                { value: "Collected at Gate", label: "Keep at gate" },
              ]}
            />
            {status === "Collected at Gate" && (
              <FormField label="Package photo" required error={errors.photo}
                helperText="Take a photo with the camera or choose an image of the package.">
                <div className="space-y-2.5">
                  {isCameraSupported() && (
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy || isLocked}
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
                      setErrors((current) => ({ ...current, photo: "" }));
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
                    disabled={createState.isLoading || isLocked}
                  />
                </div>
              </FormField>
            )}
          </section>
        )}
      </div>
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
            setErrors((current) => ({ ...current, photo: "" }));
            toast.success("Package photo captured");
          } catch {
            toast.error("Unable to upload package photo");
          } finally {
            setUploading(false);
          }
        }}
      />
    </FormModal>
  );
}
