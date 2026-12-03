"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Login failed");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center" style={{ background: "var(--color-canvas)" }}>
      <div className="mf-card w-full max-w-sm p-8">
        <div className="mb-6 text-lg font-semibold" style={{ color: "var(--color-navy)" }}>MailForge</div>
        <h1 className="mb-6 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>Log in</h1>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input name="email" type="email" placeholder="Email" required className="mf-input" />
          <input name="password" type="password" placeholder="Password" required className="mf-input" />
          {error && <p className="text-sm" style={{ color: "var(--color-error)" }}>{error}</p>}
          <button disabled={loading} className="mf-btn mf-btn-primary justify-center">
            <LogIn size={14} /> {loading ? "Logging in..." : "Log in"}
          </button>
        </form>
        <p className="mt-4 text-sm" style={{ color: "var(--color-ink-muted)" }}>
          No account? <a className="font-medium" style={{ color: "var(--color-accent)" }} href="/signup">Sign up</a>
        </p>
      </div>
    </main>
  );
}
