import { FormEvent, useRef, useState } from 'react';

import { FormattedMessage, useIntl } from 'react-intl';

import { MAX_NAME_LENGTH } from 'constants/tournament';
import { cleanName, nameError, phoneDigits, phoneError } from 'domain/registration';
import { isNameTaken } from 'domain/tournament';
import { useTournamentQuery } from 'framework/rest/tournament';
import StepHeading from './StepHeading';

interface DetailsStepProps {
  name: string;
  phone: string;
  onChange: (values: { name?: string; phone?: string }) => void;
  onContinue: (values: { name: string; phone: string }) => void;
  onCancel?: () => void;
}

export default function DetailsStep({ name, phone, onChange, onContinue, onCancel }: DetailsStepProps) {
  const { formatMessage } = useIntl();
  const roster = useTournamentQuery().data?.playerNames ?? [];
  // Errors show after the person leaves a field, not while still typing.
  const [touched, setTouched] = useState({ name: false, phone: false });
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  const errors = { name: nameError(name), phone: phoneError(phone) };
  const listed = !errors.name && isNameTaken(roster, cleanName(name));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched({ name: true, phone: true });
    if (errors.name) return nameRef.current?.focus();
    if (errors.phone) return phoneRef.current?.focus();
    onContinue({ name: cleanName(name), phone: phoneDigits(phone) });
  };

  return (
    <form className="signup-form" onSubmit={submit} noValidate>
      <StepHeading>
        <FormattedMessage id="signup.details.title" />
      </StepHeading>

      <div className="field">
        <label htmlFor="signup-name">
          <FormattedMessage id="signup.name" />
        </label>
        <input
          ref={nameRef}
          id="signup-name"
          autoComplete="nickname"
          maxLength={MAX_NAME_LENGTH}
          value={name}
          required
          aria-invalid={(touched.name && errors.name !== null) || undefined}
          aria-describedby="signup-name-help"
          onChange={(event) => onChange({ name: event.target.value })}
          onBlur={() => name && setTouched((current) => ({ ...current, name: true }))}
        />
        <p id="signup-name-help" className={touched.name && errors.name ? 'field-error' : 'field-help'} aria-live="polite">
          <FormattedMessage id={(touched.name && errors.name) || (listed ? 'signup.name.listed' : 'signup.name.help')} />
        </p>
      </div>

      <div className="field">
        <label htmlFor="signup-phone">
          <FormattedMessage id="signup.phone" />
        </label>
        <input
          ref={phoneRef}
          id="signup-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          maxLength={20}
          placeholder={formatMessage({ id: 'signup.phone.placeholder' })}
          value={phone}
          aria-invalid={(touched.phone && errors.phone !== null) || undefined}
          aria-describedby="signup-phone-help"
          onChange={(event) => onChange({ phone: event.target.value })}
          onBlur={() => setTouched((current) => ({ ...current, phone: true }))}
        />
        <p id="signup-phone-help" className={touched.phone && errors.phone ? 'field-error' : 'field-help'} aria-live="polite">
          <FormattedMessage id={(touched.phone && errors.phone) || 'signup.phone.help'} />
        </p>
      </div>

      <div className="signup-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            <FormattedMessage id="action.cancel" />
          </button>
        )}
        <button type="submit" className="btn btn-primary">
          <FormattedMessage id="signup.toPayment" />
        </button>
      </div>
    </form>
  );
}
