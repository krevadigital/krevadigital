import {
  Palette,
  Sparkles,
  BookOpen,
  FileText,
  Code2,
  Layers,
  PenTool,
  LayoutGrid,
  Smartphone,
  Globe,
  Cpu,
  Database,
  Megaphone,
  Briefcase,
  Zap,
  Compass,
  Monitor,
  ShoppingBag,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { HireRole } from "@prisma/client";

export const SERVICE_ICON_OPTIONS: { name: string; label: string; Icon: LucideIcon }[] = [
  { name: "Palette", label: "Palette (Brand / Art)", Icon: Palette },
  { name: "Sparkles", label: "Sparkles (Logo / Craft)", Icon: Sparkles },
  { name: "PenTool", label: "Pen Tool (Identity)", Icon: PenTool },
  { name: "BookOpen", label: "Book (Catalog / Print)", Icon: BookOpen },
  { name: "FileText", label: "Document (Brochure)", Icon: FileText },
  { name: "LayoutGrid", label: "Grid (Design System)", Icon: LayoutGrid },
  { name: "Code2", label: "Code (Custom Software)", Icon: Code2 },
  { name: "Layers", label: "Layers (Web / Full-Stack)", Icon: Layers },
  { name: "Globe", label: "Globe (Web Platform)", Icon: Globe },
  { name: "Monitor", label: "Monitor (Web UI)", Icon: Monitor },
  { name: "Smartphone", label: "Mobile (App Design)", Icon: Smartphone },
  { name: "Cpu", label: "CPU (AI / Automation)", Icon: Cpu },
  { name: "Database", label: "Database (Backend / API)", Icon: Database },
  { name: "Megaphone", label: "Megaphone (Social / Growth)", Icon: Megaphone },
  { name: "ShoppingBag", label: "Storefront (E-commerce)", Icon: ShoppingBag },
  { name: "Briefcase", label: "Briefcase (Consulting)", Icon: Briefcase },
  { name: "Compass", label: "Compass (Strategy)", Icon: Compass },
  { name: "Zap", label: "Zap (Performance)", Icon: Zap },
  { name: "Shield", label: "Shield (Security)", Icon: Shield },
];

const ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  SERVICE_ICON_OPTIONS.map((opt) => [opt.name, opt.Icon])
);

export function getServiceIconComponent(
  iconName?: string | null,
  fallbackIndex = 0
): LucideIcon {
  if (iconName && ICON_MAP[iconName]) {
    return ICON_MAP[iconName];
  }
  const defaults = [Palette, Sparkles, BookOpen, FileText, Code2, Layers];
  return defaults[fallbackIndex % defaults.length] || Layers;
}

const DEVELOPER_KEYWORDS = [
  "software",
  "website",
  "web",
  "development",
  "developer",
  "app",
  "api",
  "engineering",
  "cloud",
  "code",
  "platform",
  "ecommerce",
  "saas",
];

export function defaultHireRoleForService(title: string, slug = ""): HireRole {
  const combined = `${title} ${slug}`.toLowerCase();
  if (DEVELOPER_KEYWORDS.some((kw) => combined.includes(kw))) {
    return HireRole.DEVELOPER;
  }
  return HireRole.DESIGNER;
}

export interface ResolvedHireAction {
  role: HireRole;
  label: string;
  queryValue: string;
}

export function resolveHireAction(service: {
  hireRole?: HireRole | null;
  hireLabel?: string | null;
  title?: string;
  slug?: string;
}): ResolvedHireAction | null {
  const role =
    service.hireRole ??
    defaultHireRoleForService(service.title || "", service.slug || "");

  if (role === HireRole.NONE) {
    return null;
  }

  const customLabel = service.hireLabel?.trim();
  if (customLabel) {
    return {
      role,
      label: customLabel,
      queryValue: role === HireRole.DEVELOPER ? "developer" : "designer",
    };
  }

  if (role === HireRole.DEVELOPER) {
    return {
      role: HireRole.DEVELOPER,
      label: "Hire a Developer",
      queryValue: "developer",
    };
  }

  return {
    role: HireRole.DESIGNER,
    label: "Hire a Designer",
    queryValue: "designer",
  };
}

export function normalizeHireQueryToLabel(
  hireParam?: string | null
): string | null {
  if (!hireParam) return null;
  const trimmed = hireParam.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === "designer") return "Designer";
  if (lower === "developer") return "Developer";
  if (lower === "none") return null;
  return trimmed
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
