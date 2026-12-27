import {
  GLUCOSE_MAX_VALUE,
  GLUCOSE_MIN_VALUE,
  TIME_SLOT_OPTIONS,
} from './constants.js';
import { getTodayDateString } from './dateUtils.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const VALID_SLOTS = new Set(TIME_SLOT_OPTIONS.map((option) => option.value));
const BCRYPT_MAX_PASSWORD_BYTES = 72;
const textEncoder = new TextEncoder();

export const getUtf8ByteLength = (value = '') =>
  textEncoder.encode(value).length;

export const validateLoginForm = ({ email, password }) => {
  const errors = {};
  const trimmedEmail = (email || '').trim();

  if (!trimmedEmail) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please provide a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (getUtf8ByteLength(password) > BCRYPT_MAX_PASSWORD_BYTES) {
    errors.password = `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} bytes.`;
  }

  return errors;
};

export const validateRegisterForm = ({
  name,
  email,
  password,
  confirmPassword,
}) => {
  const errors = {};
  const trimmedName = (name || '').trim();
  const trimmedEmail = (email || '').trim();

  if (!trimmedName) {
    errors.name = 'Full name is required.';
  } else if (trimmedName.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  } else if (trimmedName.length > 100) {
    errors.name = 'Name must be at most 100 characters.';
  }

  if (!trimmedEmail) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please provide a valid email address.';
  } else if (trimmedEmail.length > 255) {
    errors.email = 'Email must be at most 255 characters.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (getUtf8ByteLength(password) > BCRYPT_MAX_PASSWORD_BYTES) {
    errors.password = `Password must not exceed ${BCRYPT_MAX_PASSWORD_BYTES} bytes.`;
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
};

export const validateReadingForm = ({ date, slot, value }) => {
  const errors = {};
  const today = getTodayDateString();

  if (!date || !DATE_PATTERN.test(date)) {
    errors.date = 'Please select a valid date.';
  } else if (date > today) {
    errors.date = 'Date cannot be in the future.';
  }

  if (!slot || !VALID_SLOTS.has(slot)) {
    errors.slot = 'Please select a valid time slot.';
  }

  const rawValue = typeof value === 'string' ? value.trim() : value;
  if (rawValue === '' || rawValue === null || rawValue === undefined) {
    errors.value = 'Please enter a glucose value.';
  } else {
    const numeric = Number(rawValue);
    if (
      !Number.isFinite(numeric) ||
      !Number.isInteger(numeric) ||
      numeric < GLUCOSE_MIN_VALUE ||
      numeric > GLUCOSE_MAX_VALUE
    ) {
      errors.value = `Enter a whole number between ${GLUCOSE_MIN_VALUE} and ${GLUCOSE_MAX_VALUE} mg/dl.`;
    }
  }

  return errors;
};
