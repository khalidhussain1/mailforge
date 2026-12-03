import type { ComponentType } from "react";

interface StatCardProps {
  label: string;
  value: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  tone?: "default" | "success" | "warning" | "error";
}

const TONE_STYLES: Record<NonNullable<StatCardProps["tone"]>, { bg: string; fg: string }> = {
  default: { bg: "var(--color-info-bg)", fg: "var(--color-accent)" },
  success: { bg: "var(--color-success-bg)", fg: "var(--color-success)" },
  warning: { bg: "var(--color-warning-bg)", fg: "var(--color-warning)" },
  error: { bg: "var(--color-error-bg)", fg: "var(--color-error)" },
};

export function StatCard({ label, value, icon: Icon, tone = "default" }: StatCardProps) {
  const style = TONE_STYLES[tone];
  return (
    <div className="mf-card p-4">
      <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: style.bg, color: style.fg }}>
        <Icon size={16} strokeWidth={2} />
      </div>
      <div className="text-xl font-semibold" style={{ color: "var(--color-ink)" }}>{value}</div>
      <div className="mt-0.5 text-xs" style={{ color: "var(--color-ink-muted)" }}>{label}</div>
    </div>
  );
}
