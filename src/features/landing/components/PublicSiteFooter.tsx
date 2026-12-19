import React from "react";
import { Link } from "react-router-dom";
import { Building2, Mail } from "lucide-react";
import { FEATURES } from "@/constants/featureCodes";

export const PublicSiteFooter: React.FC = () => {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand & Mission */}
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-moss text-white">
                <Building2 className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-bold text-ink">
                Nestora
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-muted">
              The operating system for modern residential associations—uniting gate
              security, transparent accounting, and community governance.
            </p>
          </div>

          {/* Column 2: Product */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink">
              Platform
            </p>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <a href="/#features" className="hover:text-ink transition-colors">
                  Features Overview
                </a>
              </li>
              <li>
                <a href="/#roles" className="hover:text-ink transition-colors">
                  Solutions by Role
                </a>
              </li>
              <li>
                <a href="/#trust" className="hover:text-ink transition-colors">
                  Security &amp; Access Control
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Portal Access */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink">
              Portal Access
            </p>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <Link
                  to={FEATURES.SIGNIN.FEATURE_PATH}
                  className="hover:text-ink transition-colors"
                >
                  Member Sign In
                </Link>
              </li>
              <li>
                <Link
                  to="/signup"
                  className="hover:text-ink transition-colors"
                >
                  Sign Up / Activate Code
                </Link>
              </li>
              <li>
                <Link
                  to={FEATURES.FORGOT_PASSWORD.FEATURE_PATH}
                  className="hover:text-ink transition-colors"
                >
                  Forgot Password
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Support & Contact */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink">
              Get in Touch
            </p>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <Link
                  to={FEATURES.CONTACT.FEATURE_PATH}
                  className="inline-flex items-center gap-1.5 font-semibold text-moss hover:underline"
                >
                  Contact Us
                </Link>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-muted" />
                <span>support@nestora.app</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-line pt-6 text-center text-xs text-muted">
          <p>
            &copy; {new Date().getFullYear()} Nestora Community OS. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
