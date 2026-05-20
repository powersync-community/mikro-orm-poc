import CssBaseline from '@mui/material/CssBaseline';
import { RouterProvider } from 'react-router-dom';
import { SystemProvider } from '../components/providers/SystemProvider';
import { ThemeProviderContainer } from '../components/providers/ThemeProviderContainer';
import { AuthProvider } from '../library/auth/AuthContext';
import { router } from './router';

/** Root application component that wires together theme, auth, PowerSync, and routing providers. */
export function App() {
  return (
    <ThemeProviderContainer>
      <CssBaseline />
      <AuthProvider>
        <SystemProvider>
          <RouterProvider router={router} />
        </SystemProvider>
      </AuthProvider>
    </ThemeProviderContainer>
  );
}
