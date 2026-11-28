import StarIcon from '../ui/StarIcon.jsx';

/** `onDark` forces light colours (used over the always-dark landing hero). */
export default function Logo({ size = 'md', onDark = false }) {
  const big = size === 'lg';
  return (
    <span className="inline-flex items-center gap-2.5">
      <StarIcon className={`${big ? 'h-10 w-10' : 'h-8 w-8'} text-gold-500`} />
      <span className="flex flex-col leading-none">
        <span
          className={`font-display ${big ? 'text-2xl' : 'text-lg'} font-bold tracking-wide ${
            onDark ? 'text-gold-300' : 'text-navy-900 dark:text-gold-300'
          }`}
        >
          Mizan
        </span>
        <span
          lang="ar"
          dir="rtl"
          className={`arabic ${big ? 'text-base' : 'text-xs'} ${onDark ? 'text-jade-300' : 'text-jade-600 dark:text-jade-300'}`}
        >
          ميزان
        </span>
      </span>
    </span>
  );
}
