import React from "react";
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
} from "lucide-react";

interface ServiceIconProps {
  name?: string | null;
  fallbackIndex?: number;
  className?: string;
}

const DEFAULT_NAMES = [
  "Palette",
  "Sparkles",
  "BookOpen",
  "FileText",
  "Code2",
  "Layers",
];

export function ServiceIcon({
  name,
  fallbackIndex = 0,
  className = "w-5 h-5",
}: ServiceIconProps) {
  const key = name || DEFAULT_NAMES[fallbackIndex % DEFAULT_NAMES.length];

  switch (key) {
    case "Palette":
      return <Palette className={className} />;
    case "Sparkles":
      return <Sparkles className={className} />;
    case "PenTool":
      return <PenTool className={className} />;
    case "BookOpen":
      return <BookOpen className={className} />;
    case "FileText":
      return <FileText className={className} />;
    case "LayoutGrid":
      return <LayoutGrid className={className} />;
    case "Code2":
      return <Code2 className={className} />;
    case "Globe":
      return <Globe className={className} />;
    case "Monitor":
      return <Monitor className={className} />;
    case "Smartphone":
      return <Smartphone className={className} />;
    case "Cpu":
      return <Cpu className={className} />;
    case "Database":
      return <Database className={className} />;
    case "Megaphone":
      return <Megaphone className={className} />;
    case "ShoppingBag":
      return <ShoppingBag className={className} />;
    case "Briefcase":
      return <Briefcase className={className} />;
    case "Compass":
      return <Compass className={className} />;
    case "Zap":
      return <Zap className={className} />;
    case "Shield":
      return <Shield className={className} />;
    case "Layers":
    default:
      return <Layers className={className} />;
  }
}
