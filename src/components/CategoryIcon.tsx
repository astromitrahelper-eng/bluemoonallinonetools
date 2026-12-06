import React from 'react';
import {
  Briefcase,
  Calculator,
  Code2,
  FileText,
  Image as ImageIcon,
  SearchCheck,
  Share2,
  Sparkles,
  Type,
  Wrench,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Sparkles,
  Image: ImageIcon,
  FileText,
  Type,
  Code2,
  Calculator,
  SearchCheck,
  Share2,
  Briefcase,
  Wrench,
};

export function CategoryIcon({ icon, className = 'w-5 h-5' }: { icon: string; className?: string }) {
  const IconComp = ICON_MAP[icon] || Wrench;
  return <IconComp className={className} />;
}
