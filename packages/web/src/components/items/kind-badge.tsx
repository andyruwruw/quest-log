// Packages
import React from 'react';

// Local Imports
import { Format } from '../../helpers/format';
import ToneBadge from '../status/tone-badge';
import KIND_ICONS from './kind-icons';

// Types
import type { ItemKind } from '@quest-log/sdk';

/**
 * Props for the KindBadge component.
 */
interface KindBadgeProps {
  /**
   * Item kind.
   */
  kind: ItemKind;
}

/**
 * An item's kind as an icon and word.
 *
 * @param {KindBadgeProps} props - Component props.
 * @returns {React.JSX.Element} The rendered badge.
 */
function KindBadge({ kind }: KindBadgeProps): React.JSX.Element {
  const Icon = KIND_ICONS[kind];
  return (
    <ToneBadge
      icon={<Icon size={18} />}
      label={kind}
      tone={Format.kindTone(kind)} />
  );
}

export default KindBadge;
