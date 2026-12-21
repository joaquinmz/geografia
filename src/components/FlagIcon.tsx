import React from 'react';
import { Globe2 } from 'lucide-react';

interface FlagIconProps {
  iso2?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<FlagIconProps['size']>, string> = {
  sm: 'w-5 h-3.5',
  md: 'w-7 h-5',
  lg: 'w-11 h-8',
};

/** Bandera SVG (compatible con Windows, macOS, Linux y móvil) usando flag-icons. */
export const FlagIcon: React.FC<FlagIconProps> = ({ iso2, size = 'md', className = '' }) => {
  const code = iso2?.trim().toLowerCase();
  const isValid = Boolean(code && /^[a-z]{2}$/.test(code));

  if (!isValid) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded-[3px] border border-white/15 bg-slate-800 text-slate-300 ${SIZE_CLASSES[size]} ${className}`}
      >
        <Globe2 className="h-3/4 w-3/4" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`fi fi-${code} inline-block shrink-0 rounded-[3px] border border-white/15 bg-cover bg-center shadow-sm ${SIZE_CLASSES[size]} ${className}`}
    />
  );
};
