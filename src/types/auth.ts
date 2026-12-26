export type UserRole =
  | "Super admin"
  | "Admin"
  | "Board member"
  | "Homeowner"
  | "Tenant"
  | "Committee member"
  | "Security"
  | "Accountant"
  | "CSR";

export interface RolePermission {
  can_view: boolean;
  can_create?: boolean;
  can_update?: boolean;
  can_edit?: boolean;
  can_delete?: boolean;
  feature_id?: string;
  feature_name?: string;
  feature_code?: string;
  parent_id?: string | null;
  icon?: string | null;
  url?: string | null;
  order_index?: number;
  sidebar_order?: number;
  included_in_plan?: boolean;
}

export interface UserUnitOption {
  user_id: string;
  association_id?: string | null;
  association_name?: string | null;
  block_id?: string | null;
  block_name?: string | null;
  unit_id?: string | null;
  unit_number?: string | null;
  role_code?: string | null;
  role_name?: string | null;
}

export interface Account {
  id: string;
  email: string;
  role: UserRole;
  role_code?: string;
  allowed_features?: string[];
  role_permissions?: RolePermission[] | Record<string, RolePermission>;
  subscription_status?: "Active" | "Expired" | "Pending" | "Trial";
  subscription_days_left?: number | null;
  subscription_expiry_display?: string;
  is_subscription_expired?: boolean;
  association_id?: string;
  association_name?: string;
  active_user_id?: string | null;
  available_units?: UserUnitOption[];
  requires_unit_selection?: boolean;
  country?: string;
  assessment_total_due?: number | string;
  status?: string;
  name?: string;
  phone?: string;
  [key: string]: any;
}

export interface UserProfile {
  id: string;
  name: string;
  phone?: string;
  avatar_url?: string;
  unit_number?: string;
  block_name?: string;
  association_name?: string;
  country?: string;
  [key: string]: any;
}

export interface AuthState {
  account: Account | null;
  profile: UserProfile | null;
  checking: boolean;
}
