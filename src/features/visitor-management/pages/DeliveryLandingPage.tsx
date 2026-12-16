import React from "react";
import { Navigate } from "react-router-dom";
import { AccessRestricted } from "@/components/common";
import { FEATURES } from "@/constants/featureCodes";
import { isResidentVisitorRole, isVisitorOperationsRole } from "@/constants/roleCodes";
import { useAuth } from "@/context/AuthContext";

export const DeliveryLandingPage: React.FC = () => {
  const { account } = useAuth();
  if (isVisitorOperationsRole(account?.role_code)) {
    return <Navigate to={FEATURES.ACTIVE_DELIVERIES.FEATURE_PATH} replace />;
  }
  if (isResidentVisitorRole(account?.role_code)) {
    return <Navigate to={FEATURES.DELIVERY_APPROVALS.FEATURE_PATH} replace />;
  }
  return <AccessRestricted moduleName="Delivery" showAction />;
};

export default DeliveryLandingPage;
