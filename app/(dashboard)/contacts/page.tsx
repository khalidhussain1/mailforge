import Link from "next/link";
import { Users } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { AddContactForm } from "@/components/AddContactForm";
import { ImportContactsWizard } from "@/components/ImportContactsWizard";
import { ContactStatusButton } from "@/components/ContactStatusButton";
import { BulkSubscribeButton } from "@/components/BulkSubscribeButton";

const STATUS_BADGE: Record<string, string> = {
  SUBSCRIBED: "mf-badge-success",
  UNCONFIRMED: "mf-badge-warning",
  UNSUBSCRIBED: "mf-badge-neutral",
  BOUNCED: "mf-badge-error",
  COMPLAINED: "mf-badge-error",
};

const PAGE_SIZE = 10;

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam ?? "1"));

  const [contacts, total] = await Promise.all([
    db.contact.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { tags: { include: { tag: true } }, _count: { select: { campaignRecipients: true } } },
    }),
    db.contact.count({ where: { workspaceId: workspace.id } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <h1 className="mb-6 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <Users size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Contacts
      </h1>

      <div className="mf-card mb-6 flex flex-col gap-4 p-4">
        <AddContactForm />
        <div className="border-t pt-4" style={{ borderColor: "var(--color-border)" }}>
          <ImportContactsWizard />
        </div>
        <div className="border-t pt-4" style={{ borderColor: "var(--color-border)" }}>
          <BulkSubscribeButton />
        </div>
      </div>

      <div className="mf-card overflow-hidden">
        <table className="mf-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Name</th>
              <th>Status</th>
              <th>Tags</th>
              <th>Campaigns</th>
              <th>Added</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/contacts/${c.id}`} style={{ color: "var(--color-accent)" }} className="hover:underline">
                    {c.email}
                  </Link>
                </td>
                <td style={{ color: "var(--color-ink)" }}>{[c.firstName, c.lastName].filter(Boolean).join(" ")}</td>
                <td>
                  <span className={`mf-badge ${STATUS_BADGE[c.status]}`}>{c.status}</span>
                </td>
                <td style={{ color: "var(--color-ink-muted)" }}>{c.tags.map((t) => t.tag.name).join(", ")}</td>
                <td style={{ color: "var(--color-ink-muted)" }}>
                  <Link href={`/contacts/${c.id}`} className="hover:underline">{c._count.campaignRecipients}×</Link>
                </td>
                <td style={{ color: "var(--color-ink-muted)" }}>{c.createdAt.toLocaleDateString()}</td>
                <td><ContactStatusButton contactId={c.id} status={c.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {contacts.length === 0 && (
          <p className="p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No contacts yet.</p>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs" style={{ color: "var(--color-ink-muted)" }}>
          <span>Page {page} of {totalPages} · {total} total</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={`/contacts?page=${page - 1}`} className="mf-btn mf-btn-secondary">
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link href={`/contacts?page=${page + 1}`} className="mf-btn mf-btn-secondary">
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
