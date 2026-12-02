import { useParams } from 'react-router';
import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';

export default function DestinationDetailPage() {
  const { slug } = useParams();

  return (
    <RoutePlaceholder
      eyebrow="ARCHIVE ROUTE · DESTINATION ENTRY"
      title="Destination Details"
      banglaTitle="গন্তব্য বিবরণ"
      routePath="/destinations/:slug"
      paramLabel="Destination Slug"
      paramValue={slug}
    />
  );
}
