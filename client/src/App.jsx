import { RouterProvider } from 'react-router';
import { router } from './routes/routeConfig.jsx';

export default function App() {
  return <RouterProvider router={router} />;
}
