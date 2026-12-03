"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Option {
  id: string;
  name: string;
}

export function CompanyPicker({ contactId, companies, currentCompanyId }: { contactId: string; companies: Option[]; currentCompanyId: string | null }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setSaving(true);
    await fetch(`/api/contacts/${contactId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ companyId: e.target.value || null }),
    });
    setSaving(false);
    router.refresh();
  }

  return (
    <select
      defaultValue={currentCompanyId ?? ""}
      onChange={handleChange}
      disabled={saving}
      className="mf-input"
      style={{ padding: "4px 8px", fontSize: "0.8rem" }}
    >
      <option value="">No company</option>
      {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  );
}
