import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Page, PageHeader } from "@/components/layout/AppShell";
import {
  Button,
  Field,
  Input,
  Modal,
  Panel,
  PanelHeader,
  Segmented,
  SectionTitle,
} from "@/components/ui";
import { useAppState } from "@/data/store";
import { api } from "@/data/api";
import { cn } from "@/lib/cn";

/**
 * Everything on this page changes real application state. The editor settings
 * are read by JudgePanel, so changing them and opening a problem shows the
 * difference immediately. Nothing here is a decorative toggle.
 */
export function Settings() {
  const { preferences, profile, session } = useAppState();
  const navigate = useNavigate();
  const [signOutOpen, setSignOutOpen] = useState(false);

  return (
    <Page className="max-w-3xl">
      <PageHeader
        title="Settings"
        subtitle="Preferences are saved to your account and loaded from the backend on this device."
      />

      <SectionTitle>Editor</SectionTitle>
      <Panel flush>
        <Row
          label="Font size"
          help="Applies to the code editor on problem and battle pages."
          control={
            <Segmented
              value={String(preferences.editorFontSize)}
              onChange={(v) => void api.updatePreferences({ editorFontSize: Number(v) })}
              options={[
                { value: "11.5", label: "Small" },
                { value: "12.5", label: "Default" },
                { value: "14", label: "Large" },
                { value: "16", label: "Largest" },
              ]}
            />
          }
        />
        <Row
          label="Tab size"
          help="Spaces inserted per tab in the code editor."
          control={
            <Segmented
              value={String(preferences.editorTabSize)}
              onChange={(v) => void api.updatePreferences({ editorTabSize: Number(v) })}
              options={[
                { value: "2", label: "2" },
                { value: "4", label: "4" },
                { value: "8", label: "8" },
              ]}
            />
          }
        />
        <Row
          label="Minimap"
          help="The document overview down the right edge of the editor."
          control={
            <Toggle
              checked={preferences.editorMinimap}
              onChange={(v) => void api.updatePreferences({ editorMinimap: v })}
              label="Minimap"
            />
          }
        />
      </Panel>

      <SectionTitle className="mt-8">Notifications</SectionTitle>
      <Panel flush>
        <Row
          label="Battle invites"
          help="When somebody invites you to a room."
          control={
            <Toggle
              checked={preferences.notifyBattleInvites}
              onChange={(v) => void api.updatePreferences({ notifyBattleInvites: v })}
              label="Battle invites"
            />
          }
        />
        <Row
          label="Answers to your doubts"
          help="When someone answers or comments on a question you asked."
          control={
            <Toggle
              checked={preferences.notifyAnswers}
              onChange={(v) => void api.updatePreferences({ notifyAnswers: v })}
              label="Answers"
            />
          }
        />
      </Panel>

      <SectionTitle className="mt-8">Privacy</SectionTitle>
      <Panel flush>
        <Row
          label="Public profile"
          help="Let other players open your profile from a room or an answer."
          control={
            <Toggle
              checked={preferences.publicProfile}
              onChange={(v) => void api.updatePreferences({ publicProfile: v })}
              label="Public profile"
            />
          }
        />
      </Panel>

      <SectionTitle className="mt-8">Account</SectionTitle>
      <Panel flush>
        <PanelHeader title="Signed in as" />
        <div className="flex flex-col gap-4 p-4">
          <Field label="Username">
            <Input value={profile.username} readOnly className="num" />
          </Field>
          <p className="text-[12.5px] leading-relaxed text-muted">
            Password and email changes will be added separately. Your current session is managed by the backend.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" disabled>
              Change password
            </Button>
            <Button variant="danger" size="sm" onClick={() => setSignOutOpen(true)}>
              Sign out
            </Button>
          </div>
        </div>
      </Panel>

      {session.status === "authenticated" && <DeleteAccount email={session.email} />}

      <Modal
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        title="Sign out?"
        description="Clears your session on this device and returns you to the login page."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSignOutOpen(false)}>
              Stay
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                setSignOutOpen(false);
                await api.auth.logout();
                navigate("/login", { replace: true });
              }}
            >
              Sign out
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-muted">
          Signing out revokes this session. Your submissions, progress, and settings remain saved in your account.
        </p>
      </Modal>
    </Page>
  );
}

function Row({
  label,
  help,
  control,
}: {
  label: string;
  help: string;
  control: ReactNode;
}) {
  return (
    <div className="rule flex flex-wrap items-center justify-between gap-4 px-4 py-4 last:border-0">
      <div className="min-w-0">
        <p className="text-[13.5px] text-text-hi">{label}</p>
        <p className="mt-0.5 text-[12px] text-muted">{help}</p>
      </div>
      {control}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-150",
        checked ? "border-accent/50 bg-accent/25" : "border-control bg-surface",
      )}
    >
      <span
        className={cn(
          "absolute top-1/2 size-4 -translate-y-1/2 rounded-full transition-[left,background-color] duration-150",
          checked ? "left-[calc(100%-1.25rem)] bg-accent" : "left-1 bg-control-hi",
        )}
      />
    </button>
  );
}

function DeleteAccount({ email }: { email: string | null }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [marketing, setMarketing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function close() {
    if (busy) return;
    setOpen(false);
    setSent(false);
    setCode("");
    setMarketing(false);
    setError("");
  }

  async function submit(remove: boolean) {
    setBusy(true);
    setError("");
    try {
      if (remove) await api.auth.deleteAccount(code, marketing);
      else {
        await api.auth.requestDeletion();
        setCode("");
        setSent(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4">
      <Panel flush>
        <Row
          label="Delete account"
          help="Permanently remove your profile, code, progress and posts. This cannot be undone."
          control={<Button variant="danger" size="sm" onClick={() => setOpen(true)}>Delete account</Button>}
        />
      </Panel>
      <Modal
        open={open}
        onClose={close}
        title="Permanently delete your account?"
        description="You’ll be signed out everywhere. Your submissions, activity and drafts in this browser will be erased."
        footer={
          <>
            <Button variant="ghost" disabled={busy} onClick={close}>Cancel</Button>
            <Button variant="danger" loading={busy} disabled={busy || (sent && !/^\d{6}$/.test(code))} onClick={() => void submit(sent)}>
              {sent ? "Permanently delete account" : "Email verification code"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4 text-sm">
          <p className="text-muted">Other players keep their replies and scores. Backups, email delivery records and drafts on other devices may remain.</p>
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={marketing} disabled={busy} onChange={e => setMarketing(e.target.checked)} className="mt-1 accent-[var(--color-accent)]" />
            Keep only my email for AlgoClash news and promotional offers (optional).
          </label>
          {sent ? (
            <>
              <Field label="Deletion code" helper={`Sent to ${email}. Expires in 10 minutes.`}>
                <Input autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} />
              </Field>
              <button type="button" disabled={busy} className="self-start text-accent" onClick={() => void submit(false)}>Resend code</button>
            </>
          ) : <p>We’ll send a six-digit code to {email} before deleting anything.</p>}
          {error && <p role="alert" className="text-danger">{error}</p>}
        </div>
      </Modal>
    </div>
  );
}
