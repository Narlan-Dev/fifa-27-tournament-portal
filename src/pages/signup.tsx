import { useEffect, useState } from 'react';

import { FormattedMessage, useIntl } from 'react-intl';
import { Link } from 'react-router';

import { acceptsSignups, newRegistrationId } from 'domain/registration';
import { useCreateRegistrationMutation, useSignupSettingsQuery } from 'framework/rest/signup';
import useMyRegistrations, { readDraft, saveDraft, SignupDraft } from 'hooks/useMyRegistrations';
import DetailsStep from 'sections/signup/DetailsStep';
import PaymentStep from 'sections/signup/PaymentStep';
import SignupHeader from 'sections/signup/SignupHeader';
import SignupStepper from 'sections/signup/SignupStepper';
import StatusCard from 'sections/signup/StatusCard';
import StepHeading from 'sections/signup/StepHeading';

const emptyDraft = (): SignupDraft => ({ id: newRegistrationId(), name: '', phone: '', step: 'details' });

export default function SignupPage() {
  const { formatMessage } = useIntl();
  const settings = useSignupSettingsQuery();
  const create = useCreateRegistrationMutation();
  const { ids, add, forget } = useMyRegistrations();
  // Kept here so going back a step does not lose it. A file cannot be saved with the draft.
  const [receipt, setReceipt] = useState<Blob | null>(null);
  // A draft means a form is being filled in; without one the sent registrations are shown.
  const [draft, setDraft] = useState<SignupDraft | null>(() => readDraft() ?? (ids.length ? null : emptyDraft()));

  useEffect(() => {
    const previous = document.title;
    document.title = formatMessage({ id: 'signup.pageTitle' });
    return () => {
      document.title = previous;
    };
  }, [formatMessage]);

  const update = (next: SignupDraft | null) => {
    setDraft(next);
    saveDraft(next);
  };

  const submit = ({ id, name, phone }: SignupDraft, file: Blob) =>
    create.mutate(
      { id, name, phone, receipt: file },
      {
        onSuccess: () => {
          add(id);
          update(null);
          setReceipt(null);
        }
      }
    );

  const forgetRegistration = (id: string) => {
    forget(id);
    if (ids.length === 1) setDraft(emptyDraft());
  };

  const pix = settings.data?.pix;
  const accepting = acceptsSignups(settings.data);

  const renderForm = (current: SignupDraft) => {
    if (settings.isPending) {
      return (
        <p role="status">
          <FormattedMessage id="signup.loading" />
        </p>
      );
    }
    if (settings.isError && !settings.data) {
      return (
        <div className="page-alert" role="alert">
          <FormattedMessage id="signup.error.load" />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void settings.refetch()}>
            <FormattedMessage id="action.retry" />
          </button>
        </div>
      );
    }
    if (!accepting || !pix) {
      return (
        <div className="signup-form">
          <StepHeading>
            <FormattedMessage id="signup.closed.title" />
          </StepHeading>
          <p className="signup-lead">
            <FormattedMessage id="signup.closed.text" />
          </p>
          <div className="signup-actions">
            <Link className="btn btn-primary" to="/">
              <FormattedMessage id="signup.back" />
            </Link>
          </div>
        </div>
      );
    }
    if (current.step === 'payment') {
      return (
        <PaymentStep
          id={current.id}
          name={current.name}
          pix={pix}
          receipt={receipt}
          onReceipt={(file) => {
            setReceipt(file);
            create.reset();
          }}
          isSending={create.isPending}
          error={create.error}
          onBack={() => update({ ...current, step: 'details' })}
          onSend={(file) => submit(current, file)}
        />
      );
    }
    return (
      <DetailsStep
        name={current.name}
        phone={current.phone}
        onChange={(values) => update({ ...current, ...values })}
        onContinue={(values) => update({ ...current, ...values, step: 'payment' })}
        onCancel={ids.length ? () => update(null) : undefined}
      />
    );
  };

  return (
    <div className="page signup-page">
      <SignupHeader />
      <main className="signup-main">
        <h1 className="signup-title">
          <FormattedMessage id="signup.title" />
        </h1>
        <SignupStepper current={draft ? draft.step : 'status'} />
        <div className="signup-card">
          {draft ? (
            renderForm(draft)
          ) : (
            <div className="signup-form">
              <StepHeading>
                <FormattedMessage id="signup.status.heading" values={{ count: ids.length }} />
              </StepHeading>
              {ids.map((id) => (
                <StatusCard key={id} id={id} onForget={() => forgetRegistration(id)} />
              ))}
              <p className="field-help">
                <FormattedMessage id="signup.status.remembered" />
              </p>
              <div className="signup-actions">
                {accepting && (
                  <button type="button" className="btn btn-ghost" onClick={() => update(emptyDraft())}>
                    <FormattedMessage id="signup.another" />
                  </button>
                )}
                <Link className="btn btn-primary" to="/">
                  <FormattedMessage id="signup.back" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
