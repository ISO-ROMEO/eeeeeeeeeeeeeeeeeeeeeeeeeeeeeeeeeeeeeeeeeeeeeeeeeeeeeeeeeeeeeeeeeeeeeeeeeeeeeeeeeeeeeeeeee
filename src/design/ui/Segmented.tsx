export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  fullWidth?: boolean;
  className?: string;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  fullWidth = false,
  className = '',
}: SegmentedProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      data-no-sheet-drag="true"
      className={`inline-flex items-center gap-1.5 p-1.5 rounded-md bg-[var(--surface-2)] border border-[var(--line)] shadow-inner overflow-x-auto overscroll-x-contain touch-pan-x no-scrollbar max-w-full ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              fullWidth ? 'flex-1 text-center' : ''
            } ${
              active
                ? 'btn-3d-primary !py-1.5'
                : 'text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--surface)]/65 transition-colors duration-150'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
