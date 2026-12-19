import { baseApi } from "@/services/api/baseApi";
import type { MemberDirectoryItem } from "../types";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export const memberDirectoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMemberDirectory: builder.query<
      MemberDirectoryItem[],
      { association_id?: string } | void
    >({
      query: (params) => ({
        url: "/members/directory",
        method: "GET",
        params: params?.association_id
          ? { association_id: params.association_id }
          : undefined,
      }),
      transformResponse: (response: ApiResponse<MemberDirectoryItem[]>) =>
        response?.data || [],
      providesTags: ["Users"],
    }),
  }),
});

export const { useGetMemberDirectoryQuery } = memberDirectoryApi;
