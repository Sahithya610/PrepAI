import { useState, useEffect, type FormEvent } from "react";
import {
  Link,
  NavLink,
  Routes,
  Route,
  useNavigate,
  useParams,
  Navigate,
} from "react-router-dom";
import {
  LayoutDashboard,
  History,
  Plus,
  LogOut,
  Trash2,
  BookOpen,
  ChevronRight,
  PenLine,
} from "lucide-react";
import {
  api,
  login,
  message,
  historyKey,
  draftKey,
  read,
  type User,
  type Session,
  type Review,
  type Question,
} from "./api";
import { bank, levels, questions } from "./questions";
import { Logo } from "./Logo";

export function Auth({
  register,
  onLogin,
  expired,
}: {
  register: boolean;
  onLogin: (u: User) => void;
  expired: boolean;
}) {
  const [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const nav = useNavigate();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const { email, password, username } = Object.fromEntries(
      new FormData(e.currentTarget),
    ) as Record<string, string>;
    wait(true);
    fail("");
    let created = false;
    try {
      if (register) {
        await api.post("/auth/register", {
          email,
          password,
          username: username.trim(),
        });
        created = true;
      }
      onLogin(await login(email, password));
      nav(sessionStorage.getItem("sample") ? "/new" : "/dashboard", {
        replace: true,
      });
    } catch (err) {
      fail(
        (created ? "Account created. Log in to continue. " : "") + message(err),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <main className="wrap">
      <Logo />
      <div className="auth split">
        <div>
          <h1>{register ? "Create your account" : "Welcome back"}</h1>
          <p>
            {register
              ? "Save your sessions and get feedback on each answer."
              : "Log in to continue your interview practice."}
          </p>
        </div>
        <form className="sheet stack" onSubmit={submit}>
          {expired && (
            <p role="status">Your session expired. Please log in again.</p>
          )}
          {register && (
            <label>
              Username
              <input
                name="username"
                autoComplete="username"
                required
                minLength={3}
                maxLength={50}
              />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              minLength={register ? 8 : 1}
              autoComplete={register ? "new-password" : "current-password"}
              required
            />
            {register && <small>Use at least 8 characters.</small>}
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Please wait…" : register ? "Create account" : "Log in"}
          </button>
          <Link className="under" to={register ? "/login" : "/register"}>
            {register
              ? "Already registered? Log in"
              : "New to PrepAI? Create an account"}
          </Link>
        </form>
      </div>
    </main>
  );
}
export function Workspace({
  user,
  logout,
}: {
  user: User;
  logout: () => void;
}) {
  return (
    <div className="workspace wrap">
      <aside>
        <Logo />
        <nav>
          <NavLink to="/dashboard">
            <LayoutDashboard />
            Dashboard
          </NavLink>
          <NavLink to="/new">
            <Plus />
            New session
          </NavLink>
          <NavLink to="/history">
            <History />
            History
          </NavLink>
        </nav>
        <div className="account">
          <strong>{user.username}</strong>
          <button className="plain" onClick={logout}>
            <LogOut size={18} />
            Log out
          </button>
        </div>
      </aside>
      <main className="desk">
        <Routes>
          <Route path="/dashboard" element={<Dashboard user={user} />} />
          <Route path="/new" element={<Create user={user} />} />
          <Route path="/history" element={<Reviews user={user} />} />
          <Route path="/practice/:id" element={<Practice user={user} />} />
          <Route
            path="*"
            element={
              <Navigate
                to={sessionStorage.getItem("sample") ? "/new" : "/dashboard"}
                replace
              />
            }
          />
        </Routes>
      </main>
    </div>
  );
}
function Dashboard({ user }: { user: User }) {
  const [page, move] = useState(1),
    [items, show] = useState<Session[]>([]),
    [busy, wait] = useState(true),
    [error, fail] = useState(""),
    [reload, refresh] = useState(0);
  const [remove, choose] = useState("");
  const history = read<Review[]>(historyKey(user.id), []);
  useEffect(() => {
    let live = true;
    wait(true);
    fail("");
    api
      .get("/sessions/", { params: { page, limit: 8 } })
      .then(({ data }) => {
        if (live) show(data);
      })
      .catch((e) => {
        if (live) fail(message(e));
      })
      .finally(() => {
        if (live) wait(false);
      });
    return () => {
      live = false;
    };
  }, [page, reload]);
  async function erase(id: string) {
    wait(true);
    try {
      await api.delete("/sessions/" + id);
      localStorage.removeItem(draftKey(user.id, id));
      localStorage.setItem(
        historyKey(user.id),
        JSON.stringify(history.filter((r) => r.session_id !== id)),
      );
      choose("");
      if (page > 1 && items.length === 1) move(page - 1);
      else refresh(reload + 1);
    } catch (e) {
      fail(message(e));
      wait(false);
    }
  }
  return (
    <>
      <div className="row title">
        <h1>Your practice</h1>
        <Link className="btn primary" to="/new">
          <Plus size={18} />
          New session
        </Link>
      </div>
      <section className="sheet stack">
        <h2>Interview sessions</h2>
        {busy ? (
          <p role="status">Loading sessions…</p>
        ) : error ? (
          <>
            <p role="alert">{error}</p>
            <button onClick={() => refresh(reload + 1)}>Retry</button>
          </>
        ) : items.length === 0 ? (
          <p>
            {page === 1
              ? "Choose a role and difficulty to start your first session."
              : "No more sessions."}
          </p>
        ) : (
          items.map((s) => (
            <div key={s.id} className="entry">
              <Link to={"/practice/" + s.id}>
                <strong>{s.title}</strong>
                <small>{s.role}</small>
              </Link>
              <span>{s.difficulty}</span>
              <span>{new Date(s.created_at).toLocaleDateString()}</span>
              {remove === s.id ? (
                <div className="actions">
                  <button className="plain" onClick={() => choose("")}>
                    Cancel
                  </button>
                  <button onClick={() => erase(s.id)}>Confirm deletion</button>
                </div>
              ) : (
                <div className="inline">
                  <button
                    className="plain"
                    aria-label={"Delete " + s.title}
                    onClick={() => choose(s.id)}
                  >
                    <Trash2 size={18} />
                  </button>
                  <Link className="btn" to={"/practice/" + s.id}>
                    Practice
                  </Link>
                </div>
              )}
            </div>
          ))
        )}
        {(page > 1 || items.length === 8) && (
          <div className="row">
            <button
              disabled={busy || page === 1}
              onClick={() => move(page - 1)}
            >
              Previous
            </button>
            Page {page}
            <button
              disabled={busy || items.length < 8}
              onClick={() => move(page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>
      <Link to="/history" className="row report">
        <div>
          <h2>Performance</h2>
          <p>
            {history.length
              ? "Latest score on this browser"
              : "Submit an answer to see your first score."}
          </p>
        </div>
        {history.length > 0 && <h2>{history[0].score}/10</h2>}
        <ChevronRight />
      </Link>
    </>
  );
}
function Create({ user }: { user: User }) {
  const sample = JSON.parse(sessionStorage.getItem("sample") || "null");
  const [role, setRole] = useState<string>(sample?.role || bank[0][0]);
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const nav = useNavigate();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const title = String(fields.title).trim();
    if (!role.trim() || title.length < 3)
      return fail("Enter a role and a title with at least 3 characters.");
    wait(true);
    try {
      const { data } = await api.post<Session>("/sessions/", {
        ...fields,
        role: role.trim(),
        title,
      });
      if (sample && sample.role === role && fields.difficulty === "medium") {
        localStorage.setItem(
          draftKey(user.id, data.id),
          JSON.stringify(sample),
        );
      }
      sessionStorage.removeItem("sample");
      nav("/practice/" + data.id);
    } catch (e) {
      fail(message(e));
      wait(false);
    }
  }
  return (
    <>
      <h1>New session</h1>
      <form className="sheet stack" onSubmit={submit}>
        <label>
          Session title
          <input
            required
            name="title"
            placeholder="e.g. System design warm-up"
            minLength={3}
            maxLength={100}
            defaultValue={sample ? sample.role + " practice" : ""}
          />
        </label>
        <label>
          Interview role
          <input
            required
            list="roles"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
        </label>
        <datalist id="roles">
          {bank.map(([r]) => (
            <option key={r} value={r} />
          ))}
        </datalist>
        <label>
          Starting difficulty
          <select name="difficulty" defaultValue="medium">
            {levels.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </label>
        {sample && (
          <p>
            Your sample answer carries over with {sample.role} at medium
            difficulty.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button className="primary" disabled={busy}>
            {busy ? "Creating…" : "Start session"}
          </button>
          <Link to="/dashboard">Cancel</Link>
        </div>
      </form>
    </>
  );
}

function Practice({ user }: { user: User }) {
  const { id } = useParams();
  const [session, set] = useState<Session>(),
    [error, fail] = useState("");
  useEffect(() => {
    let live = true;
    api
      .get<Session>("/sessions/" + encodeURIComponent(id!))
      .then((r) => {
        if (live) set(r.data);
      })
      .catch((e) => {
        if (live) fail(message(e));
      });
    return () => {
      live = false;
    };
  }, [id]);
  if (error)
    return (
      <div className="sheet">
        <p role="alert">{error}</p>
        <Link className="under" to="/dashboard">
          Back to dashboard
        </Link>
      </div>
    );
  return session && session.id === id ? (
    <Editor key={id} user={user} session={session} />
  ) : (
    <p role="status">Loading session…</p>
  );
}
type Draft = { q: string; a: string; id?: string };
function Editor({ user, session: s }: { user: User; session: Session }) {
  const list = questions(s.role, s.difficulty);
  const key = draftKey(user.id, s.id),
    history = historyKey(user.id);
  const [draft, set] = useState<Draft>(() => read(key, { q: list[0], a: "" }));
  const [review, show] = useState<Review>(),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [custom, edit] = useState(!list.includes(draft.q));
  function change(next: Draft) {
    set(next);
    fail("");
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      fail(
        "Browser storage unavailable. Keep this page open until you finish.",
      );
    }
  }
  function pick(q: string) {
    if (
      !review &&
      draft.a.trim() &&
      !window.confirm("Discard this draft and change the question?")
    )
      return;
    show(undefined);
    edit(!q);
    change({ q, a: "" });
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft.q.trim() || !draft.a.trim())
      return fail("Enter a question and answer first.");
    wait(true);
    fail("");
    try {
      let id = draft.id;
      if (!id) {
        const { data } = await api.post<Question>(
          "/sessions/" + s.id + "/questions",
          { question_text: draft.q.trim() },
        );
        id = data.id;
        change({ ...draft, id });
      }
      await api.patch("/sessions/" + id + "/answer", {
        user_answer: draft.a.trim(),
      });
      const { data } = await api.post<Question>(
        "/sessions/" + id + "/feedback",
      );
      if (data.score == null || !data.ai_feedback) {
        fail("Feedback was incomplete. Please retry.");
        return;
      }
      const result = { ...data, title: s.title, time: Date.now() };
      show(result);
      try {
        localStorage.setItem(
          history,
          JSON.stringify([
            result,
            ...read<Review[]>(history, []).filter((r) => r.id !== id),
          ]),
        );
        localStorage.removeItem(key);
      } catch {
        fail(
          "Feedback received, but this browser could not save your history.",
        );
      }
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <h1>{s.title}</h1>
      <p className="byline">
        {s.role} / {s.difficulty}
      </p>
      {review ? (
        <div className="stack">
          <Result r={review} />
          <div className="actions">
            <button
              className="primary"
              onClick={() =>
                pick(list[(list.indexOf(draft.q) + 1) % list.length])
              }
            >
              Next question
            </button>
            <button
              onClick={() => {
                show(undefined);
                change({ q: draft.q, a: draft.a });
              }}
            >
              Try again
            </button>
            <Link to="/dashboard">Finish session</Link>
          </div>
        </div>
      ) : (
        <form className="split editor" onSubmit={submit}>
          <section className="stack sheet">
            <h2>
              <BookOpen />
              Question
            </h2>
            <label>
              Question bank
              <select
                disabled={busy}
                value={custom ? "" : draft.q}
                onChange={(e) => pick(e.target.value)}
              >
                {list.map((q, i) => (
                  <option value={q} key={q}>
                    Question {i + 1}
                  </option>
                ))}
                <option value="">Write my own</option>
              </select>
            </label>
            {custom ? (
              <label>
                Interview question
                <textarea
                  rows={5}
                  required
                  disabled={busy}
                  value={draft.q}
                  onChange={(e) => change({ q: e.target.value, a: draft.a })}
                />
              </label>
            ) : (
              <p className="prompt">{draft.q}</p>
            )}
          </section>
          <section className="stack sheet">
            <h2>
              <PenLine />
              Your answer
            </h2>
            <textarea
              aria-label="Your answer"
              placeholder="Explain your approach, then give an example…"
              rows={9}
              disabled={busy}
              required
              value={draft.a}
              onChange={(e) => change({ ...draft, a: e.target.value })}
            />
            <button className="primary" disabled={busy}>
              {busy ? "Reviewing your answer…" : "Get AI feedback"}
            </button>
            <small>
              Drafts and feedback are saved in this browser. Avoid sensitive
              information.
            </small>
          </section>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
function Result({ r }: { r: Review }) {
  return (
    <article className="sheet stack">
      <div className="row">
        <h2>AI feedback</h2>
        <span className="grade">{r.score}/10</span>
      </div>
      <strong>{r.question_text}</strong>
      <p className="copy">{r.ai_feedback}</p>
      <details>
        <summary>Your answer</summary>
        <p className="copy">{r.user_answer}</p>
      </details>
    </article>
  );
}
function Reviews({ user }: { user: User }) {
  const [items, set] = useState(() => read<Review[]>(historyKey(user.id), []));
  const average = items.reduce((a, r) => a + Number(r.score), 0) / items.length;
  return (
    <>
      <h1>Performance</h1>
      <p className="byline">
        Answer history for this account on this browser only.
      </p>
      {items.length ? (
        <div className="stack">
          <div className="row report">
            <h2>Average score</h2>
            <h2>{average.toFixed(1)}/10</h2>
          </div>
          {items.map((r) => (
            <details key={r.id}>
              <summary>
                {r.title} / {new Date(r.time).toLocaleDateString()} / {r.score}{" "}
                of 10
              </summary>
              <Result r={r} />
            </details>
          ))}
          <button
            onClick={() => {
              if (
                confirm(
                  "Clear all feedback history from this browser for this account?",
                )
              ) {
                localStorage.removeItem(historyKey(user.id));
                set([]);
              }
            }}
          >
            Clear local history
          </button>
        </div>
      ) : (
        <div className="sheet stack">
          <p>Complete a question to see your score and AI feedback here.</p>
          <Link className="btn primary" to="/dashboard">
            View sessions
          </Link>
        </div>
      )}
    </>
  );
}
