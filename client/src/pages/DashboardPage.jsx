import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Droplets,
  Moon,
  Pencil,
  Plus,
  Sun,
  Sunrise,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import {
  Button,
  Card,
  ConfirmDialog,
  DatePicker,
  EmptyState,
  ErrorMessage,
  Loader,
  ReadingModal,
  StatCard,
} from '../components/index.js';
import { useAuth } from '../hooks/useAuth.js';
import {
  fetchDailyReport,
  fetchReportByType,
} from '../services/reportService.js';
import { deleteReading } from '../services/readingService.js';
import { cn } from '../utils/cn.js';
import {
  formatDateRangeLabel,
  formatDisplayDate,
  getFirstName,
  getTodayDateString,
  shiftDateString,
} from '../utils/dateUtils.js';
import { extractApiErrors } from '../utils/errorUtils.js';

const REPORT_TABS = [
  { id: 'daily', label: 'Daily' },
  { id: 'month-to-date', label: 'Month-to-date' },
  { id: 'monthly', label: 'Previous month' },
];

const DAILY_SLOTS = [
  {
    key: 'MORNING_FASTING',
    label: 'Morning (fasting)',
    icon: Sunrise,
    iconBg: 'bg-morning-soft text-morning',
  },
  {
    key: 'AFTER_BREAKFAST',
    label: 'After breakfast',
    icon: Coffee,
    iconBg: 'bg-brand-soft text-brand',
  },
  {
    key: 'AFTER_LUNCH',
    label: 'After lunch',
    icon: Sun,
    iconBg: 'bg-success-soft text-success',
  },
  {
    key: 'AFTER_DINNER',
    label: 'After dinner',
    icon: Moon,
    iconBg: 'bg-dinner-soft text-dinner',
  },
];

const formatAverage = (value) =>
  typeof value === 'number' && Number.isFinite(value) ? value.toFixed(1) : null;

