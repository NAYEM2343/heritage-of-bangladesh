import { useLocation } from 'react-router';
import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';
import PageMeta from '../components/common/PageMeta.jsx';

export default function NotFoundPage() {
  const location = useLocation();

  return (
    <>
      <PageMeta
        title="Page Not Found"
        description="The requested address could not be found in Heritage of Bangladesh."
        noIndex
      />
      <RoutePlaceholder
      eyebrow="404 · ARCHIVE ENTRY NOT FOUND"
      title="Page Not Found"
      banglaTitle="পৃষ্ঠাটি খুঁজে পাওয়া যায়নি"
      routePath="*"
      paramLabel="Requested Path"
      paramValue={location.pathname}
      description="The requested archive address does not match an available page in the Heritage of Bangladesh platform."
    />
    </>
  );
}
