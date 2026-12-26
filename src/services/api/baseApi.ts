import { createApi, BaseQueryFn } from "@reduxjs/toolkit/query/react";
import type { AxiosRequestConfig, AxiosError } from "axios";
import apiClient, { formatApiErrorDetail } from "./apiClient";
import type { ApiErrorDetail } from "@/types/api";

interface BaseQueryArgs {
  url: string;
  method?: AxiosRequestConfig["method"];
  data?: AxiosRequestConfig["data"];
  params?: AxiosRequestConfig["params"];
  headers?: AxiosRequestConfig["headers"];
}

interface CustomError {
  status?: number;
  data?: ApiErrorDetail | string;
}

// Axios-based Base Query for RTK Query
const axiosBaseQuery =
  (): BaseQueryFn<BaseQueryArgs, unknown, CustomError> =>
  async ({ url, method = "GET", data, params, headers }) => {
    try {
      const result = await apiClient({
        url,
        method,
        data,
        params,
        headers,
      });
      return { data: result.data };
    } catch (axiosError) {
      const err = axiosError as AxiosError<{ detail?: ApiErrorDetail; message?: string }>;
      return {
        error: {
          status: err.response?.status,
          data: formatApiErrorDetail(err.response?.data || err.message),
        },
      };
    }
  };

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: axiosBaseQuery(),
  tagTypes: [
    "Auth",
    "Announcements",
    "ServiceRequests",
    "Violations",
    "Associations",
    "Visitors",
    "Deliveries",
    "Patrols",
    "Enquiries",
    "Staff",
    "Vehicles",
    "Meetings",
    "Events",
    "Polls",
    "Documents",
    "UnitDocuments",
    "Financials",
    "BalanceSheets",
    "IncomeStatements",
    "PrepaidReports",
    "DelinquencyReports",
    "VendorAgingReports",
    "Invoices",
    "Amenities",
    "Marketplace",
    "Incidents",
    "BoardTasks",
    "Committees",
    "CommitteeMembers",
    "UserProfile",
    "Wallet",
    "EntityTypes",
    "Entities",
    "Roles",
    "Features",
    "Permissions",
    "SubscriptionPlans",
    "Employees",
    "Users",
    "Vendors",
    "Bank",
    "EmailTemplates",
    "Locations",
    "NearbyPlaces",
    "ChatPools",
  ],
  endpoints: () => ({}),
});

export default baseApi;
