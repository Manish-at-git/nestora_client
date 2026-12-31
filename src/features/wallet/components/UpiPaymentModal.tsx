import React, { useEffect, useState } from "react";
import { Check, Copy, Loader2, QrCode } from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { ModalWrapper } from "@/components/common";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl } from "@/lib/cloudUploader";
import { useGetMaintenanceUpiDetailsQuery, usePayDuesUPIMutation } from "../api/walletApi";

export interface UpiPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalDue?: number;
  currencySymbol?: string;
  onSuccess?: () => void;
}

const buildUpiUri = (
  upiId: string,
  payeeName: string,
  amount: number,
  transactionRef = `NESTORA${Date.now()}`
) => {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    am: amount.toFixed(2),
    cu: "INR",
    tn: "Maintenance dues",
    tr: transactionRef,
  });
  return `upi://pay?${params.toString().replace(/\+/g, "%20")}`;
};

export const UpiPaymentModal: React.FC<UpiPaymentModalProps> = ({
  isOpen,
  onClose,
  totalDue = 0,
  currencySymbol = "₹",
  onSuccess,
}) => {
  const [payDuesUPI, { isLoading }] = usePayDuesUPIMutation();
  const {
    data: upiDetails,
    isFetching: isLoadingDetails,
    isError: isDetailsError,
  } = useGetMaintenanceUpiDetailsQuery(undefined, { skip: !isOpen });

  const [generatedQr, setGeneratedQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const amount = upiDetails?.amount != null ? Number(upiDetails.amount) : totalDue;
  const uploadedQrUrl = upiDetails?.qr_code_url?.trim()
    ? resolveMediaUrl(upiDetails.qr_code_url.trim())
    : null;

  useEffect(() => {
    let active = true;
    if (!isOpen || !upiDetails?.upi_id || uploadedQrUrl) {
      setGeneratedQr(null);
      return;
    }
    const uri = buildUpiUri(upiDetails.upi_id, upiDetails.payee_name || "Association", amount);
    QRCode.toDataURL(uri, { width: 220, margin: 1 })
      .then((dataUrl) => {
        if (active) setGeneratedQr(dataUrl);
      })
      .catch(() => {
        if (active) setGeneratedQr(null);
      });
    return () => {
      active = false;
    };
  }, [isOpen, upiDetails?.upi_id, upiDetails?.payee_name, amount, uploadedQrUrl]);

  const handleCopyUpi = async () => {
    if (!upiDetails?.upi_id) return;
    try {
      await navigator.clipboard.writeText(upiDetails.upi_id);
      setCopied(true);
      toast.success("UPI ID copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy UPI ID");
    }
  };

  const handleSimulatePayment = async () => {
    try {
      await payDuesUPI({
        amount,
      }).unwrap();

      toast.success("Dues paid successfully via UPI!");
      onClose();
      onSuccess?.();
    } catch (err: any) {
      toast.error(err?.data?.detail || err?.data || "Failed to pay dues via UPI");
    }
  };

  const qrSrc = uploadedQrUrl || generatedQr;

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="UPI QR Payment"
      description="Scan with any UPI app (GPay, PhonePe, Paytm) to complete payment."
      size="sm"
    >
      <div className="flex flex-col items-center pt-2">
        <div className="w-52 h-52 bg-white rounded-2xl mb-4 flex items-center justify-center border-2 border-slate-200/90 shadow-inner p-2 overflow-hidden">
          {isLoadingDetails ? (
            <Loader2 size={32} className="animate-spin text-slate-400" />
          ) : qrSrc ? (
            <img
              src={qrSrc}
              alt="UPI payment QR code"
              className="w-full h-full object-contain"
            />
          ) : (
            <QrCode size={120} className="text-slate-300" />
          )}
        </div>

        {upiDetails && (
          <div className="w-full rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2.5 mb-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">Payee</span>
              <span className="font-semibold text-slate-800 truncate">{upiDetails.payee_name}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">UPI ID</span>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
              >
                <span className="truncate max-w-[170px]">{upiDetails.upi_id}</span>
                {copied ? <Check size={13} /> : <Copy size={13} />}
              </button>
            </div>
          </div>
        )}

        {isDetailsError && (
          <p className="text-xs text-amber-700 text-center mb-3">
            Could not load association UPI details. Please verify bank configuration.
          </p>
        )}

        <div className="text-center mb-6">
          <p className="text-xs text-slate-500 mb-0.5">Amount to pay</p>
          <p className="text-2xl font-bold font-mono text-slate-900">
            {currencySymbol}
            {amount.toLocaleString("en-IN", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
        </div>

        <div className="flex items-center gap-3 w-full">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onClose}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleSimulatePayment}
            disabled={isLoading}
            isLoading={isLoading}
            className="flex-1"
          >
            Simulate Paid
          </Button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default UpiPaymentModal;

