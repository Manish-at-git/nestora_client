import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { formatApiErrorDetail } from "@/services/api/apiClient";
import { MotionPage } from "@/components/common/MotionWrapper";
import { AuthVisualPanel } from "../components/AuthVisualPanel";

export const SignInPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromLanding = Boolean(
    (location.state as { fromLanding?: boolean } | null)?.fromLanding,
  );
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate("/");
    } catch (e: any) {
      // The new server returns its common { success, message, data } envelope.
      const msg = formatApiErrorDetail(e.response?.data);
      setErr(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="split-screen bg-bg">
      <AuthVisualPanel />

      <section className="flex items-center justify-center px-4 py-8 sm:px-6 sm:py-16 lg:px-12">
        <MotionPage className="w-full max-w-md" data-testid="signin-form">
          <div className="mb-6 flex items-center gap-2 sm:mb-10 lg:hidden">
            <img src="/icon.png" alt="Nestora" className="h-8 w-8 rounded-full object-contain" />
            <span className="font-display text-xl italic">Nestora</span>
          </div>

          <form onSubmit={submit}>
            {fromLanding ? (
              <button
                type="button"
                onClick={() => navigate("/")}
                className="text-sm text-muted hover:text-ink inline-flex items-center gap-1.5 mb-8 cursor-pointer"
                data-testid="signin-back-home"
              >
                <ArrowLeft size={14} /> Back to home
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="text-sm text-muted hover:text-ink inline-flex items-center gap-2 mb-8 cursor-pointer"
                data-testid="signin-back"
              >
                <ArrowLeft size={14} /> Back to code entry
              </button>
            )}
            <p className="uppercase tracking-[0.28em] text-[11px] text-muted mb-3">
              Sign in with email
            </p>
            <h1 className="font-display text-4xl mb-2">Welcome back.</h1>
            <p className="text-muted mb-8">
              Already created your account? Sign in below.
            </p>

            <div className="space-y-6">
              <div>
                <label className="block uppercase tracking-[0.22em] text-[11px] text-muted mb-2">
                  Email
                </label>
                <input
                  className="input-underline"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  data-testid="signin-email"
                />
              </div>
              <div>
                <label className="block uppercase tracking-[0.22em] text-[11px] text-muted mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    className="input-underline pr-10"
                    type={show ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                    data-testid="signin-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
                    data-testid="signin-toggle-password"
                  >
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {err && (
              <div
                className="mt-6 text-sm px-4 py-3 rounded-lg"
                style={{ background: "#F5E3DE", color: "#A64A38" }}
                data-testid="signin-error"
              >
                {err}
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate("/forgot-password")}
              className="mt-4 text-sm text-moss underline underline-offset-4 cursor-pointer"
              data-testid="signin-forgot-password"
            >
              Forgot password?
            </button>
            <button
              type="submit"
              className="btn-primary mt-8 w-full justify-center group cursor-pointer"
              disabled={loading}
              data-testid="signin-submit"
            >
              {loading ? "Signing in…" : "Sign in"}
              <ArrowRight
                size={16}
                className="group-hover:translate-x-1 transition-transform duration-200"
              />
            </button>
          </form>
        </MotionPage>
      </section>
    </div>
  );
};

export default SignInPage;
