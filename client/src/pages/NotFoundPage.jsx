import { useLocation } from 'react-router';
import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <RoutePlaceholder
      eyebrow="404 · ARCHIVE ENTRY NOT FOUND"
      title="Page Not Found"
      banglaTitle="পৃষ্ঠাটি খুঁজে পাওয়া যায়নি"
      routePath="*"
      paramLabel="Requested Path"
      paramValue={location.pathname}
      description="The requested archive address does not match an available page in the Heritage of Bangladesh platform."
    />
  );
}
