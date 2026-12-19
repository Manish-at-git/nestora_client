import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { FEATURES } from "@/constants/featureCodes";
import { PublicSiteHeader } from "./components/PublicSiteHeader";
import { PublicSiteFooter } from "./components/PublicSiteFooter";

const CORE_FEATURES = [
  {
    icon: ShieldCheck,
    title: "Gate & Visitor Control",
    description:
      "Issue QR passes for expected guests, approve or hold deliveries at the gate, and log daily staff entry and exit.",
    accent: "bg-moss-soft text-moss",
  },
  {
    icon: Wallet,
    title: "Dues & Association Accounting",
    description:
      "Collect monthly maintenance via wallet or UPI, track overdue balances, and generate balance sheets and income statements.",
    accent: "bg-clay-soft text-clay",
  },
  {
    icon: CalendarDays,
    title: "Events, Passes & Amenities",
    description:
      "Reserve shared amenities, issue digital event passes with gate check-in, and publish community announcements and polls.",
    accent: "bg-moss-soft text-moss",
  },
  {
    icon: Users,
    title: "Directory & Board Governance",
    description:
      "Maintain an association-scoped directory of homeowners, tenants, and board members alongside tasks, meetings, and service tickets.",
    accent: "bg-clay-soft text-clay",
  },
];

const WORKFLOW_HIGHLIGHTS = [
  {
    title: "For Residents & Homeowners",
    description:
      "Approve visitors and deliveries from your phone, pay maintenance dues online, and raise service requests without chasing paper forms.",
  },
  {
    title: "For Board & Committee Members",
    description:
      "Track collections, review financial reports, manage event passes, and look up members within your association.",
  },
  {
    title: "For Admins & Gate Security",
    description:
      "Verify visitor passes at the gate, log deliveries and staff attendance, and keep unit and vehicle records up to date.",
  },
];

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <PublicSiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-4xl px-6 pt-20 pb-24 text-center md:pt-28 md:pb-28">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-moss">
            Nestora Community Platform
          </p>

          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.15] tracking-tight text-ink sm:text-5xl">
            One organized workspace for{" "}
            <span className="italic text-moss">residential communities</span>.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            Manage gate security, maintenance dues, financial reports, and resident
            communication in one place—built for associations, boards, and everyday
            homeowners.
          </p>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-line bg-surface/60 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
                What Nestora Covers
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
                Practical tools for daily community operations
              </h2>
            </div>

            <div className="mt-14 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
              {CORE_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-line bg-surface p-7 shadow-card"
                  >
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${feature.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 font-display text-lg font-bold text-ink">
                      {feature.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Roles */}
        <section id="roles" className="border-t border-line py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-moss">
                How Teams Use It
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold text-ink sm:text-4xl">
                Clear access for every role
              </h2>
            </div>

            <div className="mt-14 grid gap-7 md:grid-cols-3">
              {WORKFLOW_HIGHLIGHTS.map((role) => (
                <div
                  key={role.title}
                  className="rounded-2xl border border-line bg-surface p-7 shadow-card"
                >
                  <div className="flex items-center gap-2.5 text-ink">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-moss" />
                    <h3 className="font-display text-lg font-bold">{role.title}</h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    {role.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact CTA */}
        <section id="trust" className="border-t border-line bg-moss text-white py-16">
          <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 px-6 text-center md:flex-row md:text-left">
            <div>
              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                Interested in setting up Nestora for your association?
              </h2>
              <p className="mt-2 text-sm text-white/80">
                Reach out to our onboarding team to schedule a walkthrough or ask questions.
              </p>
            </div>
            <Link
              to={FEATURES.CONTACT.FEATURE_PATH}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-moss hover:bg-bg transition-colors"
            >
              Contact Us
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <PublicSiteFooter />
    </div>
  );
};

export default LandingPage;
