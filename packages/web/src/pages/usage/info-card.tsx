// Packages
import React from 'react';

// Local Imports
import Card from '../../components/ui/primitives/card';

/**
 * Props for the InfoCard component.
 */
interface InfoCardProps {
  /**
   * Heading.
   */
  title: string;

  /**
   * Chart, table, or list.
   */
  children: React.ReactNode;
}

/**
 * A titled panel with its content at the bottom.
 *
 * @param {InfoCardProps} props - Component props.
 * @returns {React.JSX.Element} The rendered card.
 */
function InfoCard({
  title,
  children,
}: InfoCardProps): React.JSX.Element {
  return (
    <Card className='flex min-w-0 flex-col justify-between gap-md p-lg'>
      <h2 className='m-0 text-2xl'>
        {title}
      </h2>
      {children}
    </Card>
  );
}

export default InfoCard;
