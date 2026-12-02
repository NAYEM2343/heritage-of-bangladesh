import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';

export default function AdminPreviewPage() {
  return (
    <RoutePlaceholder
      eyebrow="ADMIN LAYOUT · PREVIEW SHELL"
      title="Admin Preview"
      banglaTitle="প্রশাসনিক পূর্বরূপ"
      routePath="/admin"
      description="This isolated AdminLayout preview shell is wired at /admin. Authentication and administrative operations are intentionally excluded from Phase 1B."
    />
  );
}
