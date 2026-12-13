import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { CategoryId, CurrencyCode, ParticipantId, Transaction } from '../types/domain';
import { CATEGORIES, CATEGORY_MAP, CURRENCIES, CURRENCY_MAP } from '../config/categories';
import { calculateTransactionImpactBRL, fromCents, toCents } from '../domain/finance';
import { fetchExchangeRateToBRL } from '../services/exchangeRate';
import {
  centsToMoneyInput,
  formatBRL,
  formatDateBR,
  getTodayISO,
  maskDateInput,
  parseDateBRToISO,
  parseMoneyInputToCents,
} from '../utils/format';
import { HandGesture } from '../components/HandGesture';
import avatarEle from '../assets/figma/avatar-ele.svg';
import avatarEla from '../assets/figma/avatar-ela.svg';
import iconChevron from '../assets/figma/icon-chevron.svg';
import './TransactionFormScreen.css';

export type TransactionFormMode = 'create' | 'edit' | 'view';

interface TransactionFormScreenProps {
  mode: TransactionFormMode;
  initialPayer: ParticipantId;
  transaction?: Transaction;
  onPayerChange?: (payer: ParticipantId) => void;
  onSubmit?: (tx: Transaction) => void;
  onCancel: () => void;
  onSwitchToEdit?: (tx: Transaction) => void;
}

