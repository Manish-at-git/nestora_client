import React, { useEffect, useState } from "react";
import { Building2, Check, Home, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import type { UserUnitOption } from "@/types/auth";

export interface UnitSelectionModalProps {
  isOpen: boolean;
  units: UserUnitOption[];
  activeUserId?: string | null;
  mandatory?: boolean;
  onSelect: (userId: string) => Promise<void>;
  onClose?: () => void;
}

export const UnitSelectionModal: React.FC<UnitSelectionModalProps> = ({
  isOpen,
  units,
  activeUserId,
  mandatory = false,
  onSelect,
  onClose,
}) => {
  const [selectingId, setSelectingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !mandatory) return;
    const blockEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("keydown", blockEscape, true);
    return () => window.removeEventListener("keydown", blockEscape, true);
  }, [isOpen, mandatory]);

  if (!isOpen || units.length === 0) return null;

  const handleChoose = async (userId: string) => {
    if (selectingId) return;
    try {
      setSelectingId(userId);
      await onSelect(userId);
      if (!mandatory) {
        onClose?.();
      }
    } catch (error: any) {
      toast.error(
        typeof error?.response?.data?.detail === "string"
          ? error.response.data.detail
          : "Unable to switch unit right now. Please try again."
      );
    } finally {
      setSelectingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unit-selection-title"
      onClick={() => {
        if (!mandatory && !selectingId) onClose?.();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Home className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="unit-selection-title"
                className="text-base font-semibold text-slate-900"
              >
                {mandatory ? "Select your unit to continue" : "Switch unit / home"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {mandatory
                  ? "Your account is linked to multiple units. Please choose which home you want to access."
                  : "Choose which home you want to view and manage."}
              </p>
            </div>
          </div>
          {!mandatory && onClose ? (
            <button
              type="button"
              onClick={onClose}
              disabled={Boolean(selectingId)}
              aria-label="Close unit picker"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2.5">
          {units.map((unit) => {
            const isActive = Boolean(activeUserId && unit.user_id === activeUserId);
            const isSelecting = selectingId === unit.user_id;
            const unitLabel = [unit.block_name, unit.unit_number ? `Unit ${unit.unit_number}` : null]
              .filter(Boolean)
              .join(" · ");

            return (
              <button
                key={unit.user_id}
                type="button"
                disabled={Boolean(selectingId)}
                onClick={() => void handleChoose(unit.user_id)}
                className={`flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-all cursor-pointer disabled:opacity-60 ${
                  isActive
                    ? "border-emerald-300 bg-emerald-50/70"
                    : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {unitLabel || "Assigned Unit"}
                    </span>
                    {unit.role_name ? (
                      <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        {unit.role_name}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{unit.association_name || "Association"}</span>
                  </p>
                </div>

                <div className="shrink-0">
                  {isSelecting ? (
                    <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                  ) : isActive ? (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-700">Select</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default UnitSelectionModal;
