import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  ClipboardList,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { Button, Card, EmptyState, StatCard } from '../components/index.js';

function DashboardPage() {
  return (
    <DashboardLayout
      title="Overview"
      subtitle="Daily, month-to-date, and monthly glucose summaries will appear here."
      actions={
        <Link to="/readings">
          <Button leftIcon={<BookOpen className="w-4 h-4" />}>
            Open Logbook
          </Button>
        </Link>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Average glucose"
          value={null}
          unit="mg/dl"
          subtitle="Awaiting report integration"
          icon={Activity}
          tone="brand"
        />
        <StatCard
          label="Highest reading"
          value={null}
          unit="mg/dl"
          subtitle="Awaiting report integration"
          icon={ArrowUpRight}
          tone="error"
        />
        <StatCard
          label="Lowest reading"
          value={null}
          unit="mg/dl"
          subtitle="Awaiting report integration"
          icon={ArrowDownRight}
          tone="success"
        />
        <StatCard
          label="Total readings"
          value={0}
          subtitle="Placeholder summary"
          icon={ClipboardList}
          tone="neutral"
        />
      </div>

      <Card
        title="Overview placeholder"
        subtitle="Layout ready for live reports and daily breakdown"
      >
        <EmptyState
          title="Dashboard overview is ready"
          description="Live daily, month-to-date, and monthly report data will be connected in the upcoming modules."
          action={
            <Link to="/readings">
              <Button variant="secondary">View Logbook Placeholder</Button>
            </Link>
          }
        />
      </Card>
    </DashboardLayout>
  );
}

export default DashboardPage;
