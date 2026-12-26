export type EnquiryStatus = "new" | "in_progress" | "resolved";

export interface ContactEnquiry {
  id: string;
  name: string;
  email: string;
  community_name?: string | null;
  topic: string;
  message: string;
  status: EnquiryStatus;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface EnquiryCreatePayload {
  name: string;
  email: string;
  community_name?: string;
  topic: string;
  message: string;
}

export interface EnquiryCreateResponse {
  id: string;
  status: EnquiryStatus;
}
