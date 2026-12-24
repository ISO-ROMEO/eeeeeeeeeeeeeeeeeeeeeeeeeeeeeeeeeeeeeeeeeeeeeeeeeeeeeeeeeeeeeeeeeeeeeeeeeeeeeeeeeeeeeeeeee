import React from 'react';

export type IconButtonVariant = 'surface' | 'ghost' | 'primary' | 'tinted' | 'danger' | 'gold';

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: IconButtonVariant;
  size?: 'md' | 'lg';
}

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  surface: 'btn-3d-secondary',
  ghost: 'btn-3d-ghost text-[var(--ink-2)] hover:text-[var(--ink)]',
  primary: 'btn-3d-primary',
  tinted: 'btn-3d-tinted',
  danger: 'btn-3d-danger',
  gold: 'btn-3d-gold',
};

export const IconButton: React.FC<IconButtonProps> = ({
  label,
  variant = 'ghost',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}) => {
  const sizeClass = size === 'lg' ? 'w-12 h-12 min-w-[48px] min-h-[48px]' : 'w-11 h-11 min-w-[44px] min-h-[44px]';
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center rounded-full shrink-0 cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed disabled:transform-none ${sizeClass} ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
