export interface Subscription {
  id: string;
  slug: string;
  name: string;
  created_at: string;
}

export interface Key {
  id: string;
  subscription_id: string;
  label: string;
  uri: string;
  position: number;
  created_at: string;
}

function base(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
}

function secret(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("admin_secret") ?? "";
}

function headers(): HeadersInit {
  const s = secret();
  return s ? { "Content-Type": "application/json", Authorization: `Bearer ${s}` } : { "Content-Type": "application/json" };
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(base() + path, { ...init, headers: { ...headers(), ...(init?.headers ?? {}) } });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  listSubscriptions: () => req<Subscription[]>("/api/subscriptions"),
  createSubscription: (name: string) => req<Subscription>("/api/subscriptions", { method: "POST", body: JSON.stringify({ name }) }),
  deleteSubscription: (id: string) => req<void>(`/api/subscriptions/${id}`, { method: "DELETE" }),
  listKeys: (subId: string) => req<Key[]>(`/api/subscriptions/${subId}/keys`),
  addKey: (subId: string, label: string, uri: string) => req<Key>(`/api/subscriptions/${subId}/keys`, { method: "POST", body: JSON.stringify({ label, uri }) }),
  deleteKey: (subId: string, keyId: string) => req<void>(`/api/subscriptions/${subId}/keys/${keyId}`, { method: "DELETE" }),
};
