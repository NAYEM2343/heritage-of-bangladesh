import { useParams } from 'react-router';
import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';

export default function DivisionDetailPage() {
  const { divisionSlug } = useParams();

  return (
    <RoutePlaceholder
      eyebrow="ARCHIVE ROUTE · DIVISION PROFILE"
      title="Division Details"
      banglaTitle="বিভাগীয় পরিচিতি"
      routePath="/discover/:divisionSlug"
      paramLabel="Division Slug"
      paramValue={divisionSlug}
    />
  );
}
