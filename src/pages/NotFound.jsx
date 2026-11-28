import { Link } from 'react-router-dom';
import StarPattern from '../components/background/StarPattern.jsx';
import StarIcon from '../components/ui/StarIcon.jsx';

export default function NotFound() {
  return (
    <div className="relative isolate flex min-h-screen items-center justify-center p-6">
      <StarPattern />
      <div className="arch-card max-w-md text-center">
        <StarIcon className="mx-auto mb-4 h-12 w-12 text-gold-500" />
        <h1 className="heading text-3xl">Page not found</h1>
        <p className="muted mt-2 text-sm">This page doesn’t exist — but every moment is a chance for good.</p>
        <Link to="/" className="btn-primary mt-6">
          Go home
        </Link>
      </div>
    </div>
  );
}
