import { Route, Routes } from "react-router-dom";
import { AppShell, Page } from "@/components/layout/AppShell";
import { RequireAuth } from "@/components/layout/RequireAuth";
import { Landing } from "@/pages/Landing";
import { Login } from "@/pages/Login";
import { Dashboard } from "@/pages/Dashboard";
import { Roadmap } from "@/pages/Roadmap";
import { Questions } from "@/pages/Questions";
import { Solve } from "@/pages/Solve";
import { Battlegrounds, BattleRoom } from "@/pages/Battlegrounds";
import { Leaderboard } from "@/pages/Leaderboard";
import { Doubts, DoubtThread } from "@/pages/Doubts";
import { About } from "@/pages/About";
import { Profile } from "@/pages/Profile";
import { Settings } from "@/pages/Settings";
import { ButtonLink, EmptyState } from "@/components/ui";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/roadmap" element={<Roadmap />} />
        <Route path="/questions" element={<Questions />} />
        <Route path="/questions/:id" element={<Solve />} />
        <Route path="/battlegrounds" element={<Battlegrounds />} />
        <Route path="/battlegrounds/:id" element={<BattleRoom />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/events/*" element={
          <Page>
            <EmptyState
              title="Events are coming soon"
              body="Scheduled contests, workshops and hiring challenges will appear here. For now, you can play a private battle with friends."
              action={<ButtonLink to="/battlegrounds">Go to Battlegrounds</ButtonLink>}
            />
          </Page>
        } />
        <Route path="/doubts" element={<Doubts />} />
        <Route path="/doubts/:id" element={<DoubtThread />} />
        <Route path="/about" element={<About />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

function NotFound() {
  return (
    <Page>
      <EmptyState
        title="That page does not exist"
        body="The link may be old, or the room may have finished and been archived."
        action={<ButtonLink to="/dashboard">Back to dashboard</ButtonLink>}
      />
    </Page>
  );
}
