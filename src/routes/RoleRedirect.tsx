import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { LoginPage } from "@/features/auth";
import { LandingPage } from "@/features/landing";

interface RoleRedirectProps {
  showLanding?: boolean;
}

export const RoleRedirect: React.FC<RoleRedirectProps> = ({ showLanding = false }) => {
  const { account, checking } = useAuth();

  if (checking) return null;
  if (!account) return showLanding ? <LandingPage /> : <LoginPage />;

  return <Navigate to="/dashboard" replace />;
};

export default RoleRedirect;
