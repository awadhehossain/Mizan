import { Link } from 'react-router-dom';
import StarPattern from '../background/StarPattern.jsx';

/** Shown instead of crashing when the Firebase env variables haven't been set yet. */
export default function SetupNotice() {
  return (
    <div className="relative flex min-h-screen items-center justify-center p-6">
      <StarPattern />
      <div className="arch-card relative max-w-lg">
        <h1 className="heading mb-3 text-center text-2xl">Almost ready — connect Firebase</h1>
        <p className="muted mb-4 text-sm">
          Mizan needs your Firebase project keys before sign-in works. Add them to a <code>.env</code> file locally, or
          to <strong>Environment Variables</strong> in your Vercel project, then restart / redeploy.
        </p>
        <ol className="mb-5 list-decimal space-y-1.5 pl-5 text-sm">
          <li>Copy <code>.env.example</code> to <code>.env</code></li>
          <li>Firebase console → Project settings → Your apps → Web app → copy the config values</li>
          <li>
            Run <code>npm run dev</code> again
          </li>
        </ol>
        <p className="muted mb-5 text-xs">Full step-by-step instructions are in README.md.</p>
        <div className="text-center">
          <Link to="/" className="btn-ghost">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
