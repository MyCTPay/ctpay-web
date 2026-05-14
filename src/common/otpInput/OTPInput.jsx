import { useRef, useEffect } from 'react';

export function OTPInput({ length = 6, value, onChange, error, autoFocus = true }) {
  const refs = useRef([]);
  const chars = value.padEnd(length).split('').slice(0, length);

  useEffect(() => {
    if (autoFocus && refs.current[0]) refs.current[0].focus();
  }, [autoFocus]);

  const setChar = (i, ch) => {
    const next = value.split('');
    while (next.length < length) next.push('');
    next[i] = ch;
    onChange(next.join('').slice(0, length));
  };

  const handleChange = (i, e) => {
    const digit = e.target.value.replace(/\D/g, '').slice(-1);
    if (!digit) { setChar(i, ''); return; }
    setChar(i, digit);
    if (i < length - 1) refs.current[i + 1]?.focus();
  };

  const handleKey = (i, e) => {
    if (e.key === 'Backspace') {
      if (!chars[i] || chars[i] === ' ') {
        if (i > 0) { refs.current[i - 1]?.focus(); setChar(i - 1, ''); e.preventDefault(); }
      } else { setChar(i, ''); }
    } else if (e.key === 'ArrowLeft' && i > 0) {
      refs.current[i - 1]?.focus(); e.preventDefault();
    } else if (e.key === 'ArrowRight' && i < length - 1) {
      refs.current[i + 1]?.focus(); e.preventDefault();
    }
  };

  const handlePaste = (e) => {
    const text = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, length);
    if (!text) return;
    e.preventDefault();
    onChange(text.padEnd(length, '').slice(0, length));
    refs.current[Math.min(text.length, length - 1)]?.focus();
  };

  return (
    <div className="cp-otp">
      {Array.from({ length }).map((_, i) => {
        const ch = chars[i]?.trim() || '';
        return (
          <input
            key={i}
            ref={el => (refs.current[i] = el)}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            className={`cp-otp__cell${ch ? ' cp-otp__cell--filled' : ''}`}
            value={ch}
            onChange={e => handleChange(i, e)}
            onKeyDown={e => handleKey(i, e)}
            onPaste={handlePaste}
            aria-invalid={error ? 'true' : undefined}
            aria-label={`Digit ${i + 1}`}
          />
        );
      })}
    </div>
  );
}
