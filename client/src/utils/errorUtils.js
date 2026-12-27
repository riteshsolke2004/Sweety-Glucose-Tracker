/**
 * Extracts a user-friendly server message and field-level error map
 * from an Axios error returned by the Sweety API.
 */
export const extractApiErrors = (
  error,
  fallbackMessage = 'Something went wrong. Please try again.'
) => {
  const data = error?.response?.data;
  const fieldErrors = {};

  if (Array.isArray(data?.errors)) {
    for (const issue of data.errors) {
      if (issue?.field && issue?.message && !fieldErrors[issue.field]) {
        fieldErrors[issue.field] = issue.message;
      }
    }
  }

  let message = data?.message || '';
  if (!message && !error?.response) {
    message = 'Unable to connect to the server. Please check that the API is running.';
  }
  if (!message) {
    message = fallbackMessage;
  }

  return {
    message,
    fieldErrors,
  };
};
