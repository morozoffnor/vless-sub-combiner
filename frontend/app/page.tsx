"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type Subscription } from "@/lib/api";

export default function Home() {
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [name, setName] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const s = localStorage.getItem("admin_secret") ?? "";
    setSecret(s);
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError("");
    try {
      setSubs(await api.listSubscriptions());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  function saveSecret() {
    localStorage.setItem("admin_secret", secret);
    load();
  }

  async function create() {
    if (!name.trim()) return;
    setError("");
    try {
      const sub = await api.createSubscription(name.trim());
      setSubs((prev) => [sub, ...prev]);
      setName("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function del(id: string) {
    setError("");
    try {
      await api.deleteSubscription(id);
      setSubs((prev) => prev.filter((s) => s.id !== id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 py-10 space-y-8">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-100">VLESS Sub Combiner</h1>

      <section className="space-y-2">
        <label className="text-xs text-zinc-500 uppercase tracking-widest">Admin Secret</label>
        <div className="flex gap-2">
          <input
            type="password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="your ADMIN_SECRET"
            className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-sm focus:outline-none focus:border-zinc-500"
          />
          <button onClick={saveSecret} className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 rounded text-sm">
            Save
          </button>
        </div>
      </section>

      <section className="space-y-2">
        <label className="text-xs text-zinc-500 uppercase tracking-widest">New Subscription</label>
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="subscription name"
            className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-sm focus:outline-none focus:border-zinc-500"
          />
          <button onClick={create} className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 rounded text-sm">
            Create
          </button>
        </div>
      </section>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <section className="space-y-2">
        <label className="text-xs text-zinc-500 uppercase tracking-widest">Subscriptions</label>
        {loading ? (
          <p className="text-zinc-600 text-sm">loading…</p>
        ) : subs.length === 0 ? (
          <p className="text-zinc-600 text-sm">no subscriptions yet</p>
        ) : (
          <ul className="space-y-2">
            {subs.map((s) => (
              <li key={s.id} className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded px-4 py-3">
                <Link href={`/sub?id=${s.id}`} className="font-medium hover:text-emerald-400 transition-colors">
                  {s.name}
                </Link>
                <button
                  onClick={() => del(s.id)}
                  className="text-zinc-600 hover:text-red-400 text-sm transition-colors ml-4"
                >
                  delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
