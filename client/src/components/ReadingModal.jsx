import { useEffect, useState } from 'react';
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
import { createReading, updateReading } from '../services/readingService.js';

function ReadingModal({
  isOpen,
  onClose,
  onSaved,
  initialReading = null,
  defaultDate = '',
  defaultSlot = 'MORNING_FASTING',
}) {
  const isEditing = Boolean(initialReading?.id);
  const today = getTodayDateString();

  const [formValues, setFormValues] = useState({
    date: defaultDate || today,
    slot: defaultSlot || 'MORNING_FASTING',
    value: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (initialReading) {
      setFormValues({
        date: initialReading.date,
        slot: initialReading.slot,
        value: String(initialReading.value),
      });
    } else {
      setFormValues({
        date: defaultDate || getTodayDateString(),
        slot: defaultSlot || 'MORNING_FASTING',
        value: '',
      });
    }
    setFieldErrors({});
    setServerError('');
  }, [isOpen, initialReading, defaultDate, defaultSlot]);

  const handleChange = (event) => {
    const { name, value } = event.target;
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
    setServerError('');

    const validationErrors = validateReadingForm(formValues);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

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

      toast.success(isEditing ? 'Reading updated.' : 'Reading added.');
      onSaved?.(response?.data?.reading);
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
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? undefined : onClose}
      closeOnBackdrop={!isSubmitting}
      title={isEditing ? 'Edit glucose reading' : 'Add glucose reading'}
      subtitle="Enter a whole number between 40 and 600 mg/dl."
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
            form="reading-modal-form"
            isLoading={isSubmitting}
          >
            {isEditing ? 'Save changes' : 'Add reading'}
          </Button>
        </>
      }
    >
      <form
        id="reading-modal-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <ErrorMessage title="" message={serverError} />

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
          options={TIME_SLOT_OPTIONS}
          placeholder=""
          onChange={handleChange}
          error={fieldErrors.slot}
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

export default ReadingModal;
