import type { LucideIcon } from "lucide-react";
import * as React from "react";

/**
 * Shared helper: render an icon that may be a ReactNode (element) or a
 * LucideIcon component reference. Legacy consumers pass LucideIcon values
 * where the redesigned API expects ReactNode.
 */
export function renderIcon(icon: React.ReactNode | LucideIcon): React.ReactNode {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  return React.createElement(icon as React.ElementType);
}
