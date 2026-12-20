export interface PatrolCheckpoint {
  id: string;
  association_id: string;
  association_name?: string | null;
  name: string;
  location_hint?: string | null;
  qr_token: string;
  is_active: boolean;
  created_at?: string | null;
}

export interface PatrolRoute {
  id: string;
  association_id: string;
  association_name?: string | null;
  name: string;
  description?: string | null;
  checkpoint_ids: string[];
  checkpoints: PatrolCheckpoint[];
  expected_duration_mins: number;
  is_active: boolean;
  created_at?: string | null;
}

export interface PatrolCheckpointLog {
  id: string;
  patrol_run_id: string;
  checkpoint_id: string;
  checkpoint_name: string;
  scanned_at?: string | null;
  verification_method: "qr" | "manual" | string;
  notes?: string | null;
}

export interface PatrolRun {
  id: string;
  association_id: string;
  route_id: string;
  route_name: string;
  guard_account_id: string;
  guard_name: string;
  status: "in_progress" | "completed" | "incomplete" | string;
  started_at?: string | null;
  completed_at?: string | null;
  notes?: string | null;
  total_checkpoints: number;
  completed_checkpoints: number;
  expected_checkpoint_ids: string[];
  logs: PatrolCheckpointLog[];
}
