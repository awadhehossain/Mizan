import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { authErrorMessage, deleteAuthUser, reauthenticate, usesPasswordProvider } from '../../firebase/auth.js';
import { deleteAllUserData } from '../../firebase/db.js';
import Modal from '../ui/Modal.jsx';

/**
 * Permanently deletes every deed, goal, preset and the account itself.
 * Order matters: confirm identity FIRST (Firebase demands a recent login), then delete data,
 * then the account — so we never end up with data deleted but the account still there.
 */
export default function DeleteAccountDialog({ open, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const needsPassword = usesPasswordProvider(user);
  const ready = confirmText === 'DELETE' && (!needsPassword || password.length > 0);

  const close = () => {
    if (busy) return;
    setConfirmText('');
    setPassword('');
    setError('');
    onClose();
  };

  const run = async (e) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError('');
    try {
      await reauthenticate(user, password);
      await deleteAllUserData(user.uid);
      await deleteAuthUser(user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(authErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Delete account and all data" size="sm">
      <form onSubmit={run} className="space-y-4">
        <p className="text-sm">
          This permanently deletes <strong>every deed, goal, preset and setting</strong>, then your account. It can’t be undone. You
          may want to export your data first.
        </p>
        {needsPassword ? (
          <div>
            <label htmlFor="del-pw" className="label">
              Your password
            </label>
            <input
              id="del-pw"
              type="password"
              autoComplete="current-password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        ) : (
          <p className="muted text-xs">You’ll be asked to sign in with Google again to confirm.</p>
        )}
        <div>
          <label htmlFor="del-confirm" className="label">
            Type DELETE to confirm
          </label>
          <input
            id="del-confirm"
            data-autofocus
            className="input"
            autoComplete="off"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
          />
        </div>
        {error ? (
          <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-ghost" onClick={close} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn bg-rose-700 text-ivory-50 hover:bg-rose-600" disabled={!ready || busy}>
            {busy ? 'Deleting…' : 'Delete forever'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
