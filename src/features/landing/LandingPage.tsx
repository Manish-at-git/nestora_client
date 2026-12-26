import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  KeyRound,
  PackageCheck,
  ShieldCheck,
  Users,
  Wallet,
  Wrench,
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
    accent: "bg-moss-soft text-moss ring-1 ring-moss/15",
    topBar: "bg-moss",
    hoverBorder: "hover:border-moss/35",
  },
  {
    icon: Wallet,
    title: "Dues & Association Accounting",
    description:
      "Collect monthly maintenance via wallet or UPI, track overdue balances, and generate balance sheets and income statements.",
    accent: "bg-clay-soft text-clay ring-1 ring-clay/20",
    topBar: "bg-clay",
    hoverBorder: "hover:border-clay/35",
  },
  {
    icon: CalendarDays,
    title: "Events, Passes & Amenities",
    description:
      "Reserve shared amenities, issue digital event passes with gate check-in, and publish community announcements and polls.",
    accent: "bg-moss-soft text-moss ring-1 ring-moss/15",
    topBar: "bg-moss",
    hoverBorder: "hover:border-moss/35",
  },
  {
    icon: Users,
    title: "Directory & Board Governance",
    description:
      "Maintain an association-scoped directory of homeowners, tenants, and board members alongside tasks, meetings, and service tickets.",
    accent: "bg-clay-soft text-clay ring-1 ring-clay/20",
    topBar: "bg-clay",
    hoverBorder: "hover:border-clay/35",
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

const SERVICES_SLIDES = [
  {
    icon: ShieldCheck,
    tag: "Security & Gate",
    title: "Visitor & Gate Pass Verification",
    description:
      "Pre-approve guests with instant QR passes, verify entry at the gate, and keep a real-time log of every visitor.",
    highlights: ["One-tap QR passes", "Real-time gate alerts", "Complete entry logs"],
    iconStyle: "bg-moss-soft text-moss ring-1 ring-moss/15",
    tagStyle: "border-moss/20 bg-moss-soft/60 text-moss",
    checkStyle: "text-moss",
    topBar: "bg-moss",
    hoverBorder: "hover:border-moss/35",
  },
  {
    icon: PackageCheck,
    tag: "Deliveries",
    title: "Delivery Approvals & Parcel Tracking",
    description:
      "Receive instant alerts when a parcel arrives at the gate, approve or hold deliveries remotely, and track handoffs.",
    highlights: ["Instant resident approval", "Gate-to-door tracking", "Photo & OTP verification"],
    iconStyle: "bg-clay-soft text-clay ring-1 ring-clay/20",
    tagStyle: "border-clay/20 bg-clay-soft/60 text-clay",
    checkStyle: "text-clay",
    topBar: "bg-clay",
    hoverBorder: "hover:border-clay/35",
  },
  {
    icon: FileSpreadsheet,
    tag: "Accounting",
    title: "Association Financials & Billing",
    description:
      "Manage monthly maintenance dues, online payments, delinquency tracking, balance sheets, and income statements.",
    highlights: ["Automated invoicing", "Wallet & UPI payments", "Audit-ready reports"],
    iconStyle: "bg-moss-soft text-moss ring-1 ring-moss/15",
    tagStyle: "border-moss/20 bg-moss-soft/60 text-moss",
    checkStyle: "text-moss",
    topBar: "bg-moss",
    hoverBorder: "hover:border-moss/35",
  },
  {
    icon: Wrench,
    tag: "Operations",
    title: "Service Requests & Staff Attendance",
    description:
      "Log maintenance tickets with status updates, assign vendors, and track daily staff attendance across shifts.",
    highlights: ["Ticket lifecycle tracking", "Vendor coordination", "Daily staff logs"],
    iconStyle: "bg-clay-soft text-clay ring-1 ring-clay/20",
    tagStyle: "border-clay/20 bg-clay-soft/60 text-clay",
    checkStyle: "text-clay",
    topBar: "bg-clay",
    hoverBorder: "hover:border-clay/35",
  },
  {
    icon: KeyRound,
    tag: "Amenities & Events",
    title: "Amenity Reservations & Event Passes",
    description:
      "Book clubhouses and shared spaces conflict-free, host community events, and manage digital event passes.",
    highlights: ["Slot-based booking", "Digital event passes", "Attendance reports"],
    iconStyle: "bg-moss-soft text-moss ring-1 ring-moss/15",
    tagStyle: "border-moss/20 bg-moss-soft/60 text-moss",
    checkStyle: "text-moss",
    topBar: "bg-moss",
    hoverBorder: "hover:border-moss/35",
  },
  {
    icon: Bell,
    tag: "Community",
    title: "Announcements, Polls & Directory",
    description:
      "Broadcast notices, run community polls, and connect residents and board members in an organized directory.",
    highlights: ["Instant notices", "Interactive polls", "Unit-wise directory"],
    iconStyle: "bg-clay-soft text-clay ring-1 ring-clay/20",
    tagStyle: "border-clay/20 bg-clay-soft/60 text-clay",
    checkStyle: "text-clay",
    topBar: "bg-clay",
    hoverBorder: "hover:border-clay/35",
  },
];

export const LandingPage: React.FC = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const scrollToSlide = (index: number) => {
    const normalized = (index + SERVICES_SLIDES.length) % SERVICES_SLIDES.length;
    setActiveSlide(normalized);
    const track = trackRef.current;
    if (!track) return;
    const firstCard = track.firstElementChild as HTMLElement | null;
    const cardWidth = firstCard ? firstCard.offsetWidth + 24 : 360;
    track.scrollTo({
      left: normalized * cardWidth,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    sessionStorage.removeItem("nestora_from_landing");
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => {
        const next = (prev + 1) % SERVICES_SLIDES.length;
        const track = trackRef.current;
        if (track) {
          const firstCard = track.firstElementChild as HTMLElement | null;
          const cardWidth = firstCard ? firstCard.offsetWidth + 24 : 360;
          track.scrollTo({
            left: next * cardWidth,
            behavior: "smooth",
          });
        }
        return next;
      });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handlePrevSlide = () => scrollToSlide(activeSlide - 1);
  const handleNextSlide = () => scrollToSlide(activeSlide + 1);

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const firstCard = track.firstElementChild as HTMLElement | null;
    const cardWidth = firstCard ? firstCard.offsetWidth + 24 : 360;
    if (cardWidth <= 0) return;
    const idx = Math.round(track.scrollLeft / cardWidth) % SERVICES_SLIDES.length;
    if (idx >= 0 && idx < SERVICES_SLIDES.length && idx !== activeSlide) {
      setActiveSlide(idx);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <PublicSiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-b from-moss-soft/35 via-bg to-bg">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-moss-soft/50 blur-3xl"
          />

          <div className="relative mx-auto max-w-4xl px-6 pt-20 pb-24 text-center md:pt-28 md:pb-28">
            <p className="inline-flex items-center gap-2 rounded-full border border-moss/20 bg-moss-soft/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-moss">
              <span className="h-1.5 w-1.5 rounded-full bg-clay" aria-hidden="true" />
              Nestora Community Platform
            </p>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.15] tracking-tight text-ink sm:text-5xl">
              One organized workspace for{" "}
              <span className="italic text-moss">residential communities</span>.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Manage gate security, maintenance dues, financial reports, and resident
              communication in one place—built for associations, boards, and everyday
              homeowners.
            </p>
          </div>
        </section>

        {/* Services Slider */}
        <section
          id="services"
          className="border-t border-line bg-surface py-20"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-moss">
                  <span className="h-1.5 w-1.5 rounded-full bg-moss" aria-hidden="true" />
                  Available Services
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
                  Everything your community needs
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  aria-label="Previous service"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-bg text-ink hover:border-moss/40 hover:bg-moss-soft/50 hover:text-moss transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  aria-label="Next service"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-bg text-ink hover:border-moss/40 hover:bg-moss-soft/50 hover:text-moss transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              ref={trackRef}
              onScroll={handleTrackScroll}
              className="mt-10 flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              {SERVICES_SLIDES.map((service) => {
                const Icon = service.icon;
                return (
                  <div
                    key={service.title}
                    className={`relative overflow-hidden w-full sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] shrink-0 snap-start flex flex-col justify-between rounded-2xl border border-line bg-bg p-7 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${service.hoverBorder}`}
                  >
                    <div
                      aria-hidden="true"
                      className={`absolute inset-x-0 top-0 h-[3px] ${service.topBar}`}
                    />
                    <div>
                      <div className="flex items-center justify-between">
                        <div
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${service.iconStyle}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${service.tagStyle}`}
                        >
                          {service.tag}
                        </span>
                      </div>

                      <h3 className="mt-5 font-display text-lg font-bold text-ink">
                        {service.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-muted">
                        {service.description}
                      </p>
                    </div>

                    <ul className="mt-5 space-y-1.5 border-t border-line/70 pt-4">
                      {service.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2 text-xs font-medium text-ink"
                        >
                          <CheckCircle2
                            className={`h-3.5 w-3.5 shrink-0 ${service.checkStyle}`}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex items-center justify-center gap-2">
              {SERVICES_SLIDES.map((slide, idx) => (
                <button
                  key={slide.title}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-label={`Show ${slide.title}`}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === activeSlide
                      ? "w-7 bg-moss"
                      : "w-2 bg-line hover:bg-muted/50"
                  }`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="border-t border-line bg-moss-soft/20 py-24"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="inline-flex items-center gap-2 rounded-full border border-clay/20 bg-clay-soft/70 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-clay">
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
                    className={`relative overflow-hidden rounded-2xl border border-line bg-surface p-7 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${feature.hoverBorder}`}
                  >
                    <div
                      aria-hidden="true"
                      className={`absolute inset-x-0 top-0 h-[3px] ${feature.topBar}`}
                    />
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
        <section id="roles" className="border-t border-line bg-surface py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="inline-flex items-center gap-2 rounded-full border border-moss/20 bg-moss-soft/70 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-moss">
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
                  className="rounded-2xl border border-line bg-bg p-7 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-moss/35 hover:shadow-md"
                >
                  <div className="flex items-center gap-3 text-ink">
                    <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-moss-soft text-moss">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <h3 className="font-display text-lg font-bold">{role.title}</h3>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-muted">
                    {role.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Contact CTA */}
        <section
          id="trust"
          className="relative overflow-hidden border-t border-line bg-gradient-to-r from-[#1e3629] to-moss text-white py-16"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-clay/20 blur-3xl"
          />
          <div className="relative mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 px-6 text-center md:flex-row md:text-left">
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
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-moss shadow-sm hover:bg-moss-soft transition-colors"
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
