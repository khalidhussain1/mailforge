"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Rocket } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
        name: form.get("name"),
        workspaceName: form.get("workspaceName"),
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(JSON.stringify(data.error));
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center" style={{ background: "var(--color-canvas)" }}>
      <div className="mf-card w-full max-w-sm p-8">
        <div className="mb-6 text-lg font-semibold" style={{ color: "var(--color-navy)" }}>MailForge</div>
        <h1 className="mb-6 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>Create your workspace</h1>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input name="workspaceName" placeholder="Workspace / company name" required className="mf-input" />
          <input name="name" placeholder="Your name" className="mf-input" />
          <input name="email" type="email" placeholder="Email" required className="mf-input" />
          <input name="password" type="password" placeholder="Password (8+ chars)" required minLength={8} className="mf-input" />
          {error && <p className="text-sm" style={{ color: "var(--color-error)" }}>{error}</p>}
          <button disabled={loading} className="mf-btn mf-btn-primary justify-center">
            <Rocket size={14} /> {loading ? "Creating..." : "Create workspace"}
          </button>
        </form>
        <p className="mt-4 text-sm" style={{ color: "var(--color-ink-muted)" }}>
          Already have an account? <a className="font-medium" style={{ color: "var(--color-accent)" }} href="/login">Log in</a>
        </p>
      </div>
    </main>
  );
}
