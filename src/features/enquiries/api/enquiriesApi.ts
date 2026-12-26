import baseApi from "@/services/api/baseApi";
import { unwrapApiData, unwrapApiList } from "@/services/api/response";
import type {
  ContactEnquiry,
  EnquiryCreatePayload,
  EnquiryCreateResponse,
  EnquiryStatus,
} from "../types";

export const enquiriesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    submitEnquiry: builder.mutation<EnquiryCreateResponse, EnquiryCreatePayload>({
      query: (data) => ({
        url: "/enquiries",
        method: "POST",
        data,
      }),
      transformResponse: (response: unknown) =>
        unwrapApiData<EnquiryCreateResponse>(response as EnquiryCreateResponse),
      invalidatesTags: ["Enquiries"],
    }),
    getEnquiries: builder.query<ContactEnquiry[], { status?: EnquiryStatus } | void>({
      query: (params) => ({
        url: "/enquiries",
        method: "GET",
        params: params?.status ? { status: params.status } : undefined,
      }),
      transformResponse: (response: unknown) => unwrapApiList<ContactEnquiry>(response),
      providesTags: ["Enquiries"],
    }),
    updateEnquiryStatus: builder.mutation<
      ContactEnquiry,
      { id: string; status: EnquiryStatus }
    >({
      query: ({ id, status }) => ({
        url: `/enquiries/${id}/status`,
        method: "PATCH",
        data: { status },
      }),
      transformResponse: (response: unknown) =>
        unwrapApiData<ContactEnquiry>(response as ContactEnquiry),
      invalidatesTags: ["Enquiries"],
    }),
  }),
});

export const {
  useSubmitEnquiryMutation,
  useGetEnquiriesQuery,
  useUpdateEnquiryStatusMutation,
} = enquiriesApi;
