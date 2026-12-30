// Packages
import React from 'react';

/**
 * Props for the fader PageLayout component.
 */
interface PageLayoutProps {
  /**
   * Page content.
   */
  children: React.ReactNode;

  /**
   * Draws the fading grid behind the page. Defaults to true.
   */
  grid?: boolean;

  /**
   * Optional extra class names.
   */
  className?: string;
}

/**
 * fader PageLayout: the standard centered, padded shell over a faint drafting
 * grid that fades out toward the edges. The grid is two static gradients on
 * one layer, with nothing animated or blurred, so it costs one paint.
 *
 * @param {PageLayoutProps} props - Component props.
 * @returns {React.JSX.Element} The rendered page shell.
 */
function PageLayout({
  children,
  grid = true,
  className = '',
}: PageLayoutProps): React.JSX.Element {
  return (
    <div className='relative isolate min-h-full'>
      {grid && (
        <div
          className='pointer-events-none absolute inset-0 -z-10 bg-[image:linear-gradient(var(--arw-fader-grid)_1px,transparent_1px),linear-gradient(90deg,var(--arw-fader-grid)_1px,transparent_1px)] bg-[length:4.5rem_3.75rem] bg-center [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]'
          aria-hidden='true' />
      )}
      <div className={`max-w-6xl mx-auto px-4 py-6 ${className}`.trim()}>
        {children}
      </div>
    </div>
  );
}

export default PageLayout;