function DashboardPage() {
  const { user } = useAuth();
  const today = getTodayDateString();
  const firstName = getFirstName(user?.name);

  const [reportType, setReportType] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(today);
  const [report, setReport] = useState(null);
  const [dailyReadings, setDailyReadings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Modal & delete dialog states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [prefillSlot, setPrefillSlot] = useState('MORNING_FASTING');
  const [readingToDelete, setReadingToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const activeRequestId = useRef(0);

  const loadDashboardData = useCallback(async () => {
    const requestId = activeRequestId.current + 1;
    activeRequestId.current = requestId;

    // Clear previous state immediately to avoid showing stale data when switching reports/dates
    setReport(null);
    setDailyReadings([]);
    setErrorMessage('');
    setIsLoading(true);

    try {
      if (reportType === 'daily') {
        const res = await fetchReportByType('daily', selectedDate);
        if (activeRequestId.current !== requestId) {
          return;
        }
        const dailyData = res?.data || null;
        setReport(dailyData);
        setDailyReadings(dailyData?.readings || []);
      } else {
        const [reportRes, dailyRes] = await Promise.all([
          fetchReportByType(reportType, selectedDate),
          fetchDailyReport(selectedDate),
        ]);
        if (activeRequestId.current !== requestId) {
          return;
        }
        setReport(reportRes?.data || null);
        setDailyReadings(dailyRes?.data?.readings || []);
      }
    } catch (error) {
      if (activeRequestId.current !== requestId) {
        return;
      }
      const { message } = extractApiErrors(
        error,
        'Unable to load glucose report.'
      );
      setErrorMessage(message);
    } finally {
      if (activeRequestId.current === requestId) {
        setIsLoading(false);
      }
    }
  }, [reportType, selectedDate]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const readingsBySlot = useMemo(() => {
    const map = new Map();
    for (const reading of dailyReadings) {
      map.set(reading.slot, reading);
    }
    return map;
  }, [dailyReadings]);

  const handleDateChange = (event) => {
    const nextDate = event.target.value;
    if (!nextDate) {
      return;
    }
    if (nextDate > today) {
      setSelectedDate(today);
      return;
    }
    setSelectedDate(nextDate);
  };

  const handlePrevDay = () => {
    setSelectedDate((prev) => shiftDateString(prev, -1));
  };

  const handleNextDay = () => {
    setSelectedDate((prev) => {
      const next = shiftDateString(prev, 1);
      return next > today ? prev : next;
    });
  };

  const openAddModal = (slot = null) => {
    setEditingReading(null);
    if (slot) {
      setPrefillSlot(slot);
    } else {
      const nextEmpty = DAILY_SLOTS.find((s) => !readingsBySlot.has(s.key));
      setPrefillSlot(nextEmpty ? nextEmpty.key : 'MORNING_FASTING');
    }
    setModalOpen(true);
  };

  const openEditModal = (reading) => {
    setEditingReading(reading);
    setPrefillSlot(reading.slot);
    setModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!readingToDelete) {
      return;
    }

    setIsDeleting(true);
    try {
      await deleteReading(readingToDelete.id);
      toast.success('Reading deleted.');
      setReadingToDelete(null);
      await loadDashboardData();
    } catch (error) {
      const { message } = extractApiErrors(
        error,
        'Unable to delete reading. Please try again.'
      );
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const isDailyReport = reportType === 'daily';
  const isNextDayDisabled = selectedDate >= today;
  const activeRangeLabel = report
    ? formatDateRangeLabel(report.startDate, report.endDate)
    : '';
  const readingsCountLabel = isLoading
    ? null
    : isDailyReport
      ? `${report?.count ?? 0} of 4`
      : String(report?.count ?? 0);

  return (
    <DashboardLayout
      title="Glucose overview"
      subtitle={`Welcome back, ${firstName}. Here’s your glucose summary.`}
      actions={
        <Button
          size="md"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => openAddModal()}
        >
          Add reading
        </Button>
      }
    >
      {/* Report Controls */}
      <div
        className="bg-surface rounded-2xl border border-line p-4 sm:p-5 flex flex-col gap-4"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Segmented report tabs */}
          <div
            role="tablist"
            aria-label="Report period"
            className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-xl bg-app-bg border border-line w-full lg:w-auto"
          >
            {REPORT_TABS.map((tab) => {
              const isActive = reportType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setReportType(tab.id)}
                  className={cn(
                    'flex-1 sm:flex-none px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap',
                    isActive
                      ? 'bg-surface text-brand-dark shadow-xs border border-line'
                      : 'text-muted hover:text-ink border border-transparent'
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Date selector */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant="secondary"
              size="md"
              onClick={handlePrevDay}
              aria-label="Previous day"
              className="px-2.5 shrink-0"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </Button>

            <div className="flex-1 sm:w-48">
              <DatePicker
                label=""
                aria-label="Select report date"
                value={selectedDate}
                max={today}
                onChange={handleDateChange}
              />
            </div>

            <Button
              variant="secondary"
              size="md"
              onClick={handleNextDay}
              disabled={isNextDayDisabled}
              aria-label="Next day"
              className="px-2.5 shrink-0"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line text-xs sm:text-sm text-muted">
          <CalendarRange className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
          <span>Report range:</span>
          <span className="font-semibold text-ink">
            {isLoading
              ? 'Loading range...'
              : activeRangeLabel || formatDisplayDate(selectedDate)}
          </span>
        </div>
      </div>

      {/* Error banner */}
      <ErrorMessage
        title="Could not load report"
        message={errorMessage}
        onRetry={loadDashboardData}
      />

      {/* Four statistics cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          variant="primary"
          label="Average"
          value={formatAverage(report?.average)}
          unit="mg/dl"
          subtitle={
            report?.count
              ? `Across ${report.count} reading${report.count === 1 ? '' : 's'}`
              : 'No readings in range'
          }
          icon={Activity}
          isLoading={isLoading}
        />

        <StatCard
          label="Highest"
          value={report?.highest ?? null}
          unit="mg/dl"
          subtitle={report?.count ? 'Peak recorded value' : 'No readings in range'}
          icon={TrendingUp}
          tone="error"
          isLoading={isLoading}
        />

        <StatCard
          label="Lowest"
          value={report?.lowest ?? null}
          unit="mg/dl"
          subtitle={report?.count ? 'Lowest recorded value' : 'No readings in range'}
          icon={TrendingDown}
          tone="success"
          isLoading={isLoading}
        />

        <StatCard
          label="Readings"
          value={readingsCountLabel}
          unit={isDailyReport ? '' : 'logged'}
          subtitle={
            isDailyReport
              ? 'Daily target slots filled'
              : activeRangeLabel || 'Selected period'
          }
          icon={Droplets}
          tone="blue"
          isLoading={isLoading}
        />
      </div>

      {/* Lower two-column section */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Glucose trend section (chart module placeholder) */}
        <Card
          title="Glucose trend"
          subtitle={
            isLoading
              ? 'Fetching report summary...'
              : activeRangeLabel
                ? `Selected period: ${activeRangeLabel}`
                : 'Visual trend over time'
          }
          className="lg:col-span-7"
        >
          {isLoading ? (
            <div className="py-16 flex justify-center">
              <Loader size="md" label="Loading trend data..." />
            </div>
          ) : errorMessage ? (
            <EmptyState
              icon={BarChart3}
              title="Trend unavailable"
              description="Retry loading this report to inspect the period summary."
            />
          ) : !report || report.count === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No readings for this period"
              description={`No glucose readings were recorded between ${activeRangeLabel || formatDisplayDate(selectedDate)}.`}
              action={
                <Button
                  size="sm"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={() => openAddModal()}
                >
                  Add reading
                </Button>
              }
            />
          ) : (
            <div className="rounded-xl border border-dashed border-brand-border bg-brand-soft/45 px-6 py-12 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-surface border border-brand-border text-brand flex items-center justify-center mx-auto">
                <BarChart3 className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-ink">
                Interactive chart coming in the Charts module
              </h3>
              <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto leading-relaxed">
                {report.count} reading{report.count === 1 ? '' : 's'} loaded for{' '}
                <span className="font-medium text-ink">{activeRangeLabel}</span>{' '}
                (Avg {formatAverage(report.average)} mg/dl, range {report.lowest}–{report.highest} mg/dl).
              </p>
            </div>
          )}
        </Card>

        {/* Daily readings slot section */}
        <Card
          title="Daily readings"
          subtitle={`${formatDisplayDate(selectedDate)} · ${dailyReadings.length} of 4 logged`}
          className="lg:col-span-5"
          padding="sm"
        >
          {isLoading ? (
            <div className="py-12 flex justify-center">
              <Loader size="md" label="Loading daily slots..." />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {DAILY_SLOTS.map(({ key, label, icon: SlotIcon, iconBg }) => {
                const reading = readingsBySlot.get(key);

                return (
                  <li
                    key={key}
                    className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                          iconBg
                        )}
                        aria-hidden="true"
                      >
                        <SlotIcon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">
                          {label}
                        </p>
                        {reading ? (
                          <p className="text-xs text-muted tabular-nums">
                            <span className="text-sm font-semibold text-ink">
                              {reading.value}
                            </span>{' '}
                            mg/dl
                          </p>
                        ) : (
                          <p className="text-xs text-muted">Not recorded</p>
                        )}
                      </div>
                    </div>

                    {reading ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(reading)}
                          aria-label={`Edit ${label} reading`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-brand-dark hover:bg-brand-soft transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setReadingToDelete(reading)}
                          aria-label={`Delete ${label} reading`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-error hover:bg-error-soft transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <Button
                        variant="soft"
                        size="sm"
                        leftIcon={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => openAddModal(key)}
                        aria-label={`Add ${label} reading`}
                        className="shrink-0"
                      >
                        Add
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Add / Edit Reading Modal */}
      <ReadingModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={loadDashboardData}
        initialReading={editingReading}
        defaultDate={selectedDate}
        defaultSlot={prefillSlot}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(readingToDelete)}
        onClose={() => setReadingToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete reading?"
        message={
          readingToDelete
            ? `Are you sure you want to delete your ${readingToDelete.slotLabel} reading (${readingToDelete.value} mg/dl) for ${formatDisplayDate(readingToDelete.date)}? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
      />
    </DashboardLayout>
  );
}

export default DashboardPage;
