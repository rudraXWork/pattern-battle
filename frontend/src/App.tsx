import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell, Page } from "@/components/layout/AppShell";
import { RequireAuth } from "@/components/layout/RequireAuth";
import { Login } from "@/pages/Login";
import { Dashboard } from "@/pages/Dashboard";
import { Roadmap } from "@/pages/Roadmap";
import { Questions } from "@/pages/Questions";
import { Solve } from "@/pages/Solve";
import { Battlegrounds, BattleRoom } from "@/pages/Battlegrounds";
import { Events } from "@/pages/Events";
import { EventDetail } from "@/pages/EventDetail";
import { EventManage } from "@/pages/EventManage";
import { EventProjector } from "@/pages/EventProjector";
import { Leaderboard } from "@/pages/Leaderboard";
import { Doubts, DoubtThread } from "@/pages/Doubts";
import { About } from "@/pages/About";
import { Profile } from "@/pages/Profile";
import { Settings } from "@/pages/Settings";
import { ButtonLink, EmptyState } from "@/components/ui";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {/* Full-screen venue display, outside the app chrome. */}
      <Route path="/events/:id/projector" element={<RequireAuth><EventProjector /></RequireAuth>} />

      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/roadmap" element={<Roadmap />} />
        <Route path="/questions" element={<Questions />} />
        <Route path="/questions/:id" element={<Solve />} />
        <Route path="/battlegrounds" element={<Battlegrounds />} />
        <Route path="/battlegrounds/:id" element={<BattleRoom />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route path="/events/:id/manage" element={<EventManage />} />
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
