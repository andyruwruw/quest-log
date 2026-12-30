// Packages
import {
  Check,
  CircleHelp,
  FileText,
  Link2,
  PanelTop,
  StickyNote,
} from 'lucide-react';

// Types
import type { ItemKind } from '@quest-log/sdk';
import type { LucideIcon } from 'lucide-react';

/**
 * Icon per item kind.
 */
const KIND_ICONS: Record<ItemKind, LucideIcon> = {
  ask: CircleHelp,
  done: Check,
  note: StickyNote,
  link: Link2,
  panel: PanelTop,
  artifact: FileText,
};

export default KIND_ICONS;
