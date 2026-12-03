import React from 'react';

interface LogoProps {
  className?: string;
}

/**
 * Renders the single official THVIZN wordmark logo without recreating or distorting aspect ratio.
 */
export const Logo: React.FC<LogoProps> = ({ className = 'h-10 sm:h-11 md:h-12' }) => {
  return (
    <img
      src="/logos/thvizn-wordmark.png"
      alt="THVIZN"
      width={1016}
      height={656}
      className={`w-auto object-contain select-none aspect-[1016/656] ${className}`}
      draggable={false}
    />
  );
};
