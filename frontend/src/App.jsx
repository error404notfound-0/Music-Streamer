import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GoogleOAuthProvider } from '@react-oauth/google';
import AppRoutes from './routes';
import { Toaster } from './components/ui';
import { useAuthStore } from './store/authStore';
import ErrorBoundary from './components/ErrorBoundary';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      // 401s are handled by the axios interceptor; retrying them is pointless.
      retry: (count, error) => error?.status !== 401 && error?.status !== 404 && count < 2,
    },
  },
});

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const App = () => {
  const bootstrap = useAuthStore((s) => s.bootstrap);

  // Exchange the refresh cookie for an access token on first load.
  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const tree = (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
        <Toaster />
      </BrowserRouter>
    </QueryClientProvider>
  );

  // Only mount the Google provider when a client id is configured — it throws otherwise.
  return googleClientId ? (
    <GoogleOAuthProvider clientId={googleClientId}>{tree}</GoogleOAuthProvider>
  ) : (
    tree
  );
};

export default App;
