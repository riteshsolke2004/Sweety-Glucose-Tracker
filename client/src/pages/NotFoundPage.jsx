import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { Button, Card, EmptyState } from '../components/index.js';

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-app-bg flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        <Card>
          <EmptyState
            icon={SearchX}
            title="Page not found"
            description="The page you are looking for does not exist or may have been moved."
            action={
              <Link to="/dashboard">
                <Button>Return to Overview</Button>
              </Link>
            }
          />
        </Card>
      </div>
    </div>
  );
}

export default NotFoundPage;
