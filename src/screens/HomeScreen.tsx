import { motion } from 'framer-motion';
import type { BalanceSummary, HistoryItem, Transaction } from '../types/domain';
import { formatBRL } from '../utils/format';
import { DynamicIllustration } from '../components/DynamicIllustration';
import { ProportionBar } from '../components/ProportionBar';
import { TransactionRow } from '../components/TransactionRow';
import emptyBillMark from '../assets/figma/empty-bill-mark.svg';
import './HomeScreen.css';

interface HomeScreenProps {
  balance: BalanceSummary;
  currentBill: Transaction[];
  onOpenHistory: () => void;
  onViewTransaction: (tx: Transaction) => void;
  onEditTransaction: (tx: Transaction) => void;
  onRequestDelete: (item: HistoryItem) => void;
}

export function HomeScreen({
  balance,
  currentBill,
  onOpenHistory,
  onViewTransaction,
  onEditTransaction,
  onRequestDelete,
}: HomeScreenProps) {
  return (
    <div className="screen-layer home-screen">
      <div className="home-body">
        {/* Dynamic illustration + Proportion bar + Amount with directional triangle */}
        <section className="home-hero">
          <div className="home-illustration-wrap">
            <DynamicIllustration pose={balance.pose} />
          </div>

          <div className="home-bar-wrap">
            <ProportionBar eleRatioPct={balance.eleRatioPct} height={42} borderRadius={14} />
          </div>

          <div className="home-amount-row">
            <motion.span
              className="home-arrow home-arrow--left"
              animate={{
                opacity: balance.creditor === 'ele' ? 1 : 0,
                x: balance.creditor === 'ele' ? 0 : 8,
              }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              aria-hidden="true"
            />
            <span className="home-amount-value">{formatBRL(balance.amountOwedBRL)}</span>
            <motion.span
              className="home-arrow home-arrow--right"
              animate={{
                opacity: balance.creditor === 'ela' ? 1 : 0,
                x: balance.creditor === 'ela' ? 0 : -8,
              }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              aria-hidden="true"
            />
          </div>
        </section>

        {/* Current bill card with internal scroll */}
        <section className="home-bill-card">
          <div className="home-bill-card__header">
            <h2 className="home-bill-card__title">Conta atual</h2>
            <button
              type="button"
              className="home-bill-card__history-btn"
              onClick={onOpenHistory}
            >
              Ver histórico
            </button>
          </div>

          {currentBill.length === 0 ? (
            <div className="home-bill-card__empty">
              <img
                src={emptyBillMark}
                alt="Conta zerada"
                className="home-bill-card__empty-img"
              />
            </div>
          ) : (
            <div className="home-bill-card__list inner-scroll">
              {currentBill.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  item={{ kind: 'transaction', data: tx }}
                  onView={onViewTransaction}
                  onEdit={onEditTransaction}
                  onRequestDelete={onRequestDelete}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
