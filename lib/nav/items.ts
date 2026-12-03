import {
  LayoutDashboard,
  Megaphone,
  LayoutTemplate,
  Workflow,
  Filter,
  FormInput,
  Users,
  Building2,
  Tag,
  ShieldOff,
  BarChart3,
  TrendingUp,
  ShieldCheck,
  FileBarChart,
  Plug,
  Mail,
  UsersRound,
  ScrollText,
  Settings,
} from "lucide-react";

export interface NavItem {
  href?: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  { label: "Overview", items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }] },
  {
    label: "Marketing",
    items: [
      { href: "/campaigns", label: "Campaigns", icon: Megaphone },
      { href: "/templates", label: "Templates", icon: LayoutTemplate },
      { href: "/automations", label: "Automations", icon: Workflow },
      { href: "/segments", label: "Segments", icon: Filter },
      { href: "/forms", label: "Forms & Signup", icon: FormInput },
    ],
  },
  {
    label: "Audience",
    items: [
      { href: "/contacts", label: "Contacts", icon: Users },
      { href: "/companies", label: "Companies", icon: Building2 },
      { href: "/tags", label: "Tags", icon: Tag },
      { href: "/suppression", label: "Suppression List", icon: ShieldOff },
    ],
  },
  {
    label: "Analytics",
    items: [
      { href: "/analytics", label: "Campaign Analytics", icon: BarChart3 },
      { href: "/audience-growth", label: "Audience Growth", icon: TrendingUp },
      { href: "/deliverability", label: "Deliverability", icon: ShieldCheck },
      { href: "/reports", label: "Reports", icon: FileBarChart },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/integrations", label: "Integrations", icon: Plug },
      { href: "/settings", label: "Email Settings", icon: Mail },
      { href: "/team", label: "Team & Permissions", icon: UsersRound },
      { href: "/activity-logs", label: "Activity Logs", icon: ScrollText },
      { href: "/general-settings", label: "General Settings", icon: Settings },
    ],
  },
];
