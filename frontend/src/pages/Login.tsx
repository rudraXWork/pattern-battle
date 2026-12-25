import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRightIcon, GithubLogoIcon, GoogleLogoIcon } from "@phosphor-icons/react";
import { Button, Input } from "@/components/ui";
import { Logo } from "@/components/layout/AppShell";
import { api } from "@/data/api";
import { providers, reset, sendCode } from "@/data/auth";

type Mode = "login" | "signup" | "reset" | "social";

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const social = params.get("social");
  const from = location.state?.from ?? (social && sessionStorage.getItem("pb-return"));
  const target = typeof from === "string" && /^\/(?![/\\])/.test(from) ? from : "/dashboard";
  const [mode, setMode] = useState<Mode>(social === "verify" ? "social" : params.get("mode") === "signup" ? "signup" : "login");
  const [config, setConfig] = useState<Awaited<ReturnType<typeof providers>>>();
  const [sent, setSent] = useState(mode === "social");
  const [cooldown, setCooldown] = useState(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(social === "error" ? "Sign-in failed. Check your verified email and try again." :
    social === "wait" ? "Wait one minute and try signing in again." : social === "mail" ? "Could not send verification email." : "");
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const signup = mode === "signup";
  const login = mode === "login";
  const title = sent ? "Check your email" : login ? "Sign in" : signup ? "Create your account" : "Reset your password";

  function switchTo(next: Mode) {
    setMode(next); setSent(false); setCode(""); setPassword(""); setError(""); setMessage(""); setCooldown(0);
    navigate("/login", { replace: true, state: { from: target } });
  }
  async function run(action: () => Promise<void>) {
    setBusy(true); setError("");
    try { await action(); }
    catch (err) { setError(err instanceof Error ? err.message : "Please try again."); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    void providers().then(setConfig).catch(api.showError);
    if (social !== "ready" || started.current) return;
    started.current = true;
    void run(async () => { await api.auth.social(); navigate(target, { replace: true }); });
  }, [social, navigate, target]);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function requestCode() {
    await sendCode(email.trim(), signup ? "signup" : "reset");
    setCode(""); setSent(true); setCooldown(60);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      if (!login && !sent) return requestCode();
      if (mode === "reset") {
        await reset(email.trim(), password, code);
        switchTo("login");
        setMessage("Password changed. Sign in with your new password.");
        return;
      }
      if (mode === "social") await api.auth.social(code);
      else if (signup) await api.auth.register({ displayName: name.trim(), email: email.trim(), password, code });
      else await api.auth.login({ email: email.trim(), password });
      navigate(target, { replace: true });
    });
  }
  function start(provider: "google" | "github") {
    if (!config?.[provider]) {
      setError("This provider needs an OAuth client ID and secret in the server settings.");
      return;
    }
    if (config.origin !== window.location.origin) {
      setError("For social sign-in, open " + config.origin + "/login in your browser.");
      return;
    }
    sessionStorage.setItem("pb-return", target);
    window.location.assign("/api/auth/" + provider + "/start");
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
        <Logo to="/" />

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
              "Private friend battles for two to four players",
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
            <Logo to="/" />
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-text-hi">{title}</h2>
          <p className="mt-2 text-sm text-muted">
            {sent ? `Enter the six-digit code sent to ${email || "your verified provider email"}. It expires in 10 minutes.`
              : login ? "Pick up where you left off." : "We’ll email you a six-digit verification code."}
          </p>
          {config?.localMail && !login && <p className="mt-3 text-xs text-muted">Local preview · Messages go to <a className="text-accent underline" href="http://127.0.0.1:18025" target="_blank" rel="noreferrer">the test inbox</a> only.</p>}
          {!sent && (login || signup) && <>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button variant="secondary" disabled={busy} onClick={() => start("google")} icon={<GoogleLogoIcon weight="bold" />}>Google</Button>
              <Button variant="secondary" disabled={busy} onClick={() => start("github")} icon={<GithubLogoIcon weight="fill" />}>GitHub</Button>
            </div>
            {config && (!config.github || !config.google) && <p className="mt-2 text-xs text-muted">{[!config.google && "Google", !config.github && "GitHub"].filter(Boolean).join(" and ")} sign-in requires setup.</p>}
            <div className="my-5 flex items-center gap-3 text-xs text-faint"><span className="h-px flex-1 bg-line" />or use email<span className="h-px flex-1 bg-line" /></div>
          </>}
          <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
            {signup && !sent && <Input label="Display name" autoComplete="name" required minLength={2} maxLength={60} value={name} onChange={e => setName(e.target.value)} />}
            {!sent && <Input label="Email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />}
            {sent && <Input label="Verification code" autoComplete="one-time-code" inputMode="numeric" required pattern="[0-9]{6}" maxLength={6} placeholder="000000" value={code} onChange={e => setCode(e.target.value)} />}
            {(login || (signup && !sent) || (mode === "reset" && sent)) && <Input label={mode === "reset" ? "New password" : "Password"} type="password" autoComplete={login ? "current-password" : "new-password"} required minLength={login ? 1 : 8} maxLength={128} placeholder={login ? "Your password" : "At least 8 characters"} value={password} onChange={e => setPassword(e.target.value)} />}
            {login && <button type="button" disabled={busy} onClick={() => switchTo("reset")} className="self-end text-xs text-accent">Forgot your password?</button>}
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            {message && <p role="status" className="text-sm text-accent">{message}</p>}
            <Button type="submit" full size="lg" loading={busy} iconRight={<ArrowRightIcon />}>
              {login ? "Sign in" : !sent ? "Send verification code" : signup ? "Verify and create account" : mode === "reset" ? "Reset password" : "Verify and sign in"}
            </Button>
            {sent && mode !== "social" && <div className="flex justify-between text-xs text-accent">
              <button type="button" disabled={busy} onClick={() => { setSent(false); setError(""); }}>Change email</button>
              <button type="button" disabled={busy || cooldown > 0} onClick={() => void run(requestCode)}>{cooldown ? `Resend in ${cooldown}s` : "Resend code"}</button>
            </div>}
          </form>
          <p className="mt-6 text-center text-sm text-muted">
            {login && "New to AlgoClash? "}
            <button className="font-semibold text-accent" disabled={busy} onClick={() => switchTo(login ? "signup" : "login")}>{login ? "Create an account" : "Back to sign in"}</button>
          </p>
          {login && <button disabled={busy} onClick={() => void run(async () => {
            await api.auth.continueAsGuest();
            navigate(target, { replace: true });
          })} className="mt-7 w-full rounded-sm border border-dashed border-control p-3 text-xs text-muted hover:text-accent">Look around first, without an account</button>}
        </div>
      </div>
    </div>
  );
}
