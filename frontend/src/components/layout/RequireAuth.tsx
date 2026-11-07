import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAppState } from "@/data/store";

/**
 * Route guard. Anonymous visitors are sent to /login and, once they sign in,
 * bounced back to wherever they were originally headed rather than dumped on
 * the dashboard.
 *
 * Guests are allowed through deliberately: the login page offers "look around
 * first, without an account", and that has to actually work.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session } = useAppState();
  const location = useLocation();

  if (session.status === "anonymous") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <>{children}</>;
}
