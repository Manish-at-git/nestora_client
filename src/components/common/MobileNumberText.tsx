import React from "react";
import { formatMobileNumber } from "@/utils";

export interface MobileNumberTextProps {
  value?: string | null;
  fallback?: string;
  asLink?: boolean;
  className?: string;
}

/**
 * Reusable component for consistently displaying 10-digit mobile numbers
 * without a default +91 country code.
 */
export const MobileNumberText: React.FC<MobileNumberTextProps> = ({
  value,
  fallback = "—",
  asLink = false,
  className,
}) => {
  const formatted = formatMobileNumber(value, "");
  if (!formatted) {
    return <span className={className}>{fallback}</span>;
  }

  if (asLink) {
    return (
      <a href={`tel:${formatted}`} className={className}>
        {formatted}
      </a>
    );
  }

  return <span className={className}>{formatted}</span>;
};

export default MobileNumberText;
