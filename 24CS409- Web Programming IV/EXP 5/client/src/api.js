import { io } from "socket.io-client";
export const getToken = () => localStorage.getItem("token");
const API_BASE = import.meta.env.VITE_API_URL || "";

export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(API_BASE + "/api" + path, {
    method,
    headers: { "Content-Type": "application/json", ...(getToken() ? { Authorization: "Bearer " + getToken() } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && getToken()) { localStorage.clear(); location.href = "/login"; }
    const err = new Error(data.message || "Request failed");
    err.fields = data.errors || {};
    throw err;
  }
  return data;
}
export const connectSocket = () => io(API_BASE || undefined, { auth: { token: getToken() } });
