import type { HistoryItem, TotalSpentSummary, Transaction } from '../types/domain';
import { formatBRL } from '../utils/format';
import { ProportionBar } from '../components/ProportionBar';
import { TransactionRow } from '../components/TransactionRow';
import avatarEle from '../assets/figma/avatar-ele.svg';
import avatarEla from '../assets/figma/avatar-ela.svg';
import emptyBillMark from '../assets/figma/empty-bill-mark.svg';
import './HistoryScreen.css';

interface HistoryScreenProps {
  items: HistoryItem[];
  totalSpent: TotalSpentSummary;
  onBack: () => void;
  onViewTransaction: (tx: Transaction) => void;
  onEditTransaction: (tx: Transaction) => void;
  onRequestDelete: (item: HistoryItem) => void;
}

export function HistoryScreen({
  items,
  totalSpent,
  onBack,
  onViewTransaction,
  onEditTransaction,
  onRequestDelete,
}: HistoryScreenProps) {
  return (
    <div className="screen-layer history-screen">
      <div className="history-body">
        <section className="history-card">
          <div className="history-card__header">
            <h2 className="history-card__title">Histórico completo</h2>
            <button type="button" className="history-card__back-btn" onClick={onBack}>
              Voltar
            </button>
          </div>

          {items.length === 0 ? (
            <div className="history-card__empty">
              <img src={emptyBillMark} alt="Sem registros" className="history-card__empty-img" />
            </div>
          ) : (
            <div className="history-card__list inner-scroll">
              {items.map((item) => (
                <TransactionRow
                  key={`${item.kind}-${item.data.id}`}
                  item={item}
                  onView={onViewTransaction}
                  onEdit={onEditTransaction}
                  onRequestDelete={onRequestDelete}
                />
              ))}
            </div>
          )}
        </section>

        <footer className="history-totals">
          <div className="history-totals__bar-row">
            <img src={avatarEle} alt="Ele" className="history-totals__avatar" />
            <div className="history-totals__bar">
              <ProportionBar
                eleRatioPct={totalSpent.eleRatioPct}
                height={36}
                borderRadius={12}
              />
            </div>
            <img src={avatarEla} alt="Ela" className="history-totals__avatar" />
          </div>

          <div className="history-totals__amounts">
            <span className="history-totals__amount">{formatBRL(totalSpent.eleTotalBRL)}</span>
            <span className="history-totals__amount history-totals__amount--right">
              {formatBRL(totalSpent.elaTotalBRL)}
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
