import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold' | 'amber';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'btn-3d-primary',
  secondary: 'btn-3d-secondary',
  ghost: 'btn-3d-ghost',
  danger: 'btn-3d-danger',
  gold: 'btn-3d-gold',
  amber: 'btn-3d-amber',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[42px] px-4 py-2 text-xs rounded-xl gap-1.5',
  md: 'min-h-[46px] px-5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'min-h-[52px] px-6 py-3 text-base rounded-2xl gap-2.5',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  icon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap max-w-full min-w-0 overflow-hidden cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : 'shrink-0'} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : icon ? (
        <span className="shrink-0 flex items-center justify-center">{icon}</span>
      ) : null}
      <span className="truncate">{children}</span>
    </button>
  );
};
