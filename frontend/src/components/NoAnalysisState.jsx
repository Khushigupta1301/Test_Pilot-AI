import { Link } from 'react-router-dom';
import { GitCompare } from 'lucide-react';
import { EmptyState } from './States';

export default function NoAnalysisState({ what = 'this page' }) {
  return (
    <EmptyState
      icon={GitCompare}
      title="No analyses available yet"
      action={
        <Link to="/compare" className="btn primary">
          Compare projects
        </Link>
      }
    >
      Run your first comparison to populate {what}.
    </EmptyState>
  );
}
