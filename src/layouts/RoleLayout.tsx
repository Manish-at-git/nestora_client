import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Building, Wallet, MessageSquare, Menu, QrCode } from "lucide-react";
import { NavItem } from "@/types/navigation";
import { getNavItemsForAccount } from "@/config/dynamicNavigation";
import {
  UpgradePlanModal,
  PlanExpiredModal,
  NotificationDropdown,
  UnitSelectionModal,
} from "@/components/common";
import { SecurityQrScannerModal } from "@/features/visitor-management/components";
import { Select } from "@/components/ui/select";
import { Sidebar } from "@/components/sidebar";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setActiveAssociationId, openMobileSidebar } from "@/app/uiSlice";
import { useGetAdminAssociationsQuery } from "@/services/api/associationsApi";
import {
  isResidentVisitorRole,
  isFinancialViewOnlyRole,
  ROLE_CODE,
} from "@/constants/roleCodes";
import { FEATURES } from "@/constants/featureCodes";
import { usePermission } from "@/hooks/usePermission";
import { useFeatureRefresh } from "@/services/realtime/useFeatureRefresh";
import {
  cn,
} from "@/lib/utils";

const ASSOCIATION_SELECTOR_ROLE_CODES = [
  ROLE_CODE.SUPER_ADMIN,
  ROLE_CODE.ADMIN,
  ROLE_CODE.ACCOUNTANT,
] as const;

export interface RoleLayoutProps {
  title?: string;
  roleTitle?: string;
  description?: string;
  navItems?: NavItem[];
  activeTab?: string;
  onTabChange?: (tabKey: string) => void;
  headerControls?: React.ReactNode;
  children?: React.ReactNode;
  associationAllowedFeatures?: string[];
}

