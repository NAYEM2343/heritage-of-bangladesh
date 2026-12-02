import { useParams } from 'react-router';
import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';

export default function HeritageDetailPage() {
  const { slug } = useParams();

  return (
    <RoutePlaceholder
      eyebrow="ARCHIVE ROUTE · HERITAGE RECORD"
      title="Heritage Details"
      banglaTitle="ঐতিহ্য বিবরণ"
      routePath="/heritage/:slug"
      paramLabel="Heritage Slug"
      paramValue={slug}
    />
  );
}
