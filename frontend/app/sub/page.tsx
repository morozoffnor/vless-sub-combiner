"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { api, type Key, type Subscription } from "@/lib/api";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <button onClick={copy} className="text-xs px-2 py-1 bg-zinc-800 hover:bg-zinc-700 rounded transition-colors">
      {copied ? "copied!" : "copy"}
    </button>
  );
}

function SubDetail() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const [sub, setSub] = useState<Subscription | null>(null);
  const [keys, setKeys] = useState<Key[]>([]);
  const [label, setLabel] = useState("");
  const [uri, setUri] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [subUrl, setSubUrl] = useState("");

  useEffect(() => {
    if (!id) return;
    load();
  }, [id]);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [allSubs, keyList] = await Promise.all([
        api.listSubscriptions(),
        api.listKeys(id),
      ]);
      const found = allSubs.find((s) => s.id === id) ?? null;
      setSub(found);
      setKeys(keyList);
      if (found) {
        const base = (process.env.NEXT_PUBLIC_API_URL ?? window.location.origin).replace(/\/$/, "");
        setSubUrl(`${base}/sub/${found.slug}`);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function addKey() {
    if (!uri.trim()) return;
    setError("");
    try {
      const k = await api.addKey(id, label.trim(), uri.trim());
      setKeys((prev) => [...prev, k]);
      setLabel("");
      setUri("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function deleteKey(keyId: string) {
    setError("");
    try {
      await api.deleteKey(id, keyId);
      setKeys((prev) => prev.filter((k) => k.id !== keyId));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  if (loading) return <p className="text-zinc-600 text-sm">loading…</p>;
  if (!sub) return <p className="text-red-400 text-sm">subscription not found</p>;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <Link href="/" className="text-zinc-500 hover:text-zinc-300 text-sm">← back</Link>
        <h1 className="text-2xl font-bold tracking-tight">{sub.name}</h1>
      </div>

      {subUrl && (
        <section className="space-y-2">
          <label className="text-xs text-zinc-500 uppercase tracking-widest">Subscription URL</label>
          <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-700 rounded px-3 py-2">
            <span className="flex-1 text-sm text-emerald-400 break-all">{subUrl}</span>
            <CopyButton text={subUrl} />
          </div>
          <p className="text-xs text-zinc-600">Paste this URL in your VPN client.</p>
        </section>
      )}

      <section className="space-y-2">
        <label className="text-xs text-zinc-500 uppercase tracking-widest">Add Key</label>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="label (optional)"
          className="w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-sm focus:outline-none focus:border-zinc-500"
        />
        <div className="flex gap-2">
          <input
            value={uri}
            onChange={(e) => setUri(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addKey()}
            placeholder="vless://… or vmess://… or trojan://…"
            className="flex-1 bg-zinc-900 border border-zinc-700 rounded px-3 py-2 text-sm focus:outline-none focus:border-zinc-500"
          />
          <button onClick={addKey} className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 rounded text-sm">
            Add
          </button>
        </div>
      </section>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <section className="space-y-2">
        <label className="text-xs text-zinc-500 uppercase tracking-widest">
          Keys ({keys.length})
        </label>
        {keys.length === 0 ? (
          <p className="text-zinc-600 text-sm">no keys yet</p>
        ) : (
          <ul className="space-y-2">
            {keys.map((k) => (
              <li key={k.id} className="bg-zinc-900 border border-zinc-800 rounded px-4 py-3 space-y-1">
                <div className="flex items-center justify-between">
                  {k.label
                    ? <span className="text-sm text-zinc-400">{k.label}</span>
                    : <span className="text-sm text-zinc-600 italic">no label</span>
                  }
                  <button onClick={() => deleteKey(k.id)} className="text-zinc-600 hover:text-red-400 text-sm transition-colors">
                    delete
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-500 break-all flex-1">{k.uri}</span>
                  <CopyButton text={k.uri} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function SubPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <Suspense fallback={<p className="text-zinc-600 text-sm">loading…</p>}>
        <SubDetail />
      </Suspense>
    </main>
  );
}
