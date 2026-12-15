"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, EyeOff, ArrowRight, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuthStore } from "@/stores/auth-store";
import { ApiError } from "@/lib/http";
import { HeroPanel } from "./components/HeroPanel";

interface LoginForm {
  email: string;
  password: string;
}

export function LoginScreen() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const clearError = useAuthStore((s) => s.clearError);

  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState<LoginForm>({ email: "", password: "" });

  const updateField =
    (field: keyof LoginForm) =>
    (e: ChangeEvent<HTMLInputElement>): void => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      if (error) clearError();
    };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await login(form);
      router.replace("/dashboard");
    } catch (err) {
      // Unverified account: hand off to the OTP verification step.
      if (err instanceof ApiError && err.status === 403 && err.message.toLowerCase().includes("verify")) {
        const pending = {
          email: (form.email || "").toLowerCase(),
          emailDeliveryFailed: false,
          ts: Date.now(),
        };
        // Persisted so a reload on /verify-otp still knows which email to verify.
        window.localStorage.setItem("pendingVerification", JSON.stringify(pending));
        router.push(`/verify-otp?email=${encodeURIComponent(pending.email)}`);
      }
      // Other errors are surfaced through the store's `error`.
    }
  };

  return (
    <div className="relative flex min-h-dvh bg-[url('/image.png')] bg-cover bg-center bg-no-repeat">
      <HeroPanel />

      <div className="min-h-dvh w-full flex-1 overflow-y-auto lg:w-[45%] bg-white border-l border-[#E2E8F0] flex flex-col justify-center items-center py-8 px-4 sm:px-6 lg:px-8">
        <div className="relative z-10 w-full max-w-md py-4">
          <div className="mb-8 flex justify-center lg:hidden">
            <BrandLogo size="lg" href="/" />
          </div>

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <div className="mb-8">
              <Badge color="blue" className="mb-3">
                Sign in
              </Badge>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#11183F] lg:hidden">Continue your journey</h1>
              <h2 className="hidden text-2xl font-extrabold tracking-tight text-[#11183F] lg:block">Continue your journey</h2>
              <p className="mt-1 text-sm text-[#64748B] font-medium">Access your career readiness workspace</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <motion.div
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-2 rounded-[12px] border border-[#DC2626]/25 bg-[#DC2626]/10 p-3.5 text-sm font-medium text-[#DC2626]"
                  role="alert"
                >
                  <span className="font-bold">!</span> {error}
                </motion.div>
              )}

              <Input
                label="Email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={updateField("email")}
                prefixIcon={Briefcase}
                required
              />

              <div className="relative">
                <Input
                  label="Password"
                  name="password"
                  autoComplete="current-password"
                  type={showPassword ? "text" : "password"}
                  showPasswordToggle={false}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={updateField("password")}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-[38px] text-[#64748B] transition-colors hover:text-[#11183F]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#64748B] font-medium select-none">
                  <input
                    type="checkbox"
                    defaultChecked
                    className="h-3.5 w-3.5 rounded border-[#C7D9FF] text-[#2563EB] accent-[#2563EB] focus:ring-[#2563EB]"
                  />
                  Remember me
                </label>
                <Link href="/forgot-password" className="text-xs font-semibold text-[#2563EB] hover:underline">
                  Forgot password?
                </Link>
              </div>

              <Button type="submit" variant="primary" fullWidth size="lg" isLoading={isLoading}>
                Sign in <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E2E8F0]" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 font-medium text-[#64748B]">New to CareerSphereAI?</span>
              </div>
            </div>

            <Link href="/register" className="block">
              <Button variant="secondary" fullWidth size="lg">
                Create free account <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>

            <p className="mt-6 text-center text-xs text-[#64748B]">
              By continuing, you agree to our{" "}
              <Link href="/terms" className="font-semibold text-[#11183F] hover:text-[#2563EB] hover:underline">
                Terms
              </Link>{" "}
              &amp;{" "}
              <Link href="/privacy-policy" className="font-semibold text-[#11183F] hover:text-[#2563EB] hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default LoginScreen;
