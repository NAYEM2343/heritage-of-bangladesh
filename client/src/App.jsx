import { RouterProvider } from 'react-router';
import { AuthProvider } from './context/AuthContext.jsx';
import { router } from './routes/routeConfig.jsx';

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
