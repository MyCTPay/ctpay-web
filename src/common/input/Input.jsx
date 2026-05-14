import { forwardRef } from 'react';

export const Input = forwardRef(function Input({ error, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className="cp-input"
      aria-invalid={error ? 'true' : undefined}
      {...rest}
    />
  );
});
