import { useParams } from 'react-router';
import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';

export default function ProductDetailPage() {
  const { productSlug } = useParams();

  return (
    <RoutePlaceholder
      eyebrow="ARCHIVE ROUTE · ARTISAN PRODUCT"
      title="Product Details"
      banglaTitle="পণ্যের বিবরণ"
      routePath="/marketplace/:productSlug"
      paramLabel="Product Slug"
      paramValue={productSlug}
    />
  );
}
