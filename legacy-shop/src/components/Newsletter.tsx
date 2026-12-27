import { useRef, useState, type FormEvent } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function Newsletter() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim();
    if (!value) {
      setError('Enter your email address first.');
      inputRef.current?.focus();
      return;
    }
    if (!EMAIL_PATTERN.test(value)) {
      setError('That email doesn’t look right. Try something like name@example.com.');
      inputRef.current?.focus();
      return;
    }
    setError('');
    setDone(true);
  };

  return (
    <section className="section news-section" aria-labelledby="news-title">
      <div className="shell news-grid">
        <div className="news-copy">
          <h2 id="news-title" className="section-title">
            Drop 02 is on the cutting table.
          </h2>
          <p>
            Leave an email and we’ll send one note when it lands. No weekly digest, no noise — just
            the next set of soft objects.
          </p>
        </div>

        <div className="news-panel">
          {done ? (
            <div className="news-done" role="status">
              <CircleCheck size={30} aria-hidden="true" />
              <div className="news-done-text">
                <strong>You’re on the list for Drop 02.</strong>
                <p>Demo form — nothing was sent or stored.</p>
              </div>
              <button
                type="button"
                className="btn btn-paper btn-sm"
                onClick={() => {
                  setDone(false);
                  setEmail('');
                  window.requestAnimationFrame(() => inputRef.current?.focus());
                }}
              >
                Use another email
              </button>
            </div>
          ) : (
            <form className="news-form" noValidate onSubmit={submit}>
              <label htmlFor="news-email">Email address</label>
              <div className="news-row">
                <input
                  id="news-email"
                  ref={inputRef}
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) setError('');
                  }}
                  placeholder="you@example.com"
                  autoComplete="email"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'news-error' : 'news-hint'}
                />
                <button type="submit" className="btn btn-paper btn-lg">
                  Notify me
                </button>
              </div>
              {error ? (
                <p className="news-error" id="news-error" role="alert">
                  <CircleAlert size={16} aria-hidden="true" />
                  {error}
                </p>
              ) : (
                <p className="news-hint" id="news-hint">
                  Demo form — nothing is sent, stored or shared.
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
