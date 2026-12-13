import { Field } from '@/common/field';
import { Input } from '@/common/input';
import { PasswordInput } from '@/common/passwordInput';
import { useToast } from '@/common/toast';
import { copyText, generatePassword, PASSWORD_MAX, PASSWORD_MIN } from './integrationUtils';

/** Username and password of a partner portal login. "Generate" fills a strong password and copies it. */
export function LoginFields({ idPrefix, values, onChange, errors, passwordOnly = false, passwordLabel = 'Password' }) {
  const { showToast } = useToast();
  const set = (k, v) => onChange({ ...values, [k]: v });

  const generate = async () => {
    const pw = generatePassword();
    set('password', pw);
    const ok = await copyText(pw);
    showToast({
      message: ok ? 'Strong password generated and copied.' : 'Strong password generated. Show it with the eye icon.',
      variant: 'success',
    });
  };

  return (
    <div className={passwordOnly ? '' : 'cp-grid-2'}>
      {!passwordOnly && (
        <Field label="Username" htmlFor={`${idPrefix}-username`} error={errors.username}
               hint="What they sign in with. Not case-sensitive.">
          <Input id={`${idPrefix}-username`} value={values.username} autoComplete="off" spellCheck={false}
                 onChange={e => set('username', e.target.value)} placeholder="e.g. acme.ops" error={errors.username} />
        </Field>
      )}
      <Field
        label={passwordLabel}
        htmlFor={`${idPrefix}-password`}
        error={errors.password}
        hint={`${PASSWORD_MIN}–${PASSWORD_MAX} characters. Stored hashed; CTPay can’t show it again.`}
        action={<button type="button" className="cp-int-link-btn" onClick={generate}>Generate</button>}
      >
        <PasswordInput id={`${idPrefix}-password`} value={values.password} autoComplete="new-password"
                       onChange={e => set('password', e.target.value)} error={errors.password} />
      </Field>
    </div>
  );
}
