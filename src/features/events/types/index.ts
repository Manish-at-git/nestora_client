export type RSVPStatus = "going" | "maybe" | "not_going";

export interface EventRSVP {
  user_id?: string | number;
  user_name?: string;
  status: RSVPStatus;
  created_at?: string;
}

export interface EventComment {
  id: string | number;
  event_id: string | number;
  account_id: string;
  author_name?: string;
  comment: string;
  created_at?: string;
}

export interface EventItem {
  id: string | number;
  title: string;
  description?: string;
  starts_at: string;
  ends_at?: string;
  location?: string;
  category?: string;
  status?: "Draft" | "Published" | "Cancelled" | string;
  is_paid?: boolean;
  fee_amount?: number;
  has_pass?: boolean;
  pass_price?: number;
  max_passes_per_user?: number;
  my_pass?: { id: string; total_passes: number; remaining_passes: number; pass_code: string } | null;
  is_registration_required?: boolean;
  registration_deadline?: string;
  max_capacity?: number;
  audience?: string;
  send_notifications?: boolean;
  banner_url?: string;
  organizer_name?: string;
  organizer_contact?: string;
  association_id?: string | number;
  created_by?: string;
  author_name?: string;
  created_at?: string;
  updated_at?: string;
  rsvps?: EventRSVP[];
  rsvp_counts?: {
    going: number;
    maybe: number;
    not_going: number;
  };
  my_rsvp_status?: RSVPStatus | null;
  attendees_preview?: string[];
  like_count?: number;
  comment_count?: number;
  user_has_liked?: boolean;
  [key: string]: any;
}

export interface EventFormData {
  title: string;
  description?: string;
  starts_at: string;
  ends_at?: string;
  location?: string;
  category?: string;
  status?: string;
  is_paid?: boolean;
  fee_amount?: number;
  has_pass?: boolean;
  pass_price?: number;
  max_passes_per_user?: number;
  is_registration_required?: boolean;
  registration_deadline?: string;
  max_capacity?: number;
  audience?: string;
  send_notifications?: boolean;
  banner_url?: string;
  organizer_name?: string;
  organizer_contact?: string;
  association_id?: string | number;
}

export interface EventPassReportEvent {
  id: string;
  title: string;
  starts_at?: string | null;
}

export interface EventPassReportPass {
  id: string;
  event_id: string;
  event_title: string;
  event_starts_at?: string | null;
  pass_code: string;
  buyer_name?: string | null;
  buyer_mobile?: string | null;
  user_email?: string | null;
  total_passes: number;
  checked_in_passes: number;
  remaining_passes: number;
  amount_paid: number;
  payment_method?: string | null;
  status: string;
  shared_from_pass_id?: string | null;
  shared_to_mobile?: string | null;
  last_checked_in_at?: string | null;
  last_scanned_by_name?: string | null;
  created_at: string;
}

export interface EventPassReportCheckin {
  id: string;
  pass_id: string;
  pass_code: string;
  event_id: string;
  event_title: string;
  attendee_name?: string | null;
  attendee_mobile?: string | null;
  admitted_count: number;
  scanned_by_name?: string | null;
  scanned_by_email?: string | null;
  checked_in_at: string;
  notes?: string | null;
}

export interface EventPassReportSummary {
  total_events: number;
  total_passes_booked: number;
  total_checked_in: number;
  total_remaining: number;
  total_scans: number;
  total_revenue: number;
}

export interface EventPassReportResponse {
  events: EventPassReportEvent[];
  passes: EventPassReportPass[];
  checkins: EventPassReportCheckin[];
  summary: EventPassReportSummary;
}
