import { createRoot } from "react-dom/client";
import { BrowserRouter, Link } from "react-router-dom";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Shuffle, CodeXml } from "lucide-react";
import "@fontsource/league-gothic/latin-400.css";
import "@fontsource/newsreader/latin-400.css";
import "@fontsource/newsreader/latin-600.css";
import "./style.css";
import { bank } from "./questions";

import { Logo } from "./Logo";
function Landing() {
  function save() {
    if (answers[i]?.trim())
      sessionStorage.setItem(
        "sample",
        JSON.stringify({ role: bank[i][0], q: bank[i][1], a: answers[i] }),
      );
    else sessionStorage.removeItem("sample");
  }
  const [i, set] = useState(0);
  const [answers, write] = useState<Record<number, string>>({});
  return (
    <div className="wrap">
      <header className="bar">
        <Logo />
        <nav>
          <a href="#practice">Practice questions</a>
          <a href="#guide">How it works</a>
          <Link to="/login" onClick={save}>
            Log in
          </Link>
          <Link className="btn ink" to="/register" onClick={save}>
            Sign up
          </Link>
        </nav>
      </header>
      <main>
        <section className="hero">
          <div>
            <h1>
              Practice your
              <br />
              next interview.
            </h1>
            <p>
              Answer technical questions and get AI feedback on every attempt.
            </p>
            <div className="actions">
              <Link to="/register" onClick={save} className="btn primary">
                Start practicing
              </Link>
              <a className="btn" href="#guide">
                How it works
              </a>
            </div>
          </div>
          <article id="practice" className="deck">
            <div className="row">
              <span className="inline">
                <CodeXml />
                {bank[i][0]}
              </span>
              <span className="ticket">0{i + 1} / 05</span>
            </div>
            <label htmlFor="sample" aria-live="polite">
              {bank[i][1]}
            </label>
            <textarea
              id="sample"
              aria-label="Practice answer"
              value={answers[i] || ""}
              onChange={(e) => write({ ...answers, [i]: e.target.value })}
              placeholder="Sketch your answer here…"
            />
            <div className="row">
              {answers[i]?.trim() ? (
                <Link
                  className="under inline min-h-12"
                  to="/register"
                  onClick={save}
                >
                  Save draft
                </Link>
              ) : (
                <button
                  className="plain"
                  onClick={() =>
                    set(
                      (i + 1 + Math.floor(Math.random() * (bank.length - 1))) %
                        bank.length,
                    )
                  }
                >
                  <Shuffle size={18} />
                  Shuffle
                </button>
              )}
              <div className="inline">
                <button
                  className="square"
                  aria-label="Previous question"
                  onClick={() => set((i + 4) % 5)}
                >
                  <ArrowLeft />
                </button>
                <button
                  className="square"
                  aria-label="Next question"
                  onClick={() => set((i + 1) % 5)}
                >
                  <ArrowRight />
                </button>
              </div>
            </div>
          </article>
        </section>
        <section id="guide" className="guide">
          <h2>How it works</h2>
          <div className="split">
            <div className="sheet stack">
              <h3>Set up a session</h3>
              <p>
                Pick a role and starting difficulty. Use a practice question or
                bring your own.
              </p>
            </div>
            <div className="stack pitch">
              <h3>Review your answer</h3>
              <p>
                Get AI feedback and a score out of ten. Rewrite your answer or
                move to another question.
              </p>
            </div>
          </div>
        </section>
        <section className="guide">
          <h2>Pick a question</h2>
          {bank.map(([role, q], index) => (
            <a
              href="#practice"
              key={role}
              className="bank"
              onClick={() => {
                set(index);
                document
                  .getElementById("sample")
                  ?.focus({ preventScroll: true });
                document
                  .getElementById("practice")
                  ?.scrollIntoView({ block: "center" });
              }}
            >
              <strong>{role}</strong>
              <span>{q}</span>
              <ArrowRight />
            </a>
          ))}
        </section>
        <section className="guide">
          <h2>Before you start</h2>
          <details>
            <summary>Can I try a question without an account?</summary>
            <p>
              Yes. Write in the practice sheet above. Choose Save draft to
              register and take your answer into a session for feedback.
            </p>
          </details>
          <details>
            <summary>Where can I find past answers?</summary>
            <p>
              Open History on the browser you used to practice. Clearing site
              data removes local drafts and feedback history.
            </p>
          </details>
        </section>
      </main>
      <footer className="row">
        <Logo />
        <Link className="btn primary" onClick={save} to="/register">
          Start practicing
        </Link>
      </footer>
    </div>
  );
}
import { useEffect } from "react";
import {
  Routes,
  Route,
  useNavigate,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Auth, Workspace } from "./workspace";
import { api, type User, message } from "./api";
function App() {
  const [user, set] = useState<User>(),
    [expired, expire] = useState(false),
    [error, fail] = useState("");
  const [loading, wait] = useState(!!sessionStorage.getItem("prep.token"));
  const nav = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  function logout(timeout = false) {
    sessionStorage.removeItem("prep.token");
    sessionStorage.removeItem("sample");
    if (!timeout) {
      location.replace("/");
      return;
    }
    expire(true);
    set(undefined);
    fail("");
    nav("/login", { replace: true });
  }
  useEffect(() => {
    const handle = () => logout(true);
    window.addEventListener("expired", handle);
    if (loading)
      api
        .get<User>("/users/me")
        .then((r) => set(r.data))
        .catch((e) => {
          if (sessionStorage.getItem("prep.token")) fail(message(e));
        })
        .finally(() => wait(false));
    return () => window.removeEventListener("expired", handle);
  }, []);
  if (loading) return <p className="wrap">Opening PrepAI…</p>;
  if (error)
    return (
      <div className="wrap sheet stack">
        <p role="alert">{error}</p>
        <button onClick={() => location.reload()}>Retry</button>
        <button onClick={() => logout()}>Log out</button>
      </div>
    );
  if (user) return <Workspace user={user} logout={() => logout()} />;
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      {["login", "register"].map((path) => (
        <Route
          key={path}
          path={"/" + path}
          element={
            <Auth
              key={path}
              register={path === "register"}
              onLogin={set}
              expired={expired}
            />
          }
        />
      ))}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
