import { forwardRef } from 'react';

export const Textarea = forwardRef(function Textarea({ error, rows = 3, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className="cp-input cp-textarea"
      aria-invalid={error ? 'true' : undefined}
      {...rest}
    />
  );
});
