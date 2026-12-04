import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '../components/States';

export default function NotFound() {
  return (
    <EmptyState
      icon={Compass}
      title="Page not found"
      action={
        <Link className="btn primary" to="/">
          Back to Dashboard
        </Link>
      }
    >
      That page doesn't exist. Use the sidebar to get back on track.
    </EmptyState>
  );
}
