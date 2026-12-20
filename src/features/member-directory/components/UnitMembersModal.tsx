import React, { useEffect, useState } from "react";
import { Building2, Home, Mail, Phone, ShieldCheck } from "lucide-react";
import { MobileNumberText, ModalWrapper } from "@/components/common";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROLE_CODE } from "@/constants/roleCodes";
import { resolveMediaUrl } from "@/lib/cloudUploader";
import type { MemberDirectoryItem } from "../types";

export interface UnitMembersModalProps {
  isOpen: boolean;
  onClose: () => void;
  unitLabel: string;
  associationName?: string | null;
  members: MemberDirectoryItem[];
}

const getMemberName = (member: MemberDirectoryItem): string => {
  const combined = `${member.first_name || ""} ${member.last_name || ""}`.trim();
  return combined || member.name || member.email || "Community Member";
};

const getInitials = (member: MemberDirectoryItem): string => {
  const name = getMemberName(member);
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

const getRoleBadge = (roleCode?: string | null, roleName?: string | null) => {
  if (roleCode === ROLE_CODE.HOMEOWNER) {
    return { label: "Homeowner", cls: "bg-moss-soft text-moss border-moss/20" };
  }
  if (roleCode === ROLE_CODE.TENANT) {
    return { label: "Tenant", cls: "bg-amber-50 text-amber-800 border-amber-200" };
  }
  if (roleCode === ROLE_CODE.BOARD_MEMBER) {
    return { label: "Board Member", cls: "bg-blue-50 text-blue-700 border-blue-200" };
  }
  if (roleCode === ROLE_CODE.COMMITTEE_MEMBER) {
    return { label: "Committee Member", cls: "bg-purple-50 text-purple-700 border-purple-200" };
  }
  return {
    label: roleName || "Member",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  };
};

export const UnitMembersModal: React.FC<UnitMembersModalProps> = ({
  isOpen,
  onClose,
  unitLabel,
  associationName,
  members,
}) => {
  const [activeMemberId, setActiveMemberId] = useState<string>("");

  useEffect(() => {
    if (isOpen && members.length > 0) {
      setActiveMemberId(members[0].user_id);
    }
  }, [isOpen, members]);

  if (!members.length) return null;

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title={unitLabel}
      subtitle={
        associationName
          ? `${associationName} · ${members.length} ${members.length === 1 ? "member" : "members"}`
          : `${members.length} ${members.length === 1 ? "member" : "members"}`
      }
      maxWidth="max-w-xl"
    >
      <Tabs value={activeMemberId || members[0].user_id} onValueChange={setActiveMemberId}>
        {members.length > 1 && (
          <div className="w-full overflow-x-auto">
            <TabsList className="bg-slate-100/80 p-1 rounded-xl h-auto flex flex-nowrap w-max justify-start">
              {members.map((member) => (
                <TabsTrigger
                  key={member.user_id}
                  value={member.user_id}
                  className="rounded-lg text-xs font-medium px-3 py-1.5 whitespace-nowrap cursor-pointer"
                >
                  {getMemberName(member)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        )}

        {members.map((member) => {
          const fullName = getMemberName(member);
          const role = getRoleBadge(member.role_code, member.role_name);
          const unitDisplay = member.block_name
            ? `${member.block_name} · Unit ${member.unit_number || "—"}`
            : member.unit_number
              ? `Unit ${member.unit_number}`
              : "Unassigned Unit";

          return (
            <TabsContent key={member.user_id} value={member.user_id} className="mt-4">
              <div className="rounded-2xl border border-line bg-bg/40 p-5 space-y-5">
                <div className="flex items-center gap-4">
                  {member.profile_pic_url ? (
                    <img
                      src={resolveMediaUrl(member.profile_pic_url)}
                      alt={fullName}
                      className="h-14 w-14 rounded-full object-cover border border-line shrink-0"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-moss text-base font-bold text-white">
                      {getInitials(member)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-semibold text-ink truncate">{fullName}</h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${role.cls}`}
                      >
                        {role.label}
                      </span>
                      {member.activation_status && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted">
                          <ShieldCheck className="h-3 w-3 text-moss" />
                          {member.activation_status}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-line bg-surface p-3 flex items-center gap-2.5">
                    <Home className="h-4 w-4 text-moss shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                        Unit
                      </p>
                      <p className="font-medium text-ink truncate">{unitDisplay}</p>
                    </div>
                  </div>

                  {member.association_name && (
                    <div className="rounded-xl border border-line bg-surface p-3 flex items-center gap-2.5">
                      <Building2 className="h-4 w-4 text-moss shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                          Association
                        </p>
                        <p className="font-medium text-ink truncate">{member.association_name}</p>
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-line bg-surface p-3 flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-moss shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                        Email
                      </p>
                      <p className="font-medium text-ink truncate">{member.email || "—"}</p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-line bg-surface p-3 flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-moss shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                        Mobile Number
                      </p>
                      <MobileNumberText
                        value={member.contact_number}
                        asLink
                        className="font-medium text-ink hover:underline"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </ModalWrapper>
  );
};

export default UnitMembersModal;
