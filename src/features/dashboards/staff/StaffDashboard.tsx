import React from "react";
import { IdCard, ShieldCheck, UserCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { usePageHeader } from "@/hooks/usePageHeader";
import { FEATURES } from "@/constants/featureCodes";

export const StaffDashboard: React.FC = () => {
  const { account, profile } = useAuth();
  const displayName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(" ").trim() ||
    account?.email ||
    "Staff Member";

  usePageHeader({
    title: "Staff Dashboard",
    description: "View your account status and workplace details.",
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <IdCard className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Good to see you, {displayName}.
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Your staff login is active. Attendance is tracked using your permanent QR pass at the gate.
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Staff Account
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Account Email
          </h3>
          <p className="mt-2 text-sm font-medium text-slate-900">
            {account?.email || "—"}
          </p>
        </div>

        <Link
          to={FEATURES.PROFILE.FEATURE_PATH}
          className="group flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50"
        >
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Profile
            </h3>
            <p className="mt-2 text-sm font-medium text-slate-900 group-hover:text-slate-700">
              Review your account details
            </p>
          </div>
          <UserCircle2 className="h-6 w-6 text-slate-400 transition-colors group-hover:text-slate-600" />
        </Link>
      </div>
    </div>
  );
};

export default StaffDashboard;
