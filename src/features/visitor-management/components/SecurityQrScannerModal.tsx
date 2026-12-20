import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { QrCode } from "lucide-react";
import { toast } from "sonner";
import { FormField, ModalWrapper, QrScanner } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useScanStaffPassMutation } from "@/features/staff/api";
import {
  useCheckInPreApprovedVisitorMutation,
  useLazyGetActiveDeliveriesQuery,
  useLazyGetSecurityDeliveryRequestsQuery,
  useLazyGetSecurityPreApprovedVisitorsQuery,
  useLazyGetSecurityVehiclesQuery,
} from "../api";
import type { PreApprovedVisitor, SecurityVehicle } from "../types";

type ScanCategory = "visitor" | "delivery" | "staff" | "vehicle";

const SCAN_CATEGORY_OPTIONS = [
  { value: "visitor", label: "Visitor" },
  { value: "delivery", label: "Delivery" },
  { value: "staff", label: "Staff" },
  { value: "vehicle", label: "Vehicle" },
];

interface SecurityQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function extractPassCode(rawValue: string): string {
  const trimmed = rawValue.trim();
  const match = trimmed.match(/\/(?:visitor-pass|staff-pass)\/([^/?#]+)/i);
  return match ? decodeURIComponent(match[1]) : trimmed;
}

export function SecurityQrScannerModal({ isOpen, onClose }: SecurityQrScannerModalProps) {
  const navigate = useNavigate();
  const [category, setCategory] = useState<ScanCategory>("visitor");
  const [passCode, setPassCode] = useState("");
  const [gate, setGate] = useState("");
  const [otp, setOtp] = useState("");
  const [matchedVisitorPass, setMatchedVisitorPass] = useState<PreApprovedVisitor | null>(null);
  const [matchedVehicles, setMatchedVehicles] = useState<SecurityVehicle[] | null>(null);

  const [lookupVisitorPass, lookupState] = useLazyGetSecurityPreApprovedVisitorsQuery();
  const [lookupActiveDeliveries, activeDelivState] = useLazyGetActiveDeliveriesQuery();
  const [lookupDeliveryRequests, delivReqState] = useLazyGetSecurityDeliveryRequestsQuery();
  const [lookupVehicles, vehicleState] = useLazyGetSecurityVehiclesQuery();
  const [checkInVisitor, checkInState] = useCheckInPreApprovedVisitorMutation();
  const [scanStaff, scanStaffState] = useScanStaffPassMutation();

  const isBusy =
    lookupState.isFetching ||
    activeDelivState.isFetching ||
    delivReqState.isFetching ||
    vehicleState.isFetching ||
    checkInState.isLoading ||
    scanStaffState.isLoading;

  useEffect(() => {
    if (!isOpen) return;
    setCategory("visitor");
    setPassCode("");
    setGate("");
    setOtp("");
    setMatchedVisitorPass(null);
    setMatchedVehicles(null);
  }, [isOpen]);

  const handleScan = useCallback(
    async (rawValue: string) => {
      const code = extractPassCode(rawValue);
      if (category !== "delivery" && (!code || isBusy)) return;
      if (isBusy) return;
      setPassCode(code);

      if (category === "visitor") {
        try {
          const result = await lookupVisitorPass(code).unwrap();
          const match = (result.visitors || []).find(
            (item) => item.pass_code.toUpperCase() === code.toUpperCase(),
          );
          if (!match) {
            toast.error("Visitor pass was not found for this association");
            return;
          }
          setMatchedVisitorPass(match);
        } catch (error: any) {
          toast.error(error?.data?.detail || "Unable to look up visitor pass");
        }
        return;
      }

      if (category === "staff") {
        try {
          const response = await scanStaff({
            pass_code: code,
            gate: gate.trim() || undefined,
          }).unwrap();
          toast.success(
            `${response.attendance.staff_name} ${
              response.action === "checked_in" ? "checked in" : "checked out"
            }`,
          );
          onClose();
          navigate("/staff/active");
        } catch (error: any) {
          toast.error(error?.data?.detail || error?.data || "QR pass was not recognized");
        }
        return;
      }

      if (category === "delivery") {
        try {
          if (code) {
            const q = code.toLowerCase();
            const [activeRes, reqRes] = await Promise.all([
              lookupActiveDeliveries().unwrap().catch(() => []),
              lookupDeliveryRequests().unwrap().catch(() => []),
            ]);
            const activeMatch = activeRes.find((d) =>
              [d.id, d.company_name, d.delivery_person_name, d.unit_number]
                .filter(Boolean)
                .some((f) => String(f).toLowerCase().includes(q)),
            );
            if (activeMatch) {
              onClose();
              navigate("/deliveries/active");
              return;
            }
            const reqMatch = reqRes.find((d) =>
              [d.id, d.company_name, d.delivery_person_name, d.unit_number]
                .filter(Boolean)
                .some((f) => String(f).toLowerCase().includes(q)),
            );
            if (reqMatch) {
              onClose();
              navigate("/deliveries/active?tab=requests");
              return;
            }
          }
          onClose();
          navigate("/deliveries/active");
        } catch {
          toast.error("Unable to look up delivery");
        }
        return;
      }

      if (category === "vehicle") {
        try {
          const vehicles = await lookupVehicles().unwrap();
          const q = code.toLowerCase();
          const matches = vehicles.filter((v) =>
            [v.registration_number, v.vehicle_type, v.homeowner_name, v.block_name, v.unit_number]
              .filter(Boolean)
              .some((f) => String(f).toLowerCase().includes(q)),
          );
          setMatchedVehicles(matches);
        } catch (error: any) {
          toast.error(error?.data?.detail || "Unable to search vehicles");
        }
      }
    },
    [
      category,
      gate,
      isBusy,
      lookupActiveDeliveries,
      lookupDeliveryRequests,
      lookupVehicles,
      lookupVisitorPass,
      navigate,
      onClose,
      scanStaff,
    ],
  );

  const confirmVisitorCheckIn = async () => {
    if (!matchedVisitorPass) return;
    if (!otp.trim()) {
      toast.error("Enter the visitor OTP before check-in");
      return;
    }
    try {
      await checkInVisitor({
        passId: matchedVisitorPass.id,
        otp: otp.trim(),
        gate: gate.trim() || undefined,
      }).unwrap();
      toast.success(`${matchedVisitorPass.visitor_name} checked in`);
      onClose();
      navigate("/visitors/active");
    } catch (error: any) {
      toast.error(error?.data?.detail || error?.data || "Unable to check in this visitor");
    }
  };

  const codePlaceholder =
    category === "visitor"
      ? "Scan or enter pass code (e.g. PA-...)"
      : category === "staff"
        ? "Scan or enter staff pass code (e.g. STF-...)"
        : category === "vehicle"
          ? "Enter vehicle registration (e.g. GJ05...)"
          : "Enter delivery ID, company, or unit (optional)";

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Scan Gate QR"
      description="Select scan type and scan a QR code or enter details manually."
      icon={<QrCode size={18} />}
      size="lg"
    >
      <div className="space-y-4">
        {matchedVisitorPass ? (
          <>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
              <p className="font-semibold text-slate-800">{matchedVisitorPass.visitor_name}</p>
              <p className="text-xs text-slate-500">
                Pass {matchedVisitorPass.pass_code} ·{" "}
                {matchedVisitorPass.block_name ? `${matchedVisitorPass.block_name} / ` : ""}
                Unit {matchedVisitorPass.unit_number || "—"}
              </p>
            </div>
            <FormField label="Visitor OTP" required>
              <Input
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                placeholder="Enter 6-digit OTP"
                disabled={isBusy}
              />
            </FormField>
            <FormField label="Gate (optional)">
              <Input
                value={gate}
                onChange={(event) => setGate(event.target.value)}
                placeholder="Main Gate"
                disabled={isBusy}
              />
            </FormField>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                disabled={isBusy}
                onClick={() => setMatchedVisitorPass(null)}
              >
                Scan Again
              </Button>
              <Button
                type="button"
                className="flex-1"
                disabled={isBusy}
                isLoading={checkInState.isLoading}
                onClick={() => void confirmVisitorCheckIn()}
              >
                Check In Visitor
              </Button>
            </div>
          </>
        ) : matchedVehicles ? (
          <div className="space-y-3">
            {matchedVehicles.length === 0 ? (
              <p className="text-xs text-slate-500">No registered vehicle matched "{passCode.trim()}".</p>
            ) : (
              matchedVehicles.slice(0, 5).map((v) => (
                <div key={v.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">{v.registration_number}</span>
                    <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200">
                      {v.vehicle_type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {v.homeowner_name || "Resident"} · {[v.block_name, v.unit_number].filter(Boolean).join(" / ") || "—"}
                  </p>
                </div>
              ))
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setMatchedVehicles(null)}
              >
                Search Again
              </Button>
              <Button
                type="button"
                className="flex-1"
                onClick={() => {
                  onClose();
                  navigate("/vehicles/search");
                }}
              >
                Open Vehicle Search
              </Button>
            </div>
          </div>
        ) : (
          <>
            <QrScanner active={isOpen && !isBusy} onDetected={handleScan} />
            <FormField label="Scan Type" required>
              <Select
                value={category}
                onValueChange={(value) => {
                  setCategory(value as ScanCategory);
                  setMatchedVisitorPass(null);
                  setMatchedVehicles(null);
                  setOtp("");
                }}
                options={SCAN_CATEGORY_OPTIONS}
                disabled={isBusy}
              />
            </FormField>
            <FormField
              label={category === "vehicle" ? "Vehicle Number" : "Pass Code or QR Link"}
              helperText="Use this when camera scanning is unavailable."
            >
              <Input
                value={passCode}
                onChange={(event) => setPassCode(event.target.value)}
                placeholder={codePlaceholder}
                disabled={isBusy}
              />
            </FormField>
            {(category === "visitor" || category === "staff") && (
              <FormField label="Gate (optional)">
                <Input
                  value={gate}
                  onChange={(event) => setGate(event.target.value)}
                  placeholder="Main Gate"
                  disabled={isBusy}
                />
              </FormField>
            )}
            <Button
              type="button"
              className="w-full"
              disabled={(category !== "delivery" && !passCode.trim()) || isBusy}
              isLoading={isBusy}
              onClick={() => void handleScan(passCode)}
            >
              Continue
            </Button>
          </>
        )}
      </div>
    </ModalWrapper>
  );
}
