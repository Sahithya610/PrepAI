import axios from "axios";
export type User = { username: string; email: string; id: string };
export type Session = {
  id: string;
  title: string;
  role: string;
  difficulty: string;
  status: string;
  created_at: string;
};
export type Question = {
  id: string;
  session_id: string;
  question_text: string;
  user_answer: string | null;
  ai_feedback: string | null;
  score: number | null;
};
export type Review = Question & { title: string; time: number };
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  timeout: 45000,
});
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("prep.token");
  if (token && !config.url?.startsWith("/auth/"))
    config.headers.Authorization = "Bearer " + token;
  return config;
});
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (
      error.response?.status === 401 &&
      error.config?.headers?.Authorization ===
        "Bearer " + sessionStorage.getItem("prep.token")
    ) {
      window.dispatchEvent(new Event("expired"));
    }
    return Promise.reject(error);
  },
);
export function message(e: unknown) {
  if (!axios.isAxiosError(e))
    return "Unable to complete this action. Check browser storage and try again.";
  const detail = e.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join(". ");
  return e.response
    ? "The server could not complete this request. Please try again."
    : "Cannot reach PrepAI. Check the API connection and try again.";
}
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export async function login(email: string, password: string) {
  const { data } = await api.post(
    "/auth/login",
    new URLSearchParams({ username: email, password }),
  );
  sessionStorage.setItem("prep.token", data.access_token);
  return (await api.get<User>("/users/me")).data;
}
export const historyKey = (id: string) => "prep.history." + id;
export const draftKey = (uid: string, id: string) =>
  "prep.draft." + uid + "." + id;
