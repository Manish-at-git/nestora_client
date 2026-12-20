import React, { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { AccessRestricted } from "@/components/common";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROLE_CODE } from "@/constants/roleCodes";
import { useAuth } from "@/context/AuthContext";
import { usePageHeader } from "@/hooks/usePageHeader";
import { useGetMemberDirectoryQuery } from "../api/memberDirectoryApi";
import { MemberCard } from "../components/MemberCard";
import { UnitMembersModal } from "../components/UnitMembersModal";
import type { MemberDirectoryItem } from "../types";

const ALLOWED_ROLES = new Set<string>([
  ROLE_CODE.SUPER_ADMIN,
  ROLE_CODE.ADMIN,
  ROLE_CODE.BOARD_MEMBER,
]);

const ROLE_FILTERS = [
  { key: "all", label: "All Members" },
  { key: ROLE_CODE.HOMEOWNER, label: "Homeowners" },
  { key: ROLE_CODE.TENANT, label: "Tenants" },
] as const;

export const MemberDirectoryPage: React.FC = () => {
  const { account } = useAuth();
  const isBoardMember = account?.role_code === ROLE_CODE.BOARD_MEMBER;
  const isAuthorized = Boolean(
    account?.role_code && ALLOWED_ROLES.has(account.role_code),
  );

  usePageHeader({
    title: "Member Directory",
    description: isBoardMember
      ? "Browse homeowners and tenants in your association."
      : "Browse homeowners and tenants across associations.",
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [associationFilter, setAssociationFilter] = useState<string>("all");
  const [selectedUnitGroup, setSelectedUnitGroup] = useState<{
    unitKey: string;
    unitLabel: string;
    associationName?: string | null;
    members: MemberDirectoryItem[];
  } | null>(null);

  const { data: members = [], isLoading, isError } = useGetMemberDirectoryQuery(
    undefined,
    { skip: !isAuthorized },
  );

  const associations = useMemo(() => {
    const map = new Map<string, string>();
    members.forEach((m) => {
      if (m.association_id && m.association_name) {
        map.set(m.association_id, m.association_name);
      }
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [members]);

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    members.forEach((m) => {
      if (
        !isBoardMember &&
        associationFilter !== "all" &&
        m.association_id !== associationFilter
      ) {
        return;
      }
      counts.all += 1;
      const code = m.role_code || "other";
      counts[code] = (counts[code] || 0) + 1;
    });
    return counts;
  }, [members, associationFilter, isBoardMember]);

  const filteredMembers = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return members.filter((member) => {
      if (
        !isBoardMember &&
        associationFilter !== "all" &&
        member.association_id !== associationFilter
      ) {
        return false;
      }
      if (roleFilter !== "all" && member.role_code !== roleFilter) {
        return false;
      }
      if (!needle) return true;
      const haystack = [
        member.name,
        member.first_name,
        member.last_name,
        member.email,
        member.contact_number,
        member.unit_number,
        member.block_name,
        member.association_name,
        member.role_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [members, searchQuery, roleFilter, associationFilter, isBoardMember]);

  const unitGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        unitKey: string;
        unitLabel: string;
        associationName?: string | null;
        members: MemberDirectoryItem[];
      }
    >();

    filteredMembers.forEach((member) => {
      const unitKey = member.unit_id
        ? `unit:${member.unit_id}`
        : member.unit_number
          ? `unitnum:${member.association_id || ""}:${member.block_name || ""}:${member.unit_number}`
          : `member:${member.user_id}`;

      const existing = groups.get(unitKey);
      if (existing) {
        existing.members.push(member);
      } else {
        const unitLabel = [member.block_name, member.unit_number ? `Unit ${member.unit_number}` : ""]
          .filter(Boolean)
          .join(" · ") || "Unassigned Unit";
        groups.set(unitKey, {
          unitKey,
          unitLabel,
          associationName: member.association_name,
          members: [member],
        });
      }
    });

    return Array.from(groups.values());
  }, [filteredMembers]);

  if (!isAuthorized) {
    return <AccessRestricted moduleName="Member Directory" showAction />;
  }

  return (
    <div className="space-y-6">
      {/* Search & Role Tabs Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={roleFilter}
          onValueChange={setRoleFilter}
          className="w-full lg:w-auto overflow-x-auto"
        >
          <TabsList className="bg-slate-100/80 p-1 rounded-xl h-auto flex flex-nowrap w-max">
            {ROLE_FILTERS.map((filter) => {
              const count = roleCounts[filter.key] || 0;
              return (
                <TabsTrigger
                  key={filter.key}
                  value={filter.key}
                  className="rounded-lg text-xs font-medium px-3.5 py-1.5 whitespace-nowrap cursor-pointer gap-1.5"
                >
                  <span>{filter.label}</span>
                  <span className="rounded-full bg-black/5 px-1.5 py-0.5 text-[10px] font-semibold">
                    {count}
                  </span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <div className="min-w-[220px] flex-1 sm:w-64 sm:flex-initial">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, unit, email, phone..."
              leftIcon={<Search size={15} />}
            />
          </div>

          {!isBoardMember && associations.length > 1 && (
            <select
              value={associationFilter}
              onChange={(e) => setAssociationFilter(e.target.value)}
              aria-label="Filter by association"
              className="h-10 rounded-xl border border-line bg-surface px-3 text-xs font-medium text-ink focus:border-moss focus:outline-none"
            >
              <option value="all">All Associations</option>
              {associations.map((assoc) => (
                <option key={assoc.id} value={assoc.id}>
                  {assoc.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Card Layout */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
            <div
              key={item}
              className="h-52 rounded-2xl border border-line bg-surface/70 animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          Unable to load the member directory right now. Please try again.
        </div>
      ) : unitGroups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-bg text-muted">
            <Users className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-ink">No members found</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted">
            {searchQuery || roleFilter !== "all" || associationFilter !== "all"
              ? "No community members match your current search or filters."
              : "No homeowners or tenants are registered yet."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {unitGroups.map((group) => (
            <MemberCard
              key={group.unitKey}
              member={group.members[0]}
              memberCount={group.members.length}
              onClick={() => setSelectedUnitGroup(group)}
            />
          ))}
        </div>
      )}

      <UnitMembersModal
        isOpen={Boolean(selectedUnitGroup)}
        onClose={() => setSelectedUnitGroup(null)}
        unitLabel={selectedUnitGroup?.unitLabel || "Unit Members"}
        associationName={selectedUnitGroup?.associationName}
        members={selectedUnitGroup?.members || []}
      />
    </div>
  );
};

export default MemberDirectoryPage;
