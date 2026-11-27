import {
  Combine,
  FileMinus,
  FileOutput,
  FileText,
  FileUp,
  Hash,
  Image,
  LayoutGrid,
  Lock,
  Minimize2,
  PenTool,
  RotateCw,
  ScanText,
  Scissors,
  Stamp,
  Unlock,
} from 'lucide-react';
import type { ToolDefinition } from '../../config/tools';

const ICON_MAP = {
  Combine,
  Scissors,
  RotateCw,
  LayoutGrid,
  Image,
  Stamp,
  Hash,
  Minimize2,
  FileText,
  FileUp,
  Lock,
  Unlock,
  ScanText,
  FileOutput,
  FileMinus,
  PenTool,
};

interface ToolIconProps {
  name: ToolDefinition['iconName'];
  className?: string;
}

export function ToolIcon({ name, className = 'h-5 w-5' }: ToolIconProps) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} aria-hidden="true" />;
}
