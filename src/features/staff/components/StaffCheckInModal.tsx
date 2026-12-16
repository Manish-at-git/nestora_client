import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FormField, FormModal, LoadingSpinner } from "@/components/common";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useCheckInStaffMutation, useGetAvailableStaffForCheckInQuery } from "../api";

interface StaffCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function StaffCheckInModal({ isOpen, onClose }: StaffCheckInModalProps) {
  const [staffId, setStaffId] = useState("");
  const [gate, setGate] = useState("");
  const [error, setError] = useState("");
  const staff = useGetAvailableStaffForCheckInQuery(undefined, {
    skip: !isOpen,
    refetchOnMountOrArgChange: true,
  });
  const [checkIn, checkInState] = useCheckInStaffMutation();

  useEffect(() => {
    if (!isOpen) return;
    setStaffId("");
    setGate("");
    setError("");
  }, [isOpen]);

  const availableStaff = staff.data || [];

  const submit = async () => {
    if (!staffId) {
      setError("Select a staff member");
      return;
    }
    try {
      const attendance = await checkIn({ staffId, gate: gate.trim() || undefined }).unwrap();
      toast.success(`${attendance.staff_name} checked in`);
      onClose();
    } catch {
      toast.error("Unable to check in staff. Refresh the list and try again.");
    }
  };

  return (
    <FormModal
      isOpen={isOpen}
      onClose={onClose}
      title="Staff entry"
      description="Select the arriving staff member to record their check-in."
      onSubmit={submit}
      isSubmitting={checkInState.isLoading}
      submitText="Check in"
      loadingText="Checking in"
      submitDisabled={staff.isLoading || staff.isError || availableStaff.length === 0}
    >
      <div className="space-y-4">
        {staff.isLoading ? <LoadingSpinner /> : staff.isError ? (
          <p className="text-sm text-red-600">Unable to load staff members.</p>
        ) : availableStaff.length === 0 ? (
          <p className="text-sm text-slate-500">No staff members are available to check in.</p>
        ) : (
          <FormField label="Staff member" required error={error}>
            <Select
              value={staffId}
              onValueChange={(value) => { setStaffId(value); setError(""); }}
              options={availableStaff.map((member) => ({
                value: member.id,
                label: `${member.staff_name} (${member.staff_code})`,
              }))}
              placeholder="Select staff member"
              searchable
              disabled={checkInState.isLoading}
            />
          </FormField>
        )}
        <FormField label="Gate (optional)">
          <Input
            value={gate}
            onChange={(event) => setGate(event.target.value)}
            maxLength={100}
            placeholder="Main Gate"
            disabled={checkInState.isLoading}
          />
        </FormField>
      </div>
    </FormModal>
  );
}
