import React from "react";
import { Building2, Home, Mail, Phone } from "lucide-react";
import { MobileNumberText } from "@/components/common";
import { ROLE_CODE } from "@/constants/roleCodes";
import { resolveMediaUrl } from "@/lib/cloudUploader";
import type { MemberDirectoryItem } from "../types";

interface MemberCardProps {
  member: MemberDirectoryItem;
  memberCount?: number;
  onClick?: () => void;
}

const ROLE_STYLES: Record<
  string,
  { label: string; badgeClass: string; avatarBg: string }
> = {
  [ROLE_CODE.HOMEOWNER]: {
    label: "Homeowner",
    badgeClass: "bg-moss-soft text-moss border-moss/20",
    avatarBg: "bg-moss text-white",
  },
  [ROLE_CODE.TENANT]: {
    label: "Tenant",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    avatarBg: "bg-amber-600 text-white",
  },
  [ROLE_CODE.BOARD_MEMBER]: {
    label: "Board Member",
    badgeClass: "bg-clay-soft text-clay border-clay/20",
    avatarBg: "bg-clay text-white",
  },
  [ROLE_CODE.COMMITTEE_MEMBER]: {
    label: "Committee Member",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    avatarBg: "bg-indigo-600 text-white",
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const MemberCard: React.FC<MemberCardProps> = ({
  member,
  memberCount = 1,
  onClick,
}) => {
  const fullName =
    member.name?.trim() ||
    [member.first_name, member.last_name].filter(Boolean).join(" ").trim() ||
    member.email ||
    "Community Member";

  const roleStyle = ROLE_STYLES[member.role_code || ""] ?? {
    label: member.role_name || "Member",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    avatarBg: "bg-slate-700 text-white",
  };

  const avatarUrl = member.profile_pic_url
    ? resolveMediaUrl(member.profile_pic_url)
    : "";

  const unitLabel = [member.block_name, member.unit_number]
    .filter(Boolean)
    .join(" · ");

  const isActivated = Boolean(member.account_id);

  return (
    <article
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`group flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-moss/35 hover:shadow-primary/10 ${
        onClick ? "cursor-pointer" : ""
      }`}
    >
      <div>
        {/* Card Header: Avatar + Name + Role Badge */}
        <div className="flex items-start gap-3.5">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="h-12 w-12 shrink-0 rounded-2xl object-cover border border-line"
            />
          ) : (
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold tracking-wide shadow-sm ${roleStyle.avatarBg}`}
            >
              {getInitials(fullName)}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h3
              className="truncate text-sm font-semibold text-ink"
              title={fullName}
            >
              {fullName}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${roleStyle.badgeClass}`}
              >
                {roleStyle.label}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  isActivated
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {isActivated ? "Active" : "Pending"}
              </span>
            </div>
          </div>
        </div>

        {/* Unit & Association Details */}
        <div className="mt-4 space-y-2 rounded-xl border border-line/70 bg-bg/60 p-3 text-xs">
          <div className="flex items-center justify-between gap-2 text-ink">
            <div className="flex items-center gap-2 min-w-0">
              <Home className="h-3.5 w-3.5 shrink-0 text-moss" />
              <span className="truncate font-medium">
                {unitLabel || "No unit assigned"}
              </span>
            </div>
            <span className="shrink-0 rounded-full bg-moss-soft px-2 py-0.5 text-[10px] font-semibold text-moss">
              {memberCount} {memberCount === 1 ? "member" : "members"}
            </span>
          </div>
          {member.association_name && (
            <div className="flex items-center gap-2 text-muted">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-muted" />
              <span className="truncate">{member.association_name}</span>
            </div>
          )}
        </div>
      </div>

      {/* Contact Footer */}
      <div className="mt-4 space-y-1.5 border-t border-line/70 pt-3 text-xs text-muted">
        <div className="flex items-center gap-2 min-w-0">
          <Mail className="h-3.5 w-3.5 shrink-0 text-muted" />
          <span className="truncate" title={member.email || undefined}>
            {member.email || "—"}
          </span>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <Phone className="h-3.5 w-3.5 shrink-0 text-muted" />
          <MobileNumberText value={member.contact_number} className="truncate" />
        </div>
      </div>
    </article>
  );
};
