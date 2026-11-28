import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { isFirebaseConfigured } from '../../firebase/config.js';
import SetupNotice from './SetupNotice.jsx';

/** Only signed-in users get through; everyone else goes back to the landing page. */
export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!isFirebaseConfigured) return <SetupNotice />;
  if (!user) return <Navigate to="/" replace />;
  return children;
}
