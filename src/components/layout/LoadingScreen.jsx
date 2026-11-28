import StarIcon from '../ui/StarIcon.jsx';

/** Full-screen (or inline) loader with a slowly turning 8-point star. */
export default function LoadingScreen({ inline = false, label = 'Loading…' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-4 ${inline ? 'py-24' : 'min-h-screen'}`}
    >
      <StarIcon className="h-12 w-12 animate-spin text-gold-500 [animation-duration:3s]" />
      <p className="muted text-sm">{label}</p>
    </div>
  );
}
