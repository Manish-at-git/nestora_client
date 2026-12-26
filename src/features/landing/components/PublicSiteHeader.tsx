import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import { FEATURES } from "@/constants/featureCodes";

export const PublicSiteHeader: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <img
            src="/icon.png"
            alt="Nestora"
            className="h-9 w-9 rounded-xl object-contain transition-transform group-hover:scale-105"
          />
          <div>
            <span className="font-display text-xl font-bold tracking-tight text-ink">
              Nestora
            </span>
            <span className="hidden sm:inline-block ml-2 rounded-full border border-moss/20 bg-moss-soft/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-moss">
              Community OS
            </span>
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/signup"
            state={{ fromLanding: true }}
            onClick={() => sessionStorage.setItem("nestora_from_landing", "1")}
            className="inline-flex items-center rounded-xl border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-moss/40 hover:bg-moss-soft/30 transition-colors"
          >
            Sign Up
          </Link>
          <Link
            to={FEATURES.SIGNIN.FEATURE_PATH}
            state={{ fromLanding: true }}
            onClick={() => sessionStorage.setItem("nestora_from_landing", "1")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-moss px-4 py-2 text-xs font-semibold text-white shadow-primary hover:bg-moss-hover transition-colors"
          >
            Sign In
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-line bg-surface px-6 py-4 md:hidden space-y-3">
          <div className="flex flex-col gap-2">
            <Link
              to={FEATURES.SIGNIN.FEATURE_PATH}
              state={{ fromLanding: true }}
              onClick={() => {
                sessionStorage.setItem("nestora_from_landing", "1");
                setMobileOpen(false);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-moss px-4 py-2.5 text-xs font-semibold text-white"
            >
              Sign In
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/signup"
              state={{ fromLanding: true }}
              onClick={() => {
                sessionStorage.setItem("nestora_from_landing", "1");
                setMobileOpen(false);
              }}
              className="inline-flex items-center justify-center rounded-xl border border-line bg-bg px-4 py-2.5 text-xs font-semibold text-ink"
            >
              Sign Up
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
