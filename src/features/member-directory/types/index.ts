export interface MemberDirectoryItem {
  user_id: string;
  account_id?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  name?: string | null;
  email?: string | null;
  contact_number?: string | null;
  profile_pic_url?: string | null;
  role_name?: string | null;
  role_code?: string | null;
  association_id?: string | null;
  association_name?: string | null;
  block_id?: string | null;
  block_name?: string | null;
  unit_id?: string | null;
  unit_number?: string | null;
  activation_status?: string | null;
  created_at?: string | null;
}
