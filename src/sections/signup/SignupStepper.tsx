import { FormattedMessage, useIntl } from 'react-intl';

import { Icon } from 'assets/icons';

export const SIGNUP_STEPS = ['details', 'payment', 'status'] as const;
export type SignupStep = (typeof SIGNUP_STEPS)[number];

/** Shows where the person is and how much is left. */
export default function SignupStepper({ current }: { current: SignupStep }) {
  const { formatMessage } = useIntl();
  const position = SIGNUP_STEPS.indexOf(current);

  return (
    <ol className="stepper" aria-label={formatMessage({ id: 'signup.steps' })}>
      {SIGNUP_STEPS.map((step, index) => (
        <li key={step} className={index < position ? 'is-done' : ''} aria-current={index === position ? 'step' : undefined}>
          <span className="stepper-mark" aria-hidden="true">
            {index < position ? <Icon name="check" /> : index + 1}
          </span>
          <span className="stepper-label">
            <FormattedMessage id={`signup.step.${step}`} />
          </span>
        </li>
      ))}
    </ol>
  );
}