export const RoleLayout: React.FC<RoleLayoutProps> = ({
  title,
  roleTitle,
  description,
  navItems,
  activeTab,
  onTabChange,
  headerControls,
  children,
  associationAllowedFeatures,
}) => {
  const { account, profile, logout, selectUnit } = useAuth();
  useFeatureRefresh(Boolean(account));
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const sidebarCollapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const activeAssociationId = useAppSelector((state) => state.ui.activeAssociationId);
  const [upgradeModalFeature, setUpgradeModalFeature] = useState<string | null>(null);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);

  const isAdmin = account?.role_code === ROLE_CODE.ADMIN;
  const isSecurityRole = account?.role_code === ROLE_CODE.SECURITY;
  const canSelectAssociation = ASSOCIATION_SELECTOR_ROLE_CODES.includes(
    account?.role_code as (typeof ASSOCIATION_SELECTOR_ROLE_CODES)[number],
  );
  const isFinancialMenu =
    location.pathname === FEATURES.FINANCIALS.FEATURE_PATH ||
    location.pathname.startsWith(`${FEATURES.FINANCIALS.FEATURE_PATH}/`);
  const isPatrollingMenu =
    location.pathname === FEATURES.SECURITY_PATROLLING.FEATURE_PATH ||
    location.pathname.startsWith(`${FEATURES.SECURITY_PATROLLING.FEATURE_PATH}/`);
  const hasLockedFinancialAssociation = isFinancialViewOnlyRole(account?.role_code);
  const showLockedFinancialAssociation =
    isFinancialMenu && hasLockedFinancialAssociation && Boolean(account?.association_id);

  // The active association is shared by Super Admin, Admin, and Accountant workflows.
  const { data: adminAssociations = [] } = useGetAdminAssociationsQuery(undefined, {
    skip: !canSelectAssociation,
  });
  const selectedAssociation = adminAssociations.find(
    (association) => String(association.id) === String(activeAssociationId),
  );
  const selectedAssociationFeatures =
    activeAssociationId && activeAssociationId !== "ALL"
      ? selectedAssociation?.allowed_features
      : undefined;

  const pageHeader = useAppSelector((state) => state.ui.pageHeader);

  const getRoleHeaderInfo = (roleCode?: string) => {
    switch (roleCode?.toLowerCase()) {
      case ROLE_CODE.HOMEOWNER:
        return {
          title: "Homeowner Dashboard",
          description: "Access your community features and manage your unit.",
        };
      case ROLE_CODE.BOARD_MEMBER:
        return {
          title: "Board Member Dashboard",
          description: "Access your community features and manage your unit.",
        };
      case ROLE_CODE.COMMITTEE_MEMBER:
        return {
          title: "Committee Member Dashboard",
          description: "Access your community features and manage your unit.",
        };
      case ROLE_CODE.TENANT:
        return {
          title: "Tenant Portal",
          description: "Access your rental unit amenities, maintenance, and announcements.",
        };
      case ROLE_CODE.SECURITY:
        return {
          title: "Security Gatehouse",
          description: "Visitor approvals, entry logs, and patrol monitoring.",
        };
      case ROLE_CODE.STAFF:
        return {
          title: "Staff Dashboard",
          description: "View your account status and workplace details.",
        };
      case ROLE_CODE.ACCOUNTANT:
        return {
          title: "Financial Center",
          description: "Manage ledger, payments, invoices, and accounting.",
        };
      case ROLE_CODE.ADMIN:
        return {
          title: "Admin Dashboard",
          description: "Manage your assigned associations and oversee operations.",
        };
      case ROLE_CODE.SUPER_ADMIN:
        return {
          title: "Superadmin Dashboard",
          description: "Configure roles, features, and permissions.",
        };
      default:
        return {
          title: "Community Dashboard",
          description: "Welcome to your residential management portal.",
        };
    }
  };

  const getHeaderInfo = () => {
    if (pageHeader?.title) {
      return {
        title: pageHeader.title,
        description: pageHeader.description,
      };
    }
    if (roleTitle || title) {
      return {
        title: roleTitle || title,
        description: description,
      };
    }

    const path = location.pathname;
    const roleCode = account?.role_code?.toLowerCase();

    if (path === "/super-admin" || (path === "/overview" && roleCode === ROLE_CODE.SUPER_ADMIN)) {
      return {
        title:  "Superadmin Dashboard",
        description: "Configure roles, features, and permissions.",
      };
    }
    if (path === "/entity-types") {
      return {
        title: "Entity Types",
        description: "Configure and manage entity classification types.",
      };
    }
    if (path === "/entities") {
      return {
        title: "Entities",
        description: "Manage client and partner organizations.",
      };
    }
    if (path === "/roles") {
      return {
        title: "Roles",
        description: "Configure system roles and permission sets.",
      };
    }
    if (path === "/features") {
      return {
        title: "Features",
        description: "Configure feature modules and platform capabilities.",
      };
    }
    if (path === "/permissions") {
      return {
        title: "Permissions",
        description: "Configure role-based access permissions.",
      };
    }
    if (path === "/subscriptions") {
      return {
        title: "Subscription Plans",
        description: "Configure subscription tiers, quotas, and pricing.",
      };
    }
    if (path === "/associations") {
      return {
        title: "Associations Directory",
        description: "Super admin master association management, provisioning, and status control.",
      };
    }
    if (path === "/bank") {
      return {
        title: "Bank Accounts",
        description: "Manage bank accounts, deposits, and financial reconciliation.",
      };
    }
    if (path === "/financials") {
      return {
        title: "Financials Management",
        description: "Chart of Accounts, journal vouchers, and audit reporting.",
      };
    }
    if (path === "/employees") {
      return {
        title: "Employees Directory",
        description: "Manage internal staff, administrators, and coordinators.",
      };
    }
    if (path === "/users") {
      return {
        title: "Users Management",
        description: "User directory, role assignment, and security status.",
      };
    }
    if (path === "/vendors") {
      return {
        title: "Vendors",
        description: "Manage approved contractors, service agencies, technicians, and vendor onboarding.",
      };
    }
    if (path === "/wallet") {
      return {
        title: "Resident Wallet & Dues",
        description: "Manage your digital wallet balance, payment methods, assessment dues, and transaction statements.",
      };
    }

    return getRoleHeaderInfo(account?.role_code);
  };

  const headerInfo = getHeaderInfo();
  const displayTitle = headerInfo.title;
  const displayDescription = headerInfo.description;

  const { canView: canViewWallet } = usePermission("wallet");
  const { canView: canViewChatPool } = usePermission(FEATURES.CHAT_POOL.FEATURE_CODE);
  const { canView: canViewNotifications } = usePermission("notifications");
  const { canView: canViewNotification } = usePermission("notification");
  const isResidentOrMember = isResidentVisitorRole(account?.role_code);

  const showNavbarWallet = isResidentOrMember && canViewWallet;
  const showNotificationDropdown = canViewNotifications || canViewNotification;

  useEffect(() => {
    if (isAdmin) {
      if (account.subscription_status === "Expired") {
        navigate("/subscription-expired");
      }
    }
  }, [account, navigate]);

  useEffect(() => {
    if (
      showLockedFinancialAssociation &&
      activeAssociationId !== account?.association_id
    ) {
      dispatch(setActiveAssociationId(account.association_id));
    }
  }, [
    account?.association_id,
    activeAssociationId,
    dispatch,
    showLockedFinancialAssociation,
  ]);

  useEffect(() => {
    if (
      isPatrollingMenu &&
      canSelectAssociation &&
      adminAssociations.length > 0 &&
      (!activeAssociationId || activeAssociationId === "ALL")
    ) {
      dispatch(setActiveAssociationId(String(adminAssociations[0].id)));
    }
  }, [
    activeAssociationId,
    adminAssociations,
    canSelectAssociation,
    dispatch,
    isPatrollingMenu,
  ]);

  const displayName = profile?.name || account?.name || account?.email?.split("@")[0] || "User";

  const baseNavItems = getNavItemsForAccount(
    account,
    navItems,
    associationAllowedFeatures ?? selectedAssociationFeatures,
  );
  const canViewPatrols =
    account?.role_code === ROLE_CODE.SUPER_ADMIN ||
    account?.role_code === ROLE_CODE.ADMIN ||
    account?.role_code === ROLE_CODE.BOARD_MEMBER ||
    account?.role_code === ROLE_CODE.SECURITY;
  const hasPatrolsNav = baseNavItems.some(
    (item) =>
      item.key === FEATURES.SECURITY_PATROLLING.FEATURE_CODE ||
      item.subItems?.some((s) => s.key === FEATURES.SECURITY_PATROLLING.FEATURE_CODE),
  );
  const authorizedNavItems =
    canViewPatrols && !hasPatrolsNav
      ? [
          ...baseNavItems,
          {
            key: FEATURES.SECURITY_PATROLLING.FEATURE_CODE,
            label: FEATURES.SECURITY_PATROLLING.FEATURE_LABEL,
            path: FEATURES.SECURITY_PATROLLING.FEATURE_PATH,
            icon: "ShieldCheck",
          },
        ]
      : baseNavItems;

  const isDashboardOverview =
    location.pathname === "/super-admin" ||
    location.pathname === "/dashboard" ||
    location.pathname === "/overview";

  return (
    <div className="min-h-screen bg-bg flex">
      {/* Modular Collapsible Sidebar */}
      <Sidebar
        navItems={authorizedNavItems}
        activeTab={activeTab}
        onTabChange={onTabChange}
        onUpgradeModalOpen={(feature) => setUpgradeModalFeature(feature)}
      />

      {/* Main Content Area */}
      <main
        className={cn(
          "flex-1 flex flex-col p-4 sm:p-6 lg:p-8 min-h-screen transition-all duration-300 ease-in-out w-full min-w-0",
          sidebarCollapsed ? "lg:ml-28 ml-0" : "lg:ml-72 ml-0"
        )}
      >
        {/* Responsive Header Bar */}
        <header className="flex flex-col gap-4 mb-6 sm:mb-8">
          {/* Top Row: Mobile Hamburger + Title on Left, Notifications & Profile on Right */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {/* Mobile Drawer Toggle (Visible on screens < 1024px) */}
              <button
                type="button"
                onClick={() => dispatch(openMobileSidebar())}
                className="lg:hidden p-2 rounded-xl bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-50 active:scale-95 shadow-xs transition-all cursor-pointer shrink-0"
                aria-label="Open Navigation Menu"
                title="Open Navigation"
              >
                <Menu size={20} />
              </button>

              <div className="min-w-0">
                <h1 className="text-xl sm:text-3xl font-serif text-slate-800 tracking-tight truncate">
                  {displayTitle}
                </h1>
                {displayDescription && (
                  <p className="text-slate-500 text-xs sm:text-sm mt-0.5 truncate hidden sm:block">
                    {displayDescription}
                  </p>
                )}
              </div>
            </div>

            {/* Top Row Right Actions: Association, Notifications, Wallet, Profile */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {(canSelectAssociation || showLockedFinancialAssociation) && (
                <div className="hidden md:block w-48 xl:w-56">
                  <Select
                    placeholder="Association"
                    icon={<Building size={15} />}
                    options={
                      showLockedFinancialAssociation
                        ? [{
                            id: account?.association_id || "",
                            name: account?.association_name || "Your association",
                          }]
                        : adminAssociations
                    }
                    value={
                      showLockedFinancialAssociation
                        ? account?.association_id || ""
                        : activeAssociationId || "ALL"
                    }
                    onChange={(e) => dispatch(setActiveAssociationId(e.target.value))}
                    disabled={showLockedFinancialAssociation}
                    showAllOption={canSelectAssociation && !isFinancialMenu && !isPatrollingMenu}
                    allOptionLabel="All Associations"
                    size="sm"
                  />
                </div>
              )}

              {isSecurityRole && (
                <button
                  type="button"
                  onClick={() => setIsQrScannerOpen(true)}
                  className="flex w-9 h-9 sm:w-10 sm:h-10 rounded-full items-center justify-center transition-all duration-150 cursor-pointer select-none text-slate-600 hover:text-slate-900 hover:bg-white bg-white/70 border border-slate-200/60 shadow-2xs"
                  title="Scan Gate QR"
                  aria-label="Scan Gate QR"
                >
                  <QrCode size={16} />
                </button>
              )}

              {canViewChatPool && (
                <button
                  type="button"
                  onClick={() => navigate(FEATURES.CHAT_POOL.FEATURE_PATH)}
                  className="hidden sm:flex w-9 h-9 sm:w-10 sm:h-10 rounded-full items-center justify-center transition-all duration-150 cursor-pointer select-none text-slate-600 hover:text-slate-900 hover:bg-white bg-white/70 border border-slate-200/60 shadow-2xs"
                  title="Chat Pool"
                  aria-label="Open Chat Pool"
                >
                  <MessageSquare size={16} />
                </button>
              )}

              {showNotificationDropdown && <NotificationDropdown />}

              {showNavbarWallet && (
                <button
                  type="button"
                  onClick={() => navigate("/wallet")}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer select-none text-slate-600 hover:text-slate-900 hover:bg-white bg-white/70 border border-slate-200/60 shadow-2xs"
                  title="My Wallet & Dues"
                  aria-label="My Wallet"
                >
                  <Wallet size={18} />
                </button>
              )}

              <div
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-800 text-white flex items-center justify-center font-display text-xs sm:text-sm font-semibold cursor-pointer hover:ring-2 hover:ring-slate-300 transition-all shadow-xs shrink-0 select-none"
                onClick={() => navigate("/profile")}
                title="My Profile"
              >
                {displayName.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>

          {/* Secondary Row: Page-specific header controls */}
          {headerControls && (
            <div className="flex items-center gap-2.5 flex-wrap w-full pt-1 sm:pt-0">
              <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                {headerControls}
              </div>
            </div>
          )}
        </header>

        {/* Page Content */}
        {isDashboardOverview ? (
          <div className="flex-1 w-full min-w-0">{children || <Outlet key={location.pathname} />}</div>
        ) : (
          <div className="flex-1 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-xs overflow-hidden w-full min-w-0">
            {children || <Outlet key={location.pathname} />}
          </div>
        )}
      </main>

      {/* Upgrade Plan Modal */}
      <UpgradePlanModal
        isOpen={!!upgradeModalFeature}
        onClose={() => setUpgradeModalFeature(null)}
        featureName={upgradeModalFeature}
      />
      <PlanExpiredModal
        isOpen={
          isResidentOrMember &&
          (Boolean(account?.is_subscription_expired) ||
            account?.subscription_status?.toLowerCase() === "inactive")
        }
        associationName={account?.association_name}
        state={account?.subscription_status?.toLowerCase() === "inactive" ? "inactive" : "expired"}
        onAction={() => void logout()}
      />
      <UnitSelectionModal
        isOpen={Boolean(account?.requires_unit_selection)}
        units={account?.available_units || []}
        activeUserId={account?.active_user_id}
        mandatory
        onSelect={async (userId) => {
          await selectUnit(userId);
        }}
      />
      {isSecurityRole && (
        <SecurityQrScannerModal
          isOpen={isQrScannerOpen}
          onClose={() => setIsQrScannerOpen(false)}
        />
      )}

    </div>
  );
};

export default RoleLayout;
