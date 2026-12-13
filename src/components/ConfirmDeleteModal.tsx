import { AnimatePresence, motion } from 'framer-motion';
import type { HistoryItem } from '../types/domain';
import { formatBRL, formatDateBR } from '../utils/format';
import './ConfirmDeleteModal.css';

interface ConfirmDeleteModalProps {
  item: HistoryItem | null;
  onCancel: () => void;
  onConfirm: (item: HistoryItem) => void;
}

export function ConfirmDeleteModal({
  item,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const title = item
    ? item.kind === 'transaction'
      ? item.data.description || 'Transação'
      : item.data.from === 'ele'
        ? 'Ele acertou com ela'
        : 'Ela acertou com ele'
    : '';

  const amount = item
    ? formatBRL(item.kind === 'transaction' ? item.data.finalImpactBRL : item.data.amountBRL)
    : '';

  const dateText = item ? formatDateBR(item.data.date) : '';

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onCancel}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <motion.div
            className="modal-card"
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-modal-title" className="modal-card__title">
              Excluir registro?
            </h2>
            <p className="modal-card__desc">
              Tem certeza que deseja excluir <strong>{title}</strong> ({amount} em {dateText})? O saldo sera recalculado automaticamente.
            </p>
            <div className="modal-card__actions">
              <button
                type="button"
                className="modal-card__btn modal-card__btn--cancel"
                onClick={onCancel}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="modal-card__btn modal-card__btn--danger"
                onClick={() => onConfirm(item)}
              >
                Excluir
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
