import React, { useMemo, useState } from "react";
import { Eye } from "lucide-react";
import {
  AccessRestricted,
  DataTable,
  ModalWrapper,
  type Column,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { ROLE_CODE } from "@/constants/roleCodes";
import { useAuth } from "@/context/AuthContext";
import { usePageHeader } from "@/hooks/usePageHeader";
import { useGetEnquiriesQuery } from "../api/enquiriesApi";
import type { ContactEnquiry } from "../types";

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export const EnquiriesPage: React.FC = () => {
  const { account } = useAuth();
  const isSuperAdmin = account?.role_code?.toLowerCase() === ROLE_CODE.SUPER_ADMIN;

  usePageHeader({
    title: "Enquiries",
    description: "View public Contact Us enquiries submitted from the website.",
  });

  const [selectedEnquiry, setSelectedEnquiry] = useState<ContactEnquiry | null>(null);
  const { data: enquiries = [], isLoading } = useGetEnquiriesQuery(undefined, {
    skip: !isSuperAdmin,
  });

  const columns = useMemo<Column<ContactEnquiry>[]>(
    () => [
      {
        key: "name",
        header: "Name",
        sortable: true,
        filterable: true,
        minWidth: "160px",
        render: (row) => (
          <span className="text-xs font-semibold text-slate-900">{row.name}</span>
        ),
      },
      {
        key: "email",
        header: "Email",
        sortable: true,
        filterable: true,
        minWidth: "200px",
        render: (row) => (
          <span className="text-xs text-slate-600">{row.email}</span>
        ),
      },
      {
        key: "community_name",
        header: "Community",
        sortable: true,
        filterable: true,
        minWidth: "160px",
        render: (row) => (
          <span className="text-xs text-slate-600">{row.community_name || "—"}</span>
        ),
      },
      {
        key: "topic",
        header: "Topic",
        sortable: true,
        filterable: true,
        minWidth: "180px",
        render: (row) => (
          <span className="text-xs text-slate-800">{row.topic}</span>
        ),
      },
      {
        key: "message",
        header: "Message",
        minWidth: "220px",
        render: (row) => (
          <p className="line-clamp-1 max-w-xs text-xs text-slate-600">{row.message}</p>
        ),
      },
      {
        key: "created_at",
        header: "Submitted",
        sortable: true,
        width: "170px",
        render: (row) => (
          <span className="text-xs text-slate-500">{formatDate(row.created_at)}</span>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        width: "80px",
        className: "text-center",
        headerClassName: "justify-center text-center",
        render: (row) => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="View enquiry"
            onClick={() => setSelectedEnquiry(row)}
          >
            <Eye size={15} />
          </Button>
        ),
      },
    ],
    []
  );

  if (!isSuperAdmin) {
    return <AccessRestricted moduleName="Enquiries" showAction />;
  }

  return (
    <>
      <DataTable
        data={enquiries}
        columns={columns}
        density="compact"
        isLoading={isLoading}
        enableGlobalFilter
        enableColumnFilters
        enableSorting
        searchKeys={["name", "email", "community_name", "topic", "message"]}
        searchPlaceholder="Search enquiries by name, email, community, or topic..."
        pagination={{ isServer: false, pageSize: 15, pageSizeOptions: [15, 25, 50] }}
        emptyTitle="No enquiries found"
        emptyMessage="Messages submitted from the Contact Us page will appear here."
      />

      <ModalWrapper
        isOpen={Boolean(selectedEnquiry)}
        onClose={() => setSelectedEnquiry(null)}
        title={selectedEnquiry?.topic || "Enquiry Details"}
        subtitle={
          selectedEnquiry ? `Submitted ${formatDate(selectedEnquiry.created_at)}` : undefined
        }
        maxWidth="max-w-xl"
      >
        {selectedEnquiry ? (
          <div className="space-y-4">
            <div className="grid gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Name
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {selectedEnquiry.name}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Email
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900 break-all">
                  {selectedEnquiry.email}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Community / Association
                </p>
                <p className="mt-1 text-sm text-slate-800">
                  {selectedEnquiry.community_name || "—"}
                </p>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Message
              </p>
              <div className="mt-2 whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-700">
                {selectedEnquiry.message}
              </div>
            </div>
          </div>
        ) : null}
      </ModalWrapper>
    </>
  );
};

export default EnquiriesPage;
