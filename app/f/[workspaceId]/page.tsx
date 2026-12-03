import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PublicSignupForm } from "@/components/PublicSignupForm";

export default async function PublicSignupPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const workspace = await db.workspace.findUnique({ where: { id: workspaceId }, select: { id: true, name: true } });
  if (!workspace) notFound();

  return (
    <main className="flex min-h-screen items-center justify-center p-6" style={{ background: "var(--color-canvas)" }}>
      <div className="mf-card w-full max-w-sm p-8">
        <h1 className="mb-1 text-lg font-semibold" style={{ color: "var(--color-ink)" }}>Stay in the loop</h1>
        <p className="mb-6 text-sm" style={{ color: "var(--color-ink-muted)" }}>
          Get updates and offers from {workspace.name}.
        </p>
        <PublicSignupForm workspaceId={workspace.id} />
      </div>
    </main>
  );
}
