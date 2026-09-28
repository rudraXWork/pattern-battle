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
import { store, useAppState } from "@/data/store";
import { api } from "@/data/api";
import { cn } from "@/lib/cn";

/**
 * Everything on this page changes real application state. The editor settings
 * are read by JudgePanel, so changing them and opening a problem shows the
 * difference immediately. Nothing here is a decorative toggle.
 */
export function Settings() {
  const { preferences, profile } = useAppState();
  const navigate = useNavigate();
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  return (
    <Page className="max-w-3xl">
      <PageHeader
        title="Settings"
        subtitle="Preferences apply immediately and survive a refresh. They are stored in this browser until the accounts backend lands."
      />

      <SectionTitle>Editor</SectionTitle>
      <Panel flush>
        <Row
          label="Font size"
          help="Applies to the code editor on problem and battle pages."
          control={
            <Segmented
              value={String(preferences.editorFontSize)}
              onChange={(v) => store.updatePreferences({ editorFontSize: Number(v) })}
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
          help="Spaces inserted per tab in the Java editor."
          control={
            <Segmented
              value={String(preferences.editorTabSize)}
              onChange={(v) => store.updatePreferences({ editorTabSize: Number(v) })}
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
              onChange={(v) => store.updatePreferences({ editorMinimap: v })}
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
              onChange={(v) => store.updatePreferences({ notifyBattleInvites: v })}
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
              onChange={(v) => store.updatePreferences({ notifyAnswers: v })}
              label="Answers"
            />
          }
        />
        <Row
          label="Event reminders"
          help="A reminder before an event you registered for starts."
          control={
            <Toggle
              checked={preferences.notifyEvents}
              onChange={(v) => store.updatePreferences({ notifyEvents: v })}
              label="Event reminders"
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
              onChange={(v) => store.updatePreferences({ publicProfile: v })}
              label="Public profile"
            />
          }
        />
      </Panel>

      <SectionTitle className="mt-8">Local data</SectionTitle>
      <Panel flush>
        <Row
          label="Reset demo data"
          help="Clears doubts and events you created in this browser and restores the seeded content."
          control={
            <Button variant="secondary" size="sm" onClick={() => setResetOpen(true)}>
              Reset
            </Button>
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
            Changing your email or password needs the accounts backend, which is Step 6 in the plan.
            Until then this section is read only.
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

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset local data?"
        description="Doubts and events you created in this browser are removed."
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                store.resetLocalData();
                setResetOpen(false);
              }}
            >
              Reset data
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-muted">
          Roadmap progress, problems and stats are seeded content and come back unchanged. Only what
          you posted locally goes.
        </p>
      </Modal>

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
          There is no real session to end yet, so this just returns you to the login screen. What you
          posted stays in this browser until you reset local data above.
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
