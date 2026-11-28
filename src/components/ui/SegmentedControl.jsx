import { useRef } from 'react';

/**
 * A row of mutually exclusive buttons (radio group) with arrow-key support.
 * options: [{ value, label, className? }]
 */
export default function SegmentedControl({ options, value, onChange, label, size = 'md', className = '' }) {
  const refs = useRef([]);
  const index = options.findIndex((o) => o.value === value);

  const onKeyDown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const dir = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    const next = (index + dir + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  const pad = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm';

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`inline-flex rounded-xl border border-gold-500/30 bg-navy-900/5 p-1 dark:bg-navy-950/40 ${className}`}
    >
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active || (index === -1 && i === 0) ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={`${pad} rounded-lg font-semibold whitespace-nowrap transition ${
              active
                ? o.activeClassName || 'bg-gold-500 text-navy-900 shadow-sm'
                : 'text-navy-800/70 hover:text-navy-900 dark:text-ivory-200/70 dark:hover:text-ivory-50'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
