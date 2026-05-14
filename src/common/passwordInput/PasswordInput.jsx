import { useState } from 'react';
import { AdminIcon } from '@/common/icon';

export function PasswordInput({ error, id, ...rest }) {
  const [show, setShow] = useState(false);

  return (
    <div className="cp-input-wrap">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        className="cp-input"
        aria-invalid={error ? 'true' : undefined}
        {...rest}
      />
      <button
        type="button"
        className="cp-input-wrap__btn"
        onClick={() => setShow(s => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        tabIndex={-1}
      >
        {show ? <AdminIcon.EyeOff /> : <AdminIcon.Eye />}
      </button>
    </div>
  );
}
