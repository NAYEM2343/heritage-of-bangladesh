import RoutePlaceholder from '../components/ui/RoutePlaceholder.jsx';

export default function ProfilePage() {
  return (
    <RoutePlaceholder
      eyebrow="ARCHIVE ROUTE · READER ACCOUNT"
      title="User Profile"
      banglaTitle="ব্যবহারকারী প্রোফাইল"
      routePath="/profile"
      description="This profile shell is wired in the React Router foundation. Authentication and personal dashboard state are not yet enabled."
    />
  );
}
