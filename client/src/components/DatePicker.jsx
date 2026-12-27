import { forwardRef } from 'react';
import { Calendar } from 'lucide-react';
import Input from './Input.jsx';

const DatePicker = forwardRef(function DatePicker(
  {
    label = 'Date',
    error = '',
    helperText = '',
    className = '',
    ...props
  },
  ref
) {
  return (
    <Input
      ref={ref}
      type="date"
      label={label}
      error={error}
      helperText={helperText}
      leftIcon={<Calendar className="w-4 h-4" />}
      className={className}
      {...props}
    />
  );
});

export default DatePicker;
