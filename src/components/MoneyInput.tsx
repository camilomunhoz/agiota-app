import { forwardRef } from 'react';
import { centsToMoneyInput, parseMoneyInputToCents } from '../utils/format';
import './MoneyInput.css';

interface MoneyInputProps {
  cents: number;
  onChangeCents: (cents: number) => void;
  currencySymbol?: string;
  readOnly?: boolean;
  maxCents?: number;
  autoWidth?: boolean;
  onBlur?: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  ariaLabel?: string;
  className?: string;
}

export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput(
  {
    cents,
    onChangeCents,
    currencySymbol = 'R$',
    readOnly = false,
    maxCents,
    autoWidth = false,
    onBlur,
    onKeyDown,
    ariaLabel = 'Valor',
    className = '',
  },
  ref,
) {
  const formattedValue = centsToMoneyInput(cents);

  function handleChange(raw: string) {
    const parsed = parseMoneyInputToCents(raw);
    const next = maxCents !== undefined ? Math.min(parsed, maxCents) : parsed;
    onChangeCents(next);
  }

  return (
    <label className={`money-input-wrap ${autoWidth ? 'is-auto-width' : ''} ${className}`.trim()}>
      <span className="money-input__prefix">{currencySymbol}</span>
      {autoWidth ? (
        <span className="money-input__auto-box">
          <span className="money-input__sizer" aria-hidden="true">
            {formattedValue}
          </span>
          <input
            ref={ref}
            type="text"
            inputMode="numeric"
            className="money-input__field"
            value={formattedValue}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
            readOnly={readOnly}
            aria-label={ariaLabel}
          />
        </span>
      ) : (
        <input
          ref={ref}
          type="text"
          inputMode="numeric"
          className="money-input__field"
          value={formattedValue}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          readOnly={readOnly}
          aria-label={ariaLabel}
        />
      )}
    </label>
  );
});
