import { Link } from 'react-router-dom';
import { Button, EmptyState } from '../components/common/ui';
import { FileQuestion } from 'lucide-react';

export default function NotFound() {
  return <div className="container-page py-20"><EmptyState icon={FileQuestion} title="404 · Page not found" text="The page you're looking for doesn't exist." action={<Button as={Link} to="/">Back to home</Button>} /></div>;
}
