import { useCallback, useEffect, useState } from "react";
import { QrCode } from "lucide-react";
import { toast } from "sonner";
import { FormField, ModalWrapper, QrScanner } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useScanStaffPassMutation } from "@/features/staff/api";
import {
  useCheckInPreApprovedVisitorMutation,
  useLazyGetSecurityPreApprovedVisitorsQuery,
} from "../api";
import type { PreApprovedVisitor } from "../types";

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
  const [passCode, setPassCode] = useState("");
  const [gate, setGate] = useState("");
  const [otp, setOtp] = useState("");
  const [matchedVisitorPass, setMatchedVisitorPass] = useState<PreApprovedVisitor | null>(null);

  const [lookupVisitorPass, lookupState] = useLazyGetSecurityPreApprovedVisitorsQuery();
  const [checkInVisitor, checkInState] = useCheckInPreApprovedVisitorMutation();
  const [scanStaff, scanStaffState] = useScanStaffPassMutation();

  const isBusy = lookupState.isFetching || checkInState.isLoading || scanStaffState.isLoading;

  useEffect(() => {
    if (!isOpen) return;
    setPassCode("");
    setGate("");
    setOtp("");
    setMatchedVisitorPass(null);
  }, [isOpen]);

  const handleScan = useCallback(
    async (rawValue: string) => {
      const code = extractPassCode(rawValue);
      if (!code || isBusy) return;
      setPassCode(code);

      if (/^PA-/i.test(code)) {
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
      } catch (error: any) {
        toast.error(error?.data?.detail || error?.data || "QR pass was not recognized");
      }
    },
    [gate, isBusy, lookupVisitorPass, onClose, scanStaff],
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
    } catch (error: any) {
      toast.error(error?.data?.detail || error?.data || "Unable to check in this visitor");
    }
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Scan Gate QR"
      description="Scan a pre-approved visitor pass or staff QR code using the camera, or enter the code manually."
      icon={<QrCode size={18} />}
      size="lg"
    >
      <div className="space-y-4">
        {!matchedVisitorPass ? (
          <>
            <QrScanner active={isOpen && !isBusy} onDetected={handleScan} />
            <FormField
              label="Pass Code or QR Link"
              helperText="Use this when camera scanning is unavailable."
            >
              <Input
                value={passCode}
                onChange={(event) => setPassCode(event.target.value)}
                placeholder="Scan or enter pass code (e.g. PA-... or STF-...)"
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
            <Button
              type="button"
              className="w-full"
              disabled={!passCode.trim() || isBusy}
              isLoading={isBusy}
              onClick={() => void handleScan(passCode)}
            >
              Verify & Process Pass
            </Button>
          </>
        ) : (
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
        )}
      </div>
    </ModalWrapper>
  );
}
