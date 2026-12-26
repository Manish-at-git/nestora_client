import React, { useState } from "react";
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSubmitEnquiryMutation } from "@/features/enquiries/api/enquiriesApi";
import { PublicSiteHeader } from "./components/PublicSiteHeader";
import { PublicSiteFooter } from "./components/PublicSiteFooter";

const INQUIRY_TOPICS = [
  "Association Onboarding & Demo",
  "Resident / Member Support",
  "Board & Governance Setup",
  "Billing & Accounting Inquiry",
  "General Question",
];

const CONTACT_CHANNELS = [
  {
    icon: Mail,
    title: "Email",
    value: "support@nestora.app",
    accent: "bg-moss-soft text-moss",
  },
  {
    icon: Phone,
    title: "Onboarding Desk",
    value: "9978914017",
    accent: "bg-clay-soft text-clay",
  },
  {
    icon: Clock,
    title: "Support Hours",
    value: "Mon – Sat, 9:00 AM – 7:00 PM IST",
    accent: "bg-moss-soft text-moss",
  },
  {
    icon: MapPin,
    title: "Communities Served",
    value: "Associations & Gated Communities",
    accent: "bg-clay-soft text-clay",
  },
];

export const ContactPage: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [community, setCommunity] = useState("");
  const [topic, setTopic] = useState(INQUIRY_TOPICS[0]);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitEnquiry, { isLoading: isSubmitting }] = useSubmitEnquiryMutation();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in your name, email, and message.");
      return;
    }
    try {
      await submitEnquiry({
        name: name.trim(),
        email: email.trim(),
        community_name: community.trim() || undefined,
        topic,
        message: message.trim(),
      }).unwrap();
      setSubmitted(true);
      toast.success("Thank you! Your enquiry has been submitted.");
    } catch (error: any) {
      toast.error(
        typeof error?.data === "string"
          ? error.data
          : "Unable to submit your enquiry right now. Please try again."
      );
    }
  };

  const resetForm = () => {
    setName("");
    setEmail("");
    setCommunity("");
    setTopic(INQUIRY_TOPICS[0]);
    setMessage("");
    setSubmitted(false);
  };

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <PublicSiteHeader />

      <main className="flex-1 mx-auto w-full max-w-4xl px-6 py-16 md:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-clay">
            Contact Us
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold text-ink sm:text-5xl">
            Let&apos;s talk about your community
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            Have questions about onboarding your association, setting up gate security,
            or managing resident accounts? Send us a note and our team will respond
            shortly.
          </p>
        </div>

        {/* Larger Centered Contact Form */}
        <div className="mt-12 rounded-3xl border border-line bg-surface p-8 shadow-card sm:p-10">
          {submitted ? (
            <div className="py-12 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-moss-soft text-moss">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="font-display text-2xl font-bold text-ink">
                Message received
              </h2>
              <p className="mx-auto max-w-md text-sm text-muted">
                Thanks for reaching out, <span className="font-semibold text-ink">{name}</span>.
                We&apos;ve logged your inquiry regarding{" "}
                <span className="font-semibold text-ink">{topic}</span> and will follow up
                at <span className="font-semibold text-ink">{email}</span>.
              </p>
              <div className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  className="rounded-xl cursor-pointer"
                >
                  Send Another Message
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  Send us a message
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Typical response time: within 1 business day.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Full Name" required>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Mehta"
                    required
                  />
                </FormField>

                <FormField label="Email Address" required>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@association.org"
                    required
                  />
                </FormField>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField label="Community / Association Name">
                  <Input
                    value={community}
                    onChange={(e) => setCommunity(e.target.value)}
                    placeholder="e.g. Greenview Residency"
                  />
                </FormField>

                <Select
                  label="Topic"
                  value={topic}
                  onValueChange={setTopic}
                  options={INQUIRY_TOPICS}
                  placeholder="Select a topic"
                />
              </div>

              <FormField label="Message" required>
                <Textarea
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your community size, role, or how we can help..."
                  required
                />
              </FormField>

              <div className="pt-1 flex justify-end">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto rounded-xl bg-moss text-white hover:bg-moss-hover px-8 py-3 text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Send className="mr-2 h-4 w-4" />
                  {isSubmitting ? "Sending..." : "Send Message"}
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* Contact Info Strip Below Form */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CONTACT_CHANNELS.map((channel) => {
            const Icon = channel.icon;
            return (
              <div
                key={channel.title}
                className="rounded-2xl border border-line bg-surface p-5 shadow-card flex items-start gap-3"
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${channel.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink">{channel.title}</p>
                  <p className="mt-0.5 text-xs text-muted break-words">
                    {channel.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <PublicSiteFooter />
    </div>
  );
};

export default ContactPage;
