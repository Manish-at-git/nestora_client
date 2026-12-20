import { baseApi } from "@/services/api/baseApi";
import type { ApiResponse } from "@/types";
import type {
  PatrolCheckpoint,
  PatrolCheckpointLog,
  PatrolRoute,
  PatrolRun,
} from "../types";

export const patrolsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPatrolCheckpoints: builder.query<PatrolCheckpoint[], string | undefined>({
      query: (associationId) => ({
        url: "/patrols/checkpoints",
        params:
          associationId && associationId !== "ALL"
            ? { association_id: associationId }
            : undefined,
      }),
      transformResponse: (res: ApiResponse<PatrolCheckpoint[]>) => res.data || [],
      providesTags: ["Patrols"],
    }),
    createPatrolCheckpoint: builder.mutation<
      PatrolCheckpoint,
      { association_id?: string; name: string; location_hint?: string }
    >({
      query: (data) => ({ url: "/patrols/checkpoints", method: "POST", data }),
      transformResponse: (res: ApiResponse<PatrolCheckpoint>) => res.data as PatrolCheckpoint,
      invalidatesTags: ["Patrols"],
    }),
    updatePatrolCheckpoint: builder.mutation<
      PatrolCheckpoint,
      { id: string; name: string; location_hint?: string }
    >({
      query: ({ id, ...data }) => ({ url: `/patrols/checkpoints/${id}`, method: "PUT", data }),
      transformResponse: (res: ApiResponse<PatrolCheckpoint>) => res.data as PatrolCheckpoint,
      invalidatesTags: ["Patrols"],
    }),
    deletePatrolCheckpoint: builder.mutation<{ id: string; deleted: boolean }, string>({
      query: (id) => ({ url: `/patrols/checkpoints/${id}`, method: "DELETE" }),
      invalidatesTags: ["Patrols"],
    }),
    getPatrolRoutes: builder.query<PatrolRoute[], string | undefined>({
      query: (associationId) => ({
        url: "/patrols/routes",
        params:
          associationId && associationId !== "ALL"
            ? { association_id: associationId }
            : undefined,
      }),
      transformResponse: (res: ApiResponse<PatrolRoute[]>) => res.data || [],
      providesTags: ["Patrols"],
    }),
    createPatrolRoute: builder.mutation<
      PatrolRoute,
      {
        association_id?: string;
        name: string;
        description?: string;
        checkpoint_ids: string[];
        expected_duration_mins: number;
      }
    >({
      query: (data) => ({ url: "/patrols/routes", method: "POST", data }),
      transformResponse: (res: ApiResponse<PatrolRoute>) => res.data as PatrolRoute,
      invalidatesTags: ["Patrols"],
    }),
    updatePatrolRoute: builder.mutation<
      PatrolRoute,
      {
        id: string;
        name: string;
        description?: string;
        checkpoint_ids: string[];
        expected_duration_mins: number;
      }
    >({
      query: ({ id, ...data }) => ({ url: `/patrols/routes/${id}`, method: "PUT", data }),
      transformResponse: (res: ApiResponse<PatrolRoute>) => res.data as PatrolRoute,
      invalidatesTags: ["Patrols"],
    }),
    deletePatrolRoute: builder.mutation<{ id: string; deleted: boolean }, string>({
      query: (id) => ({ url: `/patrols/routes/${id}`, method: "DELETE" }),
      invalidatesTags: ["Patrols"],
    }),
    getPatrolRuns: builder.query<
      PatrolRun[],
      { associationId?: string; status?: string } | void
    >({
      query: (arg) => ({
        url: "/patrols/runs",
        params: {
          ...(arg?.associationId && arg.associationId !== "ALL"
            ? { association_id: arg.associationId }
            : {}),
          ...(arg?.status && arg.status !== "ALL" ? { status_filter: arg.status } : {}),
        },
      }),
      transformResponse: (res: ApiResponse<PatrolRun[]>) => res.data || [],
      providesTags: ["Patrols"],
    }),
    startPatrolRun: builder.mutation<PatrolRun, { route_id: string; notes?: string }>({
      query: (data) => ({ url: "/patrols/runs/start", method: "POST", data }),
      transformResponse: (res: ApiResponse<PatrolRun>) => res.data as PatrolRun,
      invalidatesTags: ["Patrols"],
    }),
    checkInPatrolCheckpoint: builder.mutation<
      PatrolCheckpointLog,
      {
        runId: string;
        checkpoint_id?: string;
        qr_token?: string;
        verification_method?: "qr" | "manual";
        notes?: string;
      }
    >({
      query: ({ runId, ...data }) => ({
        url: `/patrols/runs/${runId}/checkpoints`,
        method: "POST",
        data,
      }),
      transformResponse: (res: ApiResponse<PatrolCheckpointLog>) =>
        res.data as PatrolCheckpointLog,
      invalidatesTags: ["Patrols"],
    }),
    completePatrolRun: builder.mutation<
      PatrolRun,
      { runId: string; status: "completed" | "incomplete"; notes?: string }
    >({
      query: ({ runId, ...data }) => ({
        url: `/patrols/runs/${runId}/complete`,
        method: "POST",
        data,
      }),
      transformResponse: (res: ApiResponse<PatrolRun>) => res.data as PatrolRun,
      invalidatesTags: ["Patrols"],
    }),
  }),
});

export const {
  useGetPatrolCheckpointsQuery,
  useCreatePatrolCheckpointMutation,
  useUpdatePatrolCheckpointMutation,
  useDeletePatrolCheckpointMutation,
  useGetPatrolRoutesQuery,
  useCreatePatrolRouteMutation,
  useUpdatePatrolRouteMutation,
  useDeletePatrolRouteMutation,
  useGetPatrolRunsQuery,
  useStartPatrolRunMutation,
  useCheckInPatrolCheckpointMutation,
  useCompletePatrolRunMutation,
} = patrolsApi;
