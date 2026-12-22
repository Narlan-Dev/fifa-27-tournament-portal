import { useState } from 'react';

import { useIntl } from 'react-intl';

import { MAX_SCORE_LENGTH } from 'constants/tournament';
import { parseScore, sanitizeScoreInput } from 'domain/score';

interface ScoreInputProps {
  value: string;
  label: string;
  readOnly: boolean;
  onChange: (value: string) => void;
}

export default function ScoreInput({ value, label, readOnly, onChange }: ScoreInputProps) {
  const { formatMessage } = useIntl();
  const [focused, setFocused] = useState(false);
  // Highlights a score that changed while the person was not the one typing it (live updates).
  const [previous, setPrevious] = useState(value);
  const [changed, setChanged] = useState(false);
  if (value !== previous) {
    setPrevious(value);
    setChanged(!focused && value !== '');
  }
  const invalid = !focused && value.trim() !== '' && !parseScore(value);

  return (
    <>
      <input
        type="text"
        autoComplete="off"
        placeholder="0–0"
        maxLength={MAX_SCORE_LENGTH}
        value={value}
        readOnly={readOnly}
        tabIndex={readOnly ? -1 : 0}
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={changed ? 'is-changed' : undefined}
        onAnimationEnd={() => setChanged(false)}
        onChange={(event) => onChange(sanitizeScoreInput(event.target.value))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      {invalid && (
        <span className="score-error" role="alert">
          {formatMessage({ id: 'score.invalid' })}
        </span>
      )}
    </>
  );
}
