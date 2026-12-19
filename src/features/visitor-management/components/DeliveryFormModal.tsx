import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FormField, FormModal } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  useCreateDeliveryMutation,
  useLazySearchResidentsQuery,
} from "../api";
import type { ResidentSearchResult } from "../types";

type DeliveryType = "Courier" | "Food" | "Parcel" | "Other";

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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [searchResidents, searchState] = useLazySearchResidentsQuery();
  const [createDelivery, createState] = useCreateDeliveryMutation();
  const isBusy = createState.isLoading;

  const resetForm = () => {
    setDeliveryType("");
    setCompanyChoice("");
    setOtherCompany("");
    setPersonName("");
    setMobile("");
    setQuery("");
    setSearchedQuery("");
    setSelectedResident(null);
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
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length || !deliveryType || !selectedResident) return;

    try {
      const response = await createDelivery({
        unit_id: selectedResident.unit_id,
        delivery_type: deliveryType,
        company_name: companyName,
        delivery_person_name: personName.trim() || undefined,
        mobile: mobile || undefined,
        gate: "Main Gate",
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
      onSubmit={() => void submitRequest()}
      isSubmitting={createState.isLoading}
      submitText="Send Approval Request"
      loadingText="Submitting..."
      submitDisabled={isBusy}
      cancelText="Cancel"
      onCancel={close}
      preventOutsideClose={isBusy}
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Delivery type" required error={errors.deliveryType}>
            <Select value={deliveryType} onValueChange={(value) => {
              setDeliveryType(value as DeliveryType);
              setErrors((current) => ({ ...current, deliveryType: "" }));
            }} options={deliveryTypes} placeholder="Select type" disabled={isBusy} />
          </FormField>
          <FormField label="Company or app" required error={errors.company}>
            <Select value={companyChoice} onValueChange={(value) => {
              setCompanyChoice(value);
              setErrors((current) => ({ ...current, company: "" }));
            }} options={[...companies, "Other"]} placeholder="Select company" searchable disabled={isBusy} />
          </FormField>
          {companyChoice === "Other" && (
            <FormField label="Company name" required error={errors.company}>
              <Input value={otherCompany} maxLength={150} placeholder="Enter company or app"
                onChange={(event) => {
                  setOtherCompany(event.target.value);
                  setErrors((current) => ({ ...current, company: "" }));
                }} disabled={isBusy} />
            </FormField>
          )}
          <FormField label="Delivery person">
            <Input value={personName} maxLength={150} placeholder="Optional"
              onChange={(event) => setPersonName(event.target.value)} disabled={isBusy} />
          </FormField>
          <FormField label="Mobile number" error={errors.mobile}>
            <Input value={mobile} inputMode="numeric" maxLength={10} placeholder="Optional"
              onChange={(event) => {
                setMobile(event.target.value.replace(/\D/g, "").slice(0, 10));
                setErrors((current) => ({ ...current, mobile: "" }));
              }} disabled={isBusy} />
          </FormField>
        </div>

        <section className="space-y-3 border-t border-slate-100 pt-4">
          <h3 className="text-sm font-semibold text-slate-800">Delivery address</h3>
          <FormField label="Find resident or unit" required error={errors.resident}
            helperText="Search by name, mobile number, or flat number.">
            <div className="flex items-center gap-2">
              <Input className="min-w-0 flex-1" value={query} placeholder="Search resident or flat" disabled={isBusy}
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
                onClick={() => void findResident()} disabled={isBusy || searchState.isFetching}>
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
                disabled={isBusy || residentOptions.length === 0}
              />
            </FormField>
          )}
        </section>
      </div>
    </FormModal>
  );
}
