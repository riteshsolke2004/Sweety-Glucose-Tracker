import { useEffect, useMemo, useRef, useState } from 'react';
import { Droplets } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from './Modal.jsx';
import Button from './Button.jsx';
import DatePicker from './DatePicker.jsx';
import Select from './Select.jsx';
import Input from './Input.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import { TIME_SLOT_OPTIONS } from '../utils/constants.js';
import { getTodayDateString } from '../utils/dateUtils.js';
import { extractApiErrors } from '../utils/errorUtils.js';
import { validateReadingForm } from '../utils/validators.js';
import {
  createReading,
  fetchReadings,
  updateReading,
} from '../services/readingService.js';

const getFirstAvailableSlot = (occupiedSlots, fallback = 'MORNING_FASTING') => {
  const openOption = TIME_SLOT_OPTIONS.find(
    (option) => !occupiedSlots.has(option.value)
  );
  return openOption ? openOption.value : fallback;
};

function ReadingForm({
  isOpen,
  onClose,
  onSaved,
  initialReading = null,
  defaultDate = '',
  defaultSlot = '',
}) {
  const isEditing = Boolean(initialReading?.id);
  const today = getTodayDateString();

  const [formValues, setFormValues] = useState({
    date: defaultDate || today,
    slot: defaultSlot || 'MORNING_FASTING',
    value: '',
  });
  const [occupiedSlots, setOccupiedSlots] = useState(() => new Set());
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submittingRef = useRef(false);
  const slotRequestIdRef = useRef(0);
  const autoSelectSlotRef = useRef(false);

  // Initialize form whenever the modal opens or target reading changes
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const nextDate = initialReading?.date || defaultDate || getTodayDateString();
    const initialSlot =
      initialReading?.slot || defaultSlot || 'MORNING_FASTING';

    // Auto-select the first open slot when adding without an explicit slot click
    autoSelectSlotRef.current = !initialReading && !defaultSlot;

    setFormValues({
      date: nextDate,
      slot: initialSlot,
      value: initialReading ? String(initialReading.value) : '',
    });
    setFieldErrors({});
    setServerError('');
    setOccupiedSlots(new Set());
  }, [isOpen, initialReading, defaultDate, defaultSlot]);

  // Fetch already-logged slots for the chosen date to guide slot selection
  useEffect(() => {
    if (!isOpen || !formValues.date || formValues.date > today) {
      return undefined;
    }

    const requestId = slotRequestIdRef.current + 1;
    slotRequestIdRef.current = requestId;
    setIsLoadingSlots(true);

    const loadOccupiedSlots = async () => {
      try {
        const response = await fetchReadings({ date: formValues.date });
        if (slotRequestIdRef.current !== requestId) {
          return;
        }

        const taken = new Set();
        for (const item of response?.data?.readings || []) {
          if (initialReading?.id && item.id === initialReading.id) {
            continue;
          }
          taken.add(item.slot);
        }

        setOccupiedSlots(taken);

        if (autoSelectSlotRef.current) {
          autoSelectSlotRef.current = false;
          const nextAvailable = getFirstAvailableSlot(taken);
          setFormValues((prev) => ({
            ...prev,
            slot: taken.has(prev.slot) ? nextAvailable : prev.slot || nextAvailable,
          }));
        }
      } catch {
        // Non-blocking hint lookup; backend still validates strictly on submit
        if (slotRequestIdRef.current === requestId) {
          setOccupiedSlots(new Set());
        }
      } finally {
        if (slotRequestIdRef.current === requestId) {
          setIsLoadingSlots(false);
        }
      }
    };

    loadOccupiedSlots();

    return () => {
      slotRequestIdRef.current += 1;
    };
  }, [isOpen, formValues.date, today, initialReading?.id]);

  const slotOptions = useMemo(
    () =>
      TIME_SLOT_OPTIONS.map((option) => ({
        value: option.value,
        label: occupiedSlots.has(option.value)
          ? `${option.label} (already logged)`
          : option.label,
      })),
    [occupiedSlots]
  );

  const isDayFull = !isEditing && occupiedSlots.size >= TIME_SLOT_OPTIONS.length;

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === 'date' && !isEditing) {
      autoSelectSlotRef.current = true;
    }

    setFormValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (serverError) {
      setServerError('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    setServerError('');

    const validationErrors = validateReadingForm(formValues);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    submittingRef.current = true;
    setFieldErrors({});
    setIsSubmitting(true);

    const payload = {
      date: formValues.date,
      slot: formValues.slot,
      value: Number(formValues.value),
    };

    try {
      const response = isEditing
        ? await updateReading(initialReading.id, payload)
        : await createReading(payload);

      toast.success(
        isEditing
          ? 'Reading updated successfully.'
          : 'Reading saved successfully.'
      );
      await onSaved?.(response?.data?.reading);
      onClose?.();
    } catch (error) {
      const { message, fieldErrors: apiFieldErrors } = extractApiErrors(
        error,
        'Unable to save reading. Please try again.'
      );
      setFieldErrors(apiFieldErrors);
      if (Object.keys(apiFieldErrors).length === 0) {
        setServerError(message);
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? undefined : onClose}
      closeOnBackdrop={!isSubmitting}
      title={isEditing ? 'Edit reading' : 'Add reading'}
      subtitle="Record a whole-number glucose value between 40 and 600 mg/dl."
      size="sm"
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="reading-form"
            isLoading={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : 'Save reading'}
          </Button>
        </>
      }
    >
      <form
        id="reading-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <ErrorMessage title="" message={serverError} />

        {isDayFull && !serverError && (
          <div
            role="status"
            className="rounded-xl border border-line bg-brand-soft/60 px-3.5 py-2.5 text-xs font-medium text-ink"
          >
            You already have 4 readings logged for this date. Edit an existing
            entry or choose another date.
          </div>
        )}

        <DatePicker
          label="Date"
          name="date"
          value={formValues.date}
          max={today}
          onChange={handleChange}
          error={fieldErrors.date}
          disabled={isSubmitting}
          required
        />

        <Select
          label="Time slot"
          name="slot"
          value={formValues.slot}
          options={slotOptions}
          placeholder=""
          onChange={handleChange}
          error={fieldErrors.slot}
          helperText={
            isLoadingSlots ? 'Checking available slots for this date...' : ''
          }
          disabled={isSubmitting}
          required
        />

        <Input
          label="Glucose value (mg/dl)"
          name="value"
          type="number"
          inputMode="numeric"
          min={40}
          max={600}
          step={1}
          placeholder="e.g. 120"
          value={formValues.value}
          onChange={handleChange}
          error={fieldErrors.value}
          leftIcon={<Droplets className="w-4 h-4" />}
          disabled={isSubmitting}
          required
        />
      </form>
    </Modal>
  );
}

export default ReadingForm;
