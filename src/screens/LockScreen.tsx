import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { HandGesture } from '../components/HandGesture';
import { authenticateDevice } from '../storage/deviceAuth';
import './LockScreen.css';

interface LockScreenProps {
  onAuthenticated: () => void;
}

const PIN_LENGTH = 8;

export function LockScreen({ onAuthenticated }: LockScreenProps) {
  const [pin, setPin] = useState('');
  const [showDigits, setShowDigits] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const submitPin = useCallback(
    async (value: string) => {
      if (submittingRef.current || value.length !== PIN_LENGTH) return;
      submittingRef.current = true;
      setSubmitting(true);
      setError(null);

      try {
        await authenticateDevice(value);
        onAuthenticated();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Senha incorreta.';
        setError(message);
        setPin('');
        setShakeCount((c) => c + 1);
        window.setTimeout(() => {
          inputRef.current?.focus();
        }, 20);
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [onAuthenticated],
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH);
    setPin(digits);
    if (error) setError(null);
    if (digits.length === PIN_LENGTH) {
      void submitPin(digits);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < PIN_LENGTH) {
      setError('Digite os 8 dígitos da senha.');
      setShakeCount((c) => c + 1);
      inputRef.current?.focus();
      return;
    }
    void submitPin(pin);
  };

  return (
    <div className="app-stage lock-screen">
      <div className="lock-screen__bg-arc" aria-hidden="true" />

      <div className="lock-screen__brand">
        <HandGesture variant="logo" tone="dark" size={50} />
        <span className="lock-screen__wordmark">agiotas</span>
      </div>

      <motion.form
        className="lock-screen__card"
        onSubmit={handleSubmit}
        key={shakeCount}
        initial={shakeCount > 0 ? { x: -8 } : { opacity: 0, y: 14 }}
        animate={
          shakeCount > 0
            ? { x: [0, -8, 8, -5, 5, 0] }
            : { opacity: 1, y: 0 }
        }
        transition={{ duration: shakeCount > 0 ? 0.34 : 0.32 }}
      >
        <h1 className="lock-screen__title">Acesso restrito</h1>
        <p className="lock-screen__subtitle">
          Digite a senha de 8 dígitos para liberar este dispositivo.
        </p>

        <div
          className="lock-screen__pin-wrap"
          onClick={() => inputRef.current?.focus()}
        >
          <input
            ref={inputRef}
            type={showDigits ? 'text' : 'password'}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={PIN_LENGTH}
            autoComplete="one-time-code"
            aria-label="Senha de 8 dígitos"
            className="lock-screen__hidden-input"
            value={pin}
            onChange={handleChange}
            disabled={submitting}
          />

          <div className="lock-screen__slots" aria-hidden="true">
            {Array.from({ length: PIN_LENGTH }).map((_, index) => {
              const char = pin[index];
              const isFilled = Boolean(char);
              const isActive =
                !submitting &&
                (index === pin.length ||
                  (pin.length === PIN_LENGTH && index === PIN_LENGTH - 1));

              return (
                <div
                  key={index}
                  className={`lock-screen__slot ${isFilled ? 'is-filled' : ''} ${isActive ? 'is-active' : ''} ${error ? 'is-error' : ''}`}
                >
                  {isFilled ? (
                    showDigits ? (
                      <span className="lock-screen__digit">{char}</span>
                    ) : (
                      <span className="lock-screen__dot" />
                    )
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="lock-screen__toggle"
          onClick={() => {
            setShowDigits((prev) => !prev);
            inputRef.current?.focus();
          }}
        >
          {showDigits ? 'Ocultar dígitos' : 'Mostrar dígitos'}
        </button>

        {error && (
          <p className="lock-screen__error" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="lock-screen__submit"
          disabled={submitting || pin.length !== PIN_LENGTH}
        >
          {submitting ? 'Verificando...' : 'Entrar'}
        </button>
      </motion.form>
    </div>
  );
}
