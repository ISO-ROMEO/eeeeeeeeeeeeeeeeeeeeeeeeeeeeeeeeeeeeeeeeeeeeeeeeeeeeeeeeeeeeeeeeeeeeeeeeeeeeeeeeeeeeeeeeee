import React from 'react';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
  disabled = false,
  className = '',
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      data-no-sheet-drag="true"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex items-center w-[52px] h-[30px] min-w-[52px] min-h-[30px] rounded-full transition-all duration-200 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed before:content-[''] before:absolute before:-inset-y-2 before:-inset-x-0.5 ${
        checked ? 'sakina-switch-on' : 'sakina-switch-off'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        data-checked={checked ? 'true' : 'false'}
        className="sakina-switch-thumb"
      />
    </button>
  );
};
