/** 8-point Islamic star (Rub el Hizb style): two overlapping squares. */
export default function StarIcon({ className = 'h-5 w-5', filled = false, title }) {
  return (
    <svg
      viewBox="-12 -12 24 24"
      className={className}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <rect x="-7" y="-7" width="14" height="14" />
      <rect x="-7" y="-7" width="14" height="14" transform="rotate(45)" />
      <circle r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}