export function TransactionFormScreen({
  mode,
  initialPayer,
  transaction,
  onPayerChange,
  onSubmit,
  onCancel,
  onSwitchToEdit,
}: TransactionFormScreenProps) {
  const isReadOnly = mode === 'view';

  const [payer, setPayer] = useState<ParticipantId>(transaction?.payer ?? initialPayer);
  const [amountCents, setAmountCents] = useState<number>(
    transaction ? toCents(transaction.rawAmount) : 0,
  );
  const [isNotDivided, setIsNotDivided] = useState<boolean>(
    transaction ? transaction.isNotDivided : true,
  );
  const [description, setDescription] = useState<string>(transaction?.description ?? '');
  const [dateInput, setDateInput] = useState<string>(
    formatDateBR(transaction?.date ?? getTodayISO()),
  );
  const [category, setCategory] = useState<CategoryId>(transaction?.category ?? 'food');

  const hasAdvancedValues = Boolean(
    transaction && (transaction.discount > 0 || transaction.currency !== 'BRL'),
  );
  const [showAdvanced, setShowAdvanced] = useState<boolean>(
    mode === 'view' ? hasAdvancedValues : hasAdvancedValues,
  );
  const [discountCents, setDiscountCents] = useState<number>(
    transaction ? toCents(transaction.discount) : 0,
  );
  const [currency, setCurrency] = useState<CurrencyCode>(transaction?.currency ?? 'BRL');
  const [exchangeRateStr, setExchangeRateStr] = useState<string>(
    transaction && transaction.currency !== 'BRL'
      ? String(transaction.exchangeRate).replace('.', ',')
      : '1',
  );
  const [loadingRate, setLoadingRate] = useState<boolean>(false);
  const [rateSource, setRateSource] = useState<'api' | 'fallback' | 'snapshot'>(
    transaction && transaction.currency !== 'BRL' ? 'snapshot' : 'api',
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch live exchange rate when switching currency in create/edit mode
  useEffect(() => {
    if (isReadOnly) return;
    if (currency === 'BRL') {
      setExchangeRateStr('1');
      setLoadingRate(false);
      return;
    }

    // In edit mode, keep the existing snapshot rate if currency matches the original transaction
    if (mode === 'edit' && transaction && currency === transaction.currency) {
      return;
    }

    let cancelled = false;
    setLoadingRate(true);
    fetchExchangeRateToBRL(currency).then((result) => {
      if (cancelled) return;
      setExchangeRateStr(result.rate.toFixed(4).replace('.', ','));
      setRateSource(result.source);
      setLoadingRate(false);
    });

    return () => {
      cancelled = true;
    };
  }, [currency, isReadOnly, mode, transaction]);

  const parsedExchangeRate = useMemo(() => {
    if (currency === 'BRL') return 1;
    const n = Number(exchangeRateStr.replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : 1;
  }, [currency, exchangeRateStr]);

  const previewImpactBRL = useMemo(() => {
    return calculateTransactionImpactBRL({
      rawAmount: fromCents(amountCents),
      isNotDivided,
      discount: fromCents(discountCents),
      currency,
      exchangeRate: parsedExchangeRate,
    });
  }, [amountCents, isNotDivided, discountCents, currency, parsedExchangeRate]);

  const payerColor = payer === 'ele' ? 'var(--color-ele)' : 'var(--color-ela)';
  const payerAvatar = payer === 'ele' ? avatarEle : avatarEla;
  const currencySymbol = CURRENCY_MAP[currency].symbol;
  const selectedCategoryMeta = CATEGORY_MAP[category];

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (isReadOnly || !onSubmit) return;

    if (amountCents <= 0) {
      setErrorMsg('Informe um valor maior que zero.');
      return;
    }

    const isoDate = parseDateBRToISO(dateInput);
    if (!isoDate) {
      setErrorMsg('Data inválida. Use o formato DD/MM/AAAA.');
      return;
    }

    if (currency !== 'BRL' && parsedExchangeRate <= 0) {
      setErrorMsg('Informe uma cotação válida.');
      return;
    }

    setErrorMsg(null);

    const nextTx: Transaction = {
      id: transaction?.id ?? crypto.randomUUID(),
      payer,
      rawAmount: fromCents(amountCents),
      isNotDivided,
      discount: fromCents(discountCents),
      currency,
      exchangeRate: currency === 'BRL' ? 1 : parsedExchangeRate,
      finalImpactBRL: previewImpactBRL,
      description: description.trim() || selectedCategoryMeta.label,
      category,
      date: isoDate,
      createdAt: transaction?.createdAt ?? Date.now(),
    };

    onSubmit(nextTx);
  }

  return (
    <div className="screen-layer-scroll tx-form-screen">
      <form className="tx-form-content" onSubmit={handleSave} noValidate>
        {/* Top Row: Avatar + Amount + Checkbox */}
        <div className="tx-form-hero">
          <motion.button
            type="button"
            layoutId={`payer-avatar-${payer}`}
            className="tx-form-avatar-box"
            whileTap={!isReadOnly ? { scale: 0.95 } : undefined}
            onClick={() => {
              if (!isReadOnly) {
                const nextPayer = payer === 'ele' ? 'ela' : 'ele';
                setPayer(nextPayer);
                onPayerChange?.(nextPayer);
              }
            }}
            disabled={isReadOnly}
            title={isReadOnly ? undefined : 'Toque para trocar entre Ele e Ela'}
            aria-label={`Pagador: ${payer === 'ele' ? 'Ele' : 'Ela'}`}
          >
            <img src={payerAvatar} alt={payer === 'ele' ? 'Ele' : 'Ela'} />
          </motion.button>

          <div className="tx-form-amount-col">
            <label className="tx-form-amount-input-wrap">
              <span className="tx-form-currency-prefix">{currencySymbol}</span>
              <input
                type="text"
                inputMode="numeric"
                className="tx-form-amount-input"
                value={centsToMoneyInput(amountCents)}
                onChange={(e) => {
                  setAmountCents(parseMoneyInputToCents(e.target.value));
                  if (errorMsg) setErrorMsg(null);
                }}
                readOnly={isReadOnly}
                aria-label="Valor total"
              />
            </label>

            <button
              type="button"
              className={`tx-form-checkbox-row ${isReadOnly ? 'is-readonly' : ''}`}
              onClick={() => {
                if (!isReadOnly) setIsNotDivided((prev) => !prev);
              }}
              role="checkbox"
              aria-checked={isNotDivided}
              disabled={isReadOnly}
            >
              <span className={`tx-form-checkbox-box ${isNotDivided ? 'is-checked' : ''}`}>
                {isNotDivided && (
                  <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
                    <path
                      d="M5 12.5L10 17.5L19 7.5"
                      stroke="#848E8F"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </span>
              <span className="tx-form-checkbox-label">Esse valor não está dividido.</span>
            </button>
          </div>
        </div>

        {/* Impact preview pill */}
        {amountCents > 0 && (
          <div className="tx-form-impact-pill">
            <span>
              Impacto na conta: <strong>{formatBRL(previewImpactBRL)}</strong>
            </span>
            {currency !== 'BRL' && (
              <span className="tx-form-impact-rate">
                1 {currency} = R$ {parsedExchangeRate.toFixed(4).replace('.', ',')}
              </span>
            )}
          </div>
        )}

        {/* Description + Date */}
        <div className="tx-form-row-inputs">
          <div className="tx-form-field tx-form-field--desc">
            <label htmlFor="tx-desc" className="tx-form-label">
              Descrição
            </label>
            <input
              id="tx-desc"
              type="text"
              className="tx-form-input"
              placeholder="Ex.: Sanduíche"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              readOnly={isReadOnly}
              maxLength={60}
            />
          </div>

          <div className="tx-form-field tx-form-field--date">
            <label htmlFor="tx-date" className="tx-form-label">
              Data
            </label>
            <input
              id="tx-date"
              type="text"
              inputMode="numeric"
              className="tx-form-input tx-form-input--date"
              placeholder="DD/MM/AAAA"
              value={dateInput}
              onChange={(e) => {
                setDateInput(maskDateInput(e.target.value));
                if (errorMsg) setErrorMsg(null);
              }}
              readOnly={isReadOnly}
              maxLength={10}
            />
          </div>
        </div>

        {/* Category Picker */}
        <div className="tx-form-category-section">
          <div className="tx-form-category-preview">
            <AnimatePresence mode="wait">
              <motion.div
                key={category}
                className="tx-form-category-preview-inner"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.16 }}
              >
                <img
                  src={selectedCategoryMeta.icon}
                  alt={selectedCategoryMeta.label}
                  className="tx-form-category-big-icon"
                />
                <span className="tx-form-category-big-label">
                  {selectedCategoryMeta.label}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="tx-form-category-grid" role="radiogroup" aria-label="Categoria">
            {CATEGORIES.map((cat) => {
              const isSelected = cat.id === category;
              return (
                <motion.button
                  key={cat.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={cat.label}
                  whileTap={!isReadOnly ? { scale: 0.9 } : undefined}
                  className={`tx-form-category-tile ${isSelected ? 'is-selected' : ''} ${
                    isReadOnly ? 'is-readonly' : ''
                  }`}
                  onClick={() => {
                    if (!isReadOnly) setCategory(cat.id);
                  }}
                  disabled={isReadOnly}
                >
                  <img src={cat.icon} alt="" className="tx-form-category-tile-icon" />
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Advanced Options Toggle */}
        <div className="tx-form-advanced-wrap">
          <button
            type="button"
            className="tx-form-advanced-toggle"
            onClick={() => setShowAdvanced((prev) => !prev)}
            aria-expanded={showAdvanced}
          >
            <span>Opções avançadas</span>
            <motion.img
              src={iconChevron}
              alt=""
              className="tx-form-advanced-chevron"
              animate={{ rotate: showAdvanced ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            />
          </button>

          <AnimatePresence initial={false}>
            {showAdvanced && (
              <motion.div
                key="advanced-panel"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                style={{ overflow: 'hidden', width: '100%' }}
              >
                <div className="tx-form-advanced-fields">
                  <div className="tx-form-field tx-form-field--discount">
                    <label htmlFor="tx-discount" className="tx-form-label">
                      Desconto
                    </label>
                    <div className="tx-form-discount-box">
                      <span className="tx-form-discount-prefix">{currencySymbol}</span>
                      <input
                        id="tx-discount"
                        type="text"
                        inputMode="numeric"
                        className="tx-form-discount-input"
                        value={centsToMoneyInput(discountCents)}
                        onChange={(e) =>
                          setDiscountCents(parseMoneyInputToCents(e.target.value))
                        }
                        readOnly={isReadOnly}
                      />
                    </div>
                  </div>

                  <div className="tx-form-field tx-form-field--currency">
                    <label htmlFor="tx-currency" className="tx-form-label">
                      Moeda
                    </label>
                    <select
                      id="tx-currency"
                      className="tx-form-currency-select"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                      disabled={isReadOnly}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.symbol}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Exchange rate info / manual edit for USD & ARS */}
                {currency !== 'BRL' && (
                  <div className="tx-form-rate-row">
                    <label htmlFor="tx-rate" className="tx-form-rate-label">
                      Cotação utilizada (1 {currency} em R$)
                      {loadingRate ? ' — buscando...' : ''}
                      {!loadingRate && rateSource === 'fallback' ? ' — estimada (offline)' : ''}
                    </label>
                    {mode === 'edit' ? (
                      <input
                        id="tx-rate"
                        type="text"
                        inputMode="decimal"
                        className="tx-form-input tx-form-rate-input"
                        value={exchangeRateStr}
                        onChange={(e) =>
                          setExchangeRateStr(e.target.value.replace(/[^0-9.,]/g, ''))
                        }
                      />
                    ) : (
                      <div className="tx-form-rate-readonly">
                        R$ {parsedExchangeRate.toFixed(4).replace('.', ',')}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {errorMsg && (
          <p className="tx-form-error" role="alert">
            {errorMsg}
          </p>
        )}

        {/* Footer Actions (normal layout flow, not fixed) */}
        <div className="tx-form-footer">
          <button type="button" className="cancel-link-btn" onClick={onCancel}>
            {isReadOnly ? 'Voltar' : 'Cancelar'}
          </button>

          {isReadOnly && transaction && onSwitchToEdit ? (
            <motion.button
              type="button"
              className="tx-form-submit-btn"
              whileTap={{ scale: 0.96 }}
              onClick={() => onSwitchToEdit(transaction)}
            >
              <div className="tx-form-submit-btn__gesture">
                <HandGesture variant="pay" tone="dark" coinColor={payerColor} size={58} />
              </div>
              <span className="tx-form-submit-btn__label">editar</span>
            </motion.button>
          ) : (
            <motion.button
              type="submit"
              className="tx-form-submit-btn"
              whileTap={{ scale: 0.96 }}
              disabled={loadingRate}
            >
              <div className="tx-form-submit-btn__gesture">
                <HandGesture variant="pay" tone="dark" coinColor={payerColor} size={58} />
              </div>
              <span className="tx-form-submit-btn__label">
                {mode === 'edit' ? 'editar' : 'pagar'}
              </span>
            </motion.button>
          )}
        </div>
      </form>
    </div>
  );
}
