import { useState } from "react";
import { AccessRestricted, LoadingSpinner } from "@/components/common";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FEATURES } from "@/constants/featureCodes";
import { usePageHeader } from "@/hooks/usePageHeader";
import { usePermission } from "@/hooks/usePermission";
import { useGetSecurityVehiclesQuery } from "../api";

export function VehicleSearchPage() {
  usePageHeader({
    title: "Vehicle Search",
    description: "View registered vehicles in your association and search the list.",
  });
  const { canView, isLoading } = usePermission(FEATURES.VEHICLE_SEARCH.FEATURE_CODE);
  const [query, setQuery] = useState("");
  const vehicles = useGetSecurityVehiclesQuery(undefined, { skip: !canView });

  if (isLoading) return <LoadingSpinner />;
  if (!canView) return <AccessRestricted moduleName="Vehicle Search" showAction />;
  const normalized = query.trim().toLowerCase();
  const allVehicles = vehicles.data?.vehicles || [];
  const rows = allVehicles.filter((vehicle) =>
    [
      vehicle.registration_number,
      vehicle.vehicle_type,
      vehicle.homeowner_name,
      vehicle.unit_number,
      vehicle.block_name,
    ]
      .some((value) => value?.toLowerCase().includes(normalized)),
  );

  return (
    <div className="space-y-4 rounded-xl border bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-800">Registered vehicles</h2>
        {!vehicles.isLoading && !vehicles.isError && (
          <p className="text-sm text-slate-500">
            {normalized ? `${rows.length} of ${allVehicles.length} vehicles` : `${allVehicles.length} vehicles`}
          </p>
        )}
      </div>
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search registration number, type, resident, block, or unit"
        aria-label="Search vehicles"
      />
      {vehicles.isLoading ? <LoadingSpinner /> : vehicles.isError ? (
        <p className="text-sm text-red-600">Unable to load vehicles.</p>
      ) : (
        <div className="rounded-lg border border-slate-200">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Registration number</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Resident</TableHead>
                <TableHead>Block</TableHead>
                <TableHead>Unit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((vehicle) => (
                <TableRow key={vehicle.id}>
                  <TableCell className="font-semibold text-slate-800">
                    {vehicle.registration_number}
                  </TableCell>
                  <TableCell>{vehicle.vehicle_type || "—"}</TableCell>
                  <TableCell>{vehicle.homeowner_name || "—"}</TableCell>
                  <TableCell>{vehicle.block_name || "—"}</TableCell>
                  <TableCell>{vehicle.unit_number || "—"}</TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-slate-500">
                    {normalized ? "No vehicles match your search." : "No registered vehicles found."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
