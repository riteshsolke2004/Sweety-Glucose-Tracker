import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Coffee,
  FilterX,
  Moon,
  Pencil,
  Plus,
  Sun,
  Sunrise,
  Trash2,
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
  ReadingForm,
} from '../components/index.js';
import { deleteReading, fetchReadings } from '../services/readingService.js';
import { cn } from '../utils/cn.js';
import { formatDisplayDate, getTodayDateString } from '../utils/dateUtils.js';
import { extractApiErrors } from '../utils/errorUtils.js';

const PAGE_SIZE = 20;

const SLOT_META = {
  MORNING_FASTING: {
    icon: Sunrise,
    iconBg: 'bg-morning-soft text-morning',
  },
  AFTER_BREAKFAST: {
    icon: Coffee,
    iconBg: 'bg-brand-soft text-brand',
  },
  AFTER_LUNCH: {
    icon: Sun,
    iconBg: 'bg-success-soft text-success',
  },
  AFTER_DINNER: {
    icon: Moon,
    iconBg: 'bg-dinner-soft text-dinner',
  },
};

const EMPTY_PAGINATION = {
  currentPage: 1,
  totalPages: 0,
  totalReadings: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

function ReadingsPage() {
  const today = getTodayDateString();

  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState(EMPTY_PAGINATION);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterDate, setFilterDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [readingToDelete, setReadingToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const requestIdRef = useRef(0);

  const loadReadings = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setErrorMessage('');
    setIsLoading(true);

    try {
      const params = {
        page: currentPage,
        limit: PAGE_SIZE,
        ...(filterDate ? { date: filterDate } : {}),
      };
      const response = await fetchReadings(params);
      if (requestIdRef.current !== requestId) {
        return;
      }

      const data = response?.data || {};
      const items = data.readings || [];
      const totalPages = data.totalPages ?? 0;

      // Guard against landing past the last page (e.g. deletions in another tab)
      if (items.length === 0 && totalPages > 0 && currentPage > totalPages) {
        setCurrentPage(totalPages);
        return;
      }

      setReadings(items);
      setPagination({
        currentPage: data.currentPage ?? currentPage,
        totalPages,
        totalReadings: data.totalReadings ?? items.length,
        hasNextPage: Boolean(data.hasNextPage),
        hasPreviousPage: Boolean(data.hasPreviousPage),
      });
    } catch (error) {
      if (requestIdRef.current !== requestId) {
        return;
      }
      const { message } = extractApiErrors(
        error,
        'Unable to load your readings. Please try again.'
      );
      setErrorMessage(message);
    } finally {
      if (requestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, [currentPage, filterDate]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  const handleFilterDateChange = (event) => {
    const value = event.target.value;
    setCurrentPage(1);
    if (value && value > today) {
      setFilterDate(today);
      return;
    }
    setFilterDate(value);
  };

  const handleClearFilter = () => {
    setFilterDate('');
    setCurrentPage(1);
  };

  const openAddForm = () => {
    setEditingReading(null);
    setFormOpen(true);
  };

  const openEditForm = (reading) => {
    setEditingReading(reading);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!readingToDelete || isDeleting) {
      return;
    }

    const wasLastItemOnPage = readings.length === 1 && currentPage > 1;
    setIsDeleting(true);

    try {
      await deleteReading(readingToDelete.id);
      toast.success('Reading deleted successfully.');
      setReadingToDelete(null);

      // Step back a page automatically when deleting the last item on the current page
      if (wasLastItemOnPage) {
        setCurrentPage((prev) => Math.max(1, prev - 1));
      } else {
        await loadReadings();
      }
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

  const { totalReadings, totalPages, hasNextPage, hasPreviousPage } = pagination;
  const rangeStart =
    totalReadings === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(currentPage * PAGE_SIZE, totalReadings);

  return (
    <DashboardLayout
      title="Logbook"
      subtitle="View, filter, edit, and delete your blood glucose readings."
      actions={
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openAddForm}>
          Add reading
        </Button>
      }
    >
      {/* Filter bar */}
      <div
        className="bg-surface rounded-2xl border border-line p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
        style={{ boxShadow: 'var(--shadow-card)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 w-full sm:w-auto">
          <div className="w-full sm:w-52">
            <DatePicker
              label="Filter by date"
              value={filterDate}
              max={today}
              onChange={handleFilterDateChange}
            />
          </div>

          {filterDate && (
            <Button
              variant="secondary"
              size="md"
              leftIcon={<FilterX className="w-4 h-4" />}
              onClick={handleClearFilter}
              className="w-full sm:w-auto"
            >
              Clear filter
            </Button>
          )}
        </div>

        <p className="text-sm text-muted">
          {isLoading ? (
            'Loading entries...'
          ) : (
            <>
              <span className="font-semibold text-ink tabular-nums">
                {totalReadings}
              </span>{' '}
              reading{totalReadings === 1 ? '' : 's'}
              {filterDate ? ` on ${formatDisplayDate(filterDate)}` : ' total'}
            </>
          )}
        </p>
      </div>

      <ErrorMessage
        title="Could not load readings"
        message={errorMessage}
        onRetry={loadReadings}
      />

      <Card padding="none">
        {isLoading ? (
          <div className="py-16 flex justify-center">
            <Loader size="md" label="Loading readings..." />
          </div>
        ) : readings.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={BookOpen}
              title={
                filterDate
                  ? `No readings on ${formatDisplayDate(filterDate)}`
                  : 'No readings recorded yet'
              }
              description={
                filterDate
                  ? 'Try another date, clear the filter, or add a reading for this date.'
                  : 'Start your logbook by recording your first blood glucose reading.'
              }
              action={
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Button
                    size="sm"
                    leftIcon={<Plus className="w-4 h-4" />}
                    onClick={openAddForm}
                  >
                    Add reading
                  </Button>
                  {filterDate && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleClearFilter}
                    >
                      Show all dates
                    </Button>
                  )}
                </div>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line bg-app-bg/60">
                    <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-muted">
                      Date
                    </th>
                    <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-muted">
                      Time slot
                    </th>
                    <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-muted">
                      Glucose value
                    </th>
                    <th className="py-3.5 px-6 text-xs font-semibold uppercase tracking-wider text-muted text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {readings.map((reading) => {
                    const meta =
                      SLOT_META[reading.slot] || SLOT_META.MORNING_FASTING;
                    const SlotIcon = meta.icon;

                    return (
                      <tr
                        key={reading.id}
                        className="hover:bg-app-bg/50 transition-colors"
                      >
                        <td className="py-4 px-6 text-sm font-medium text-ink whitespace-nowrap">
                          {formatDisplayDate(reading.date)}
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                                meta.iconBg
                              )}
                              aria-hidden="true"
                            >
                              <SlotIcon className="w-4 h-4" />
                            </span>
                            <span className="text-sm text-ink">
                              {reading.slotLabel}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap tabular-nums">
                          <span className="text-base font-bold text-ink">
                            {reading.value}
                          </span>{' '}
                          <span className="text-xs font-medium text-muted">
                            mg/dl
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditForm(reading)}
                              aria-label={`Edit ${reading.slotLabel} reading on ${formatDisplayDate(reading.date)}`}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-brand-dark hover:bg-brand-soft transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setReadingToDelete(reading)}
                              aria-label={`Delete ${reading.slotLabel} reading on ${formatDisplayDate(reading.date)}`}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-error hover:bg-error-soft transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked rows */}
            <ul className="md:hidden divide-y divide-line">
              {readings.map((reading) => {
                const meta =
                  SLOT_META[reading.slot] || SLOT_META.MORNING_FASTING;
                const SlotIcon = meta.icon;

                return (
                  <li
                    key={reading.id}
                    className="p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                          meta.iconBg
                        )}
                        aria-hidden="true"
                      >
                        <SlotIcon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">
                          {reading.slotLabel}
                        </p>
                        <p className="text-xs text-muted">
                          {formatDisplayDate(reading.date)} ·{' '}
                          <span className="font-semibold text-ink tabular-nums">
                            {reading.value} mg/dl
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(reading)}
                        aria-label={`Edit ${reading.slotLabel} reading`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-brand-dark hover:bg-brand-soft transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReadingToDelete(reading)}
                        aria-label={`Delete ${reading.slotLabel} reading`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-error hover:bg-error-soft transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Pagination footer */}
            <nav
              aria-label="Logbook pagination"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4 border-t border-line bg-app-bg/40"
            >
              <p className="text-xs sm:text-sm text-muted text-center sm:text-left">
                Showing{' '}
                <span className="font-semibold text-ink tabular-nums">
                  {rangeStart}–{rangeEnd}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-ink tabular-nums">
                  {totalReadings}
                </span>{' '}
                reading{totalReadings === 1 ? '' : 's'}
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<ChevronLeft className="w-4 h-4" />}
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={!hasPreviousPage || isLoading}
                >
                  Previous
                </Button>

                <span className="px-2 sm:px-3 text-xs sm:text-sm font-medium text-ink tabular-nums whitespace-nowrap">
                  Page {pagination.currentPage} of {Math.max(1, totalPages)}
                </span>

                <Button
                  variant="secondary"
                  size="sm"
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                  onClick={() => setCurrentPage((prev) => prev + 1)}
                  disabled={!hasNextPage || isLoading}
                >
                  Next
                </Button>
              </div>
            </nav>
          </>
        )}
      </Card>

      <ReadingForm
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={loadReadings}
        initialReading={editingReading}
        defaultDate={filterDate || today}
      />

      <ConfirmDialog
        isOpen={Boolean(readingToDelete)}
        onClose={() => setReadingToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete reading?"
        message={
          readingToDelete
            ? `Permanently delete your ${readingToDelete.slotLabel} reading of ${readingToDelete.value} mg/dl recorded on ${formatDisplayDate(readingToDelete.date)}? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
      />
    </DashboardLayout>
  );
}

export default ReadingsPage;
