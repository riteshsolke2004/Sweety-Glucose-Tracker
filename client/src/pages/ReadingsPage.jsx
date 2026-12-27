import { Link } from 'react-router-dom';
import { BookOpen, LayoutDashboard } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { Button, Card, EmptyState } from '../components/index.js';

function ReadingsPage() {
  return (
    <DashboardLayout
      title="Logbook"
      subtitle="Add, edit, filter, and manage your daily blood glucose readings."
      actions={
        <Link to="/dashboard">
          <Button
            variant="secondary"
            leftIcon={<LayoutDashboard className="w-4 h-4" />}
          >
            Back to Overview
          </Button>
        </Link>
      }
    >
      <Card
        title="Logbook placeholder"
        subtitle="Layout ready for reading entry form and history list"
      >
        <EmptyState
          icon={BookOpen}
          title="No readings wired yet"
          description="The readings form, validation messages, edit modal, and delete confirmation dialog will be connected in the Readings module."
        />
      </Card>
    </DashboardLayout>
  );
}

export default ReadingsPage;
