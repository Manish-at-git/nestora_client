import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { toast } from "sonner";
import { FormField, FormModal } from "@/components/common";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatMobileNumber } from "@/utils";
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
  const [dropdownOpen, setDropdownOpen] = useState(false);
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
    setDropdownOpen(false);
    setSelectedResident(null);
    setErrors({});
  };

  useEffect(() => {
    if (!isOpen) return;
    resetForm();
    void searchResidents("").unwrap().catch(() => {
      setErrors((current) => ({ ...current, resident: "Unable to load delivery addresses" }));
    });
  }, [isOpen, searchResidents]);

  const close = () => {
    if (!isBusy) onClose();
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

  const allResidents = searchState.data?.residents || [];
  const filteredResidents = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return allResidents
      .filter((resident) =>
        [
          resident.name,
          resident.unit_number,
          resident.block_name,
          formatMobileNumber(resident.contact_number, ""),
        ]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(needle)),
      )
      .slice(0, 30);
  }, [allResidents, query]);

  return (
    <FormModal
      isOpen={isOpen}
      onClose={close}
      title="New delivery"
      description="Find the destination resident, then send a delivery approval request."
      size="2xl"
      bodyClassName="overflow-visible"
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
            helperText="Start typing a resident name, mobile number, block, or flat number.">
            <div className="relative">
              <div className="relative">
                <Input
                  value={query}
                  placeholder={searchState.isFetching ? "Loading addresses..." : "Type resident name, mobile, or flat..."}
                  leftIcon={<Search size={15} />}
                  className="pr-9"
                  disabled={isBusy}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setDropdownOpen(true);
                    setSelectedResident(null);
                    setErrors((current) => ({ ...current, resident: "" }));
                  }}
                />
                {query && !isBusy && (
                  <button
                    type="button"
                    aria-label="Clear selected address"
                    onClick={() => {
                      setQuery("");
                      setSelectedResident(null);
                      setDropdownOpen(true);
                      setErrors((current) => ({ ...current, resident: "" }));
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <AnimatePresence>
                {dropdownOpen && !selectedResident && query.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    className="absolute left-0 right-0 bottom-full z-50 mb-1.5 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg"
                  >
                    {searchState.isFetching && allResidents.length === 0 ? (
                      <p className="px-3 py-2.5 text-xs text-slate-500">Loading addresses...</p>
                    ) : filteredResidents.length === 0 ? (
                      <p className="px-3 py-2.5 text-xs text-slate-500">No matching resident or unit found.</p>
                    ) : (
                      filteredResidents.map((resident) => {
                        const label = `${resident.name} · ${resident.block_name || "Block"} / ${resident.unit_number}`;
                        const mobileDisplay = formatMobileNumber(resident.contact_number, "");
                        return (
                          <button
                            key={`${resident.user_id}:${resident.unit_id}`}
                            type="button"
                            onClick={() => {
                              setSelectedResident(resident);
                              setQuery(label);
                              setDropdownOpen(false);
                              setErrors((current) => ({ ...current, resident: "" }));
                            }}
                            className="flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 text-left text-xs last:border-b-0 hover:bg-slate-50 cursor-pointer"
                          >
                            <span className="font-medium text-slate-800 truncate">{label}</span>
                            {mobileDisplay ? (
                              <span className="shrink-0 text-[11px] text-slate-500">{mobileDisplay}</span>
                            ) : null}
                          </button>
                        );
                      })
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </FormField>
        </section>
      </div>
    </FormModal>
  );
}
