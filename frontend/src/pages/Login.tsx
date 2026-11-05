import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRightIcon, EnvelopeSimpleIcon, GithubLogoIcon, GoogleLogoIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { Button, Input } from "@/components/ui";
import { Logo } from "@/components/layout/AppShell";
import { api } from "@/data/api";
import { AuthError } from "@/data/auth";
import { cn } from "@/lib/cn";

type Mode = "login" | "signup";

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  // come back to wherever the guard interrupted, not always the dashboard
  const redirectTo = (location.state as { from?: string } | null)?.from ?? "/dashboard";
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const next: Record<string, string> = {};
    if (!email.trim()) next.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "That does not look like a valid email.";
    if (!password) next.password = "Enter your password.";
    else if (mode === "signup" && password.length < 8)
      next.password = "Use at least 8 characters.";
    if (mode === "signup" && !name.trim()) next.name = "Enter the name other players will see.";
    return next;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      if (mode === "signup") {
        await api.auth.register({ displayName: name, email, password });
      } else {
        await api.auth.login({ email, password });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const message =
        err instanceof AuthError ? err.message : "Could not reach the server. Try again.";
      const field = err instanceof AuthError ? (err.field === "displayName" ? "name" : err.field) : undefined;
      setErrors({ [field ?? "email"]: message });
    } finally {
      setSubmitting(false);
    }
  }

  async function continueAsGuest() {
    setSubmitting(true);
    try {
      await api.auth.continueAsGuest();
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrors({ email: err instanceof Error ? err.message : "Could not start a guest session." });
    } finally { setSubmitting(false); }
  }

  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-[1fr_minmax(420px,44%)]">
      {/* left: identity panel, desktop only */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface p-12 lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage: "radial-gradient(var(--color-line) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
          }}
        />
        <Logo />

        <div className="relative max-w-md">
          <h1 className="text-3xl leading-[1.15] font-bold tracking-[-0.02em] text-text-hi">
            Learn the pattern once.
            <br />
            Recognise it every time.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Work through a structured DSA roadmap, solve original problems in the browser,
            then put the pattern to the test against your friends.
          </p>

          <div className="mt-10 flex flex-col gap-2.5 border-t border-line pt-6">
            {[
              "Pattern-wise roadmap with real mastery tracking",
              "Original problems, written and tested in house",
              "Private friend battles planned for the next phase",
            ].map((line) => (
              <p key={line} className="flex items-start gap-2.5 text-[13px] text-muted">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-accent" />
                {line}
              </p>
            ))}
          </div>
        </div>

        <p className="num relative text-[11px] text-dim">Built by Engineek</p>
      </div>

      {/* right: form */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>

          <h2 className="text-xl font-bold tracking-[-0.01em] text-text-hi">
            {mode === "login" ? "Sign in" : "Create your account"}
          </h2>
          <p className="mt-1.5 text-[13px] text-muted">
            {mode === "login"
              ? "Pick up where you left off on the roadmap."
              : "Start with Two Pointers and build from there."}
          </p>

          <div className="mt-6 flex gap-2">
            <SocialButton icon={<GoogleLogoIcon size={15} weight="bold" />} label="Google" />
            <SocialButton icon={<GithubLogoIcon size={15} weight="bold" />} label="GitHub" />
          </div>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="num text-[10px] tracking-[0.06em] text-faint uppercase">or</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
            {mode === "signup" && (
              <Input
                label="Display name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="How you appear in battles"
                error={errors.name}
                autoComplete="name"
              />
            )}

            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu"
              error={errors.email}
              autoComplete="email"
              icon={<EnvelopeSimpleIcon size={14} />}
            />

            <div>
              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
                error={errors.password}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                icon={<LockSimpleIcon size={14} />}
              />
              {mode === "login" && (
                <button
                  type="button"
                  disabled
                  title="Password reset is not available yet"
                  className="mt-2 text-xs text-muted transition-colors hover:text-accent"
                >
                  Forgot your password?
                </button>
              )}
            </div>

            <Button type="submit" full size="lg" loading={submitting} iconRight={<ArrowRightIcon size={14} />}>
              {mode === "login" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-[13px] text-muted">
            {mode === "login" ? "New to Pattern Battle?" : "Already have an account?"}{" "}
            <button
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setErrors({});
              }}
              className="font-semibold text-accent transition-opacity hover:opacity-80"
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>

          <button
            disabled={submitting}
            onClick={continueAsGuest}
            className={cn(
              "mt-8 w-full rounded-sm border border-dashed border-control py-2.5 text-xs text-muted",
              "transition-colors hover:border-control-hi hover:text-text",
            )}
          >
            Look around first, without an account
          </button>

          <p className="mt-6 border-t border-line pt-4 text-[11.5px] leading-relaxed text-faint">
            Accounts and progress are saved by the local backend. Guests can run code, but their solves do not earn progress.
          </p>
        </div>
      </div>
    </div>
  );
}

function SocialButton({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      disabled
      title="Social sign-in is not available yet"
      className="flex h-10 flex-1 items-center justify-center gap-2 rounded-sm border border-control bg-panel text-[13px] text-text transition-colors hover:border-control-hi hover:bg-raised"
    >
      {icon}
      {label}
    </button>
  );
}
