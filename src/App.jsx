import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { isFirebaseConfigured } from './firebase/config.js';
import { useAuth } from './context/AuthContext.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import LoadingScreen from './components/layout/LoadingScreen.jsx';
import SetupNotice from './components/layout/SetupNotice.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Goals from './pages/Goals.jsx';
import Settings from './pages/Settings.jsx';
import NotFound from './pages/NotFound.jsx';

// Reports pulls in the chart library — load it only when visited.
const Reports = lazy(() => import('./pages/Reports.jsx'));

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route
        path="/login"
        element={!isFirebaseConfigured ? <SetupNotice /> : user ? <Navigate to="/app" replace /> : <Login />}
      />
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="goals" element={<Goals />} />
        <Route
          path="reports"
          element={
            <Suspense fallback={<LoadingScreen inline label="Preparing your reports…" />}>
              <Reports />
            </Suspense>
          }
        />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
