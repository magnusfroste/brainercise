import { useAuth } from '@/hooks/useAuth';
import { Navigate } from 'react-router-dom';
import LandingPage from './LandingPage';

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center font-mono">
          <div className="text-4xl mb-4">🧠</div>
          <p>Laddar HjärnGym...</p>
        </div>
      </div>
    );
  }

  // Not logged in - show landing page
  if (!user) {
    return <LandingPage />;
  }

  // Logged in - redirect to dashboard
  return <Navigate to="/dashboard" replace />;
}
