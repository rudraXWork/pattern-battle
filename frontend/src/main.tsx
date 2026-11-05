import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles/index.css";
import { api } from "./data/api";

function ReadyApp() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const offline = () => { setReady(false); setError("Cannot reach the backend. Start the local services, then try again."); };
    window.addEventListener("pattern-battle:offline", offline);
    return () => window.removeEventListener("pattern-battle:offline", offline);
  }, []);
  useEffect(() => {
    let active = true;
    setError("");
    void api.bootstrap().then(() => { if (active) setReady(true); }).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [attempt]);
  if (ready) return <App />;
  return <div className="flex min-h-screen items-center justify-center bg-bg p-6 text-text"><div className="max-w-md"><h1 className="text-xl font-semibold">Pattern Battle</h1><p className="mt-3">{error || "Connecting to the backend…"}</p>{error && <button className="mt-4 text-accent" onClick={() => setAttempt((n) => n + 1)}>Try again</button>}</div></div>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ReadyApp />
    </BrowserRouter>
  </StrictMode>,
);
