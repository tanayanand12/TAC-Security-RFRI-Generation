import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';
import { useHydrated } from '../../HydrationProvider';

const PrivateRoute = () => {
  const hydrated = useHydrated();
  const user = useSelector(state => state.auth.user);
  const isAuthenticated = user && user.accessToken;

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

export default PrivateRoute;