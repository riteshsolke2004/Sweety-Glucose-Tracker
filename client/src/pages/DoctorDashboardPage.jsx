import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Droplets,
  Mail,
  Moon,
  Stethoscope,
  Sun,
  Sunrise,
  TrendingDown,
  TrendingUp,
  UserMinus,
  UserPlus,
  Users,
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
  GlucoseTrendChart,
  Input,
  Loader,
  Modal,
  StatCard,
} from '../components/index.js';
import { useAuth } from '../hooks/useAuth.js';
import {
  assignPatientByEmail,
  fetchAssignedPatients,
  fetchPatientReportByType,
  fetchPatientTrends,
  unassignPatient,
} from '../services/doctorService.js';
import { cn } from '../utils/cn.js';
import {
  formatDateRangeLabel,
  formatDisplayDate,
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

function DoctorDashboardPage() {
  const { user } = useAuth();
  const today = getTodayDateString();

  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [patientsError, setPatientsError] = useState('');

  const [reportType, setReportType] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(today);
  const [report, setReport] = useState(null);
  const [trends, setTrends] = useState(null);
  const [dailyReadings, setDailyReadings] = useState([]);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportError, setReportError] = useState('');

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [patientEmail, setPatientEmail] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [patientToRemove, setPatientToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);

  const reportRequestRef = useRef(0);

  const loadPatients = useCallback(async (preferredId = '') => {
    setPatientsError('');
    setLoadingPatients(true);
    try {
      const response = await fetchAssignedPatients();
      const list = response?.data?.patients || [];
      setPatients(list);

      setSelectedPatientId((current) => {
        if (preferredId && list.some((p) => p.id === preferredId)) {
          return preferredId;
        }
        if (current && list.some((p) => p.id === current)) {
          return current;
        }
        return list[0]?.id || '';
      });
    } catch (error) {
      const { message } = extractApiErrors(
        error,
        'Unable to load assigned patients.'
      );
      setPatientsError(message);
    } finally {
      setLoadingPatients(false);
    }
  }, []);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const loadPatientReport = useCallback(async () => {
    if (!selectedPatientId) {
      setReport(null);
      setTrends(null);
      setDailyReadings([]);
      return;
    }

    const requestId = reportRequestRef.current + 1;
    reportRequestRef.current = requestId;

    setReport(null);
    setTrends(null);
    setDailyReadings([]);
    setReportError('');
    setLoadingReport(true);

    try {
      if (reportType === 'daily') {
        const [dailyRes, trendRes] = await Promise.all([
          fetchPatientReportByType(selectedPatientId, 'daily', selectedDate),
          fetchPatientTrends(selectedPatientId, 'daily', selectedDate),
        ]);
        if (reportRequestRef.current !== requestId) {
          return;
        }
        const dailyData = dailyRes?.data || null;
        setReport(dailyData);
        setTrends(trendRes?.data || null);
        setDailyReadings(dailyData?.readings || []);
      } else {
        const [reportRes, dailyRes, trendRes] = await Promise.all([
          fetchPatientReportByType(selectedPatientId, reportType, selectedDate),
          fetchPatientReportByType(selectedPatientId, 'daily', selectedDate),
          fetchPatientTrends(selectedPatientId, reportType, selectedDate),
        ]);
        if (reportRequestRef.current !== requestId) {
          return;
        }
        setReport(reportRes?.data || null);
        setTrends(trendRes?.data || null);
        setDailyReadings(dailyRes?.data?.readings || []);
      }
    } catch (error) {
      if (reportRequestRef.current !== requestId) {
        return;
      }
      const { message } = extractApiErrors(
        error,
        'Unable to load patient report.'
      );
      setReportError(message);
    } finally {
      if (reportRequestRef.current === requestId) {
        setLoadingReport(false);
      }
    }
  }, [selectedPatientId, reportType, selectedDate]);

  useEffect(() => {
    loadPatientReport();
  }, [loadPatientReport]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || null,
    [patients, selectedPatientId]
  );

  const readingsBySlot = useMemo(() => {
    const map = new Map();
    for (const r of dailyReadings) {
      map.set(r.slot, r);
    }
    return map;
  }, [dailyReadings]);

  const handleAssignSubmit = async (event) => {
    event.preventDefault();
    const trimmed = patientEmail.trim();
    if (!trimmed) {
      setAssignError('Please enter the patient email address.');
      return;
    }

    setAssignError('');
    setAssigning(true);
    try {
      const response = await assignPatientByEmail(trimmed);
      const assigned = response?.data?.patient;
      toast.success(`${assigned?.name || 'Patient'} assigned successfully.`);
      setAssignModalOpen(false);
      setPatientEmail('');
      await loadPatients(assigned?.id || '');
    } catch (error) {
      const { message, fieldErrors } = extractApiErrors(
        error,
        'Unable to assign patient.'
      );
      setAssignError(fieldErrors.patientEmail || message);
    } finally {
      setAssigning(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!patientToRemove || removing) {
      return;
    }

    setRemoving(true);
    try {
      await unassignPatient(patientToRemove.id);
      toast.success(`${patientToRemove.name} removed from your list.`);
      setPatientToRemove(null);
      await loadPatients();
    } catch (error) {
      const { message } = extractApiErrors(
        error,
        'Unable to remove patient.'
      );
      toast.error(message);
    } finally {
      setRemoving(false);
    }
  };

  const isDailyReport = reportType === 'daily';
  const activeRangeLabel = report
    ? formatDateRangeLabel(report.startDate, report.endDate)
    : '';
  const trendRangeLabel = trends
    ? formatDateRangeLabel(trends.startDate, trends.endDate)
    : '';

  return (
    <DashboardLayout
      title="Doctor portal"
      subtitle={`Signed in as ${user?.name || 'Doctor'}. View read-only glucose reports for your assigned patients.`}
      actions={
        <Button
          leftIcon={<UserPlus className="w-4 h-4" />}
          onClick={() => {
            setAssignError('');
            setPatientEmail('');
            setAssignModalOpen(true);
          }}
        >
          Assign patient
        </Button>
      }
    >
      <ErrorMessage
        title="Could not load patients"
        message={patientsError}
        onRetry={() => loadPatients()}
      />

      {loadingPatients ? (
        <div className="py-16 flex justify-center">
          <Loader size="md" label="Loading assigned patients..." />
        </div>
      ) : patients.length === 0 ? (
        <Card>
          <EmptyState
            icon={Stethoscope}
            title="No assigned patients yet"
            description="Assign a patient using their registered Sweety email address to view their daily, month-to-date, and monthly glucose reports."
            action={
              <Button
                leftIcon={<UserPlus className="w-4 h-4" />}
                onClick={() => setAssignModalOpen(true)}
              >
                Assign patient
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Assigned patients selector */}
          <Card
            title="Assigned patients"
            subtitle={`${patients.length} patient${patients.length === 1 ? '' : 's'} assigned to you`}
            padding="sm"
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {patients.map((patient) => {
                const isSelected = patient.id === selectedPatientId;
                return (
                  <div
                    key={patient.id}
                    className={cn(
                      'rounded-xl border p-4 transition-colors flex flex-col gap-3',
                      isSelected
                        ? 'border-brand bg-brand-soft/50'
                        : 'border-line bg-surface hover:border-muted/50'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPatientId(patient.id)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <p className="text-sm font-semibold text-ink truncate">
                          {patient.name}
                        </p>
                        <p className="text-xs text-muted truncate">
                          {patient.email}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPatientToRemove(patient)}
                        aria-label={`Remove ${patient.name}`}
                        title="Remove patient"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-muted hover:text-error hover:bg-error-soft transition-colors cursor-pointer shrink-0"
                      >
                        <UserMinus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedPatientId(patient.id)}
                      className="grid grid-cols-2 gap-2 pt-2.5 border-t border-line/80 text-left cursor-pointer"
                    >
                      <div>
                        <p className="text-[11px] text-muted">7-day avg</p>
                        <p className="text-sm font-bold text-ink tabular-nums">
                          {patient.sevenDayAverage !== null
                            ? `${patient.sevenDayAverage.toFixed(1)} mg/dl`
                            : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-muted">Today</p>
                        <p className="text-sm font-bold text-ink tabular-nums">
                          {patient.todayCount} of 4
                        </p>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Selected patient read-only report */}
          {selectedPatient && (
            <div className="space-y-6">
              <div
                className="bg-surface rounded-2xl border border-line p-4 sm:p-5 flex flex-col gap-4"
                style={{ boxShadow: 'var(--shadow-card)' }}
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-medium text-brand">
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Read-only patient report</span>
                    </div>
                    <h2 className="text-lg font-bold text-ink truncate mt-0.5">
                      {selectedPatient.name}
                    </h2>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Patient report period"
                    className="inline-flex items-center gap-1 p-1 rounded-xl bg-app-bg border border-line w-full lg:w-auto"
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
                            'flex-1 sm:flex-none px-2.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap',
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
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-line">
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-muted">
                    <CalendarRange className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
                    <span>Report range:</span>
                    <span className="font-semibold text-ink">
                      {loadingReport
                        ? 'Loading...'
                        : activeRangeLabel || formatDisplayDate(selectedDate)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => setSelectedDate((prev) => shiftDateString(prev, -1))}
                      aria-label="Previous day"
                      className="px-2.5 shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </Button>
                    <div className="flex-1 sm:w-48">
                      <DatePicker
                        label=""
                        aria-label="Select patient report date"
                        value={selectedDate}
                        max={today}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          setSelectedDate(e.target.value > today ? today : e.target.value);
                        }}
                      />
                    </div>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() =>
                        setSelectedDate((prev) => {
                          const next = shiftDateString(prev, 1);
                          return next > today ? prev : next;
                        })
                      }
                      disabled={selectedDate >= today}
                      aria-label="Next day"
                      className="px-2.5 shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>

              <ErrorMessage
                title="Could not load patient report"
                message={reportError}
                onRetry={loadPatientReport}
              />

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
                  isLoading={loadingReport}
                />
                <StatCard
                  label="Highest"
                  value={report?.highest ?? null}
                  unit="mg/dl"
                  subtitle={report?.count ? 'Peak recorded value' : 'No readings in range'}
                  icon={TrendingUp}
                  tone="error"
                  isLoading={loadingReport}
                />
                <StatCard
                  label="Lowest"
                  value={report?.lowest ?? null}
                  unit="mg/dl"
                  subtitle={report?.count ? 'Lowest recorded value' : 'No readings in range'}
                  icon={TrendingDown}
                  tone="success"
                  isLoading={loadingReport}
                />
                <StatCard
                  label="Readings"
                  value={
                    loadingReport
                      ? null
                      : isDailyReport
                        ? `${report?.count ?? 0} of 4`
                        : String(report?.count ?? 0)
                  }
                  unit={isDailyReport ? '' : 'logged'}
                  subtitle={isDailyReport ? 'Daily slots logged' : activeRangeLabel}
                  icon={Droplets}
                  tone="blue"
                  isLoading={loadingReport}
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-12 items-start">
                <Card
                  title="Glucose trend"
                  subtitle={
                    loadingReport
                      ? 'Loading trend...'
                      : trendRangeLabel || 'Daily average trend'
                  }
                  className="lg:col-span-7"
                >
                  {loadingReport ? (
                    <div className="py-16 flex justify-center">
                      <Loader size="md" label="Loading trend chart..." />
                    </div>
                  ) : !trends?.hasData ? (
                    <EmptyState
                      icon={BarChart3}
                      title="No readings for this trend window"
                      description={`${selectedPatient.name} has no readings recorded for this period.`}
                    />
                  ) : (
                    <GlucoseTrendChart points={trends.points} height={280} />
                  )}
                </Card>

                <Card
                  title="Daily readings"
                  subtitle={`${formatDisplayDate(selectedDate)} · ${dailyReadings.length} of 4 logged`}
                  className="lg:col-span-5"
                  padding="sm"
                >
                  {loadingReport ? (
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
                                <p className="text-xs text-muted">
                                  {reading ? 'Recorded' : 'Not recorded'}
                                </p>
                              </div>
                            </div>

                            <span className="text-sm font-bold text-ink tabular-nums shrink-0">
                              {reading ? `${reading.value} mg/dl` : '—'}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </Card>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Assign patient modal */}
      <Modal
        isOpen={assignModalOpen}
        onClose={assigning ? undefined : () => setAssignModalOpen(false)}
        closeOnBackdrop={!assigning}
        title="Assign patient"
        subtitle="Enter the registered email of the patient account you want to monitor."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setAssignModalOpen(false)}
              disabled={assigning}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="assign-patient-form"
              isLoading={assigning}
            >
              {assigning ? 'Assigning...' : 'Assign patient'}
            </Button>
          </>
        }
      >
        <form id="assign-patient-form" onSubmit={handleAssignSubmit} noValidate>
          <Input
            label="Patient email address"
            name="patientEmail"
            type="email"
            placeholder="patient@example.com"
            value={patientEmail}
            onChange={(e) => {
              setPatientEmail(e.target.value);
              if (assignError) setAssignError('');
            }}
            error={assignError}
            leftIcon={<Mail className="w-4 h-4" />}
            disabled={assigning}
            autoFocus
            required
          />
        </form>
      </Modal>

      {/* Unassign confirmation */}
      <ConfirmDialog
        isOpen={Boolean(patientToRemove)}
        onClose={() => setPatientToRemove(null)}
        onConfirm={handleConfirmRemove}
        title="Remove patient?"
        message={
          patientToRemove
            ? `Remove ${patientToRemove.name} (${patientToRemove.email}) from your assigned patient list? Their readings will not be deleted.`
            : ''
        }
        confirmLabel="Remove"
        variant="danger"
        isLoading={removing}
      />
    </DashboardLayout>
  );
}

export default DoctorDashboardPage;
