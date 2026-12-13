import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { HistoryItem, Transaction } from '../types/domain';
import { CATEGORY_MAP } from '../config/categories';
import { formatBRL, formatDateBR } from '../utils/format';

import labelEle from '../assets/figma/label-ele.svg';
import labelEla from '../assets/figma/label-ela.svg';
import labelElePraEla from '../assets/figma/label-ele-pra-ela.svg';
import labelElaPraEle from '../assets/figma/label-ela-pra-ele.svg';
import iconAgiota from '../assets/figma/icon-agiota.svg';
import iconDots from '../assets/figma/icon-dots.svg';

import './TransactionRow.css';

interface TransactionRowProps {
  item: HistoryItem;
  onView?: (tx: Transaction) => void;
  onEdit?: (tx: Transaction) => void;
  onRequestDelete: (item: HistoryItem) => void;
}

export function TransactionRow({
  item,
  onView,
  onEdit,
  onRequestDelete,
}: TransactionRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [menuOpen]);

  const isTx = item.kind === 'transaction';
  const labelSrc = isTx
    ? item.data.payer === 'ele'
      ? labelEle
      : labelEla
    : item.data.from === 'ele'
      ? labelElePraEla
      : labelElaPraEle;

  const iconSrc = isTx ? CATEGORY_MAP[item.data.category]?.icon : iconAgiota;
  const amountBRL = isTx ? item.data.finalImpactBRL : item.data.amountBRL;
  const title = isTx
    ? item.data.description || CATEGORY_MAP[item.data.category]?.label || 'Gasto'
    : item.data.from === 'ele'
      ? 'Ele acertou com ela'
      : 'Ela acertou com ele';
  const dateText = formatDateBR(item.data.date);

  return (
    <div className="tx-row">
      <button
        type="button"
        className="tx-row__main"
        onClick={() => {
          if (isTx && onView) onView(item.data);
        }}
        disabled={!isTx}
      >
        <div className="tx-row__left">
          <img src={labelSrc} alt="" className="tx-row__dot" />
          <img src={iconSrc} alt="" className="tx-row__icon" />
          <span className="tx-row__amount">{formatBRL(amountBRL)}</span>
        </div>

        <div className="tx-row__meta">
          <span className="tx-row__title">{title}</span>
          <span className="tx-row__date">{dateText}</span>
        </div>
      </button>

      <div className="tx-row__menu-wrap" ref={menuRef}>
        <button
          type="button"
          className="tx-row__dots-btn"
          aria-label="Opções do registro"
          aria-expanded={menuOpen}
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((prev) => !prev);
          }}
        >
          <img src={iconDots} alt="" className="tx-row__dots-icon" />
        </button>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              className="tx-row__popover"
              initial={{ opacity: 0, scale: 0.85, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.88, y: -4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              style={{ transformOrigin: 'top right' }}
              role="menu"
            >
              {isTx && onEdit && (
                <button
                  type="button"
                  role="menuitem"
                  className="tx-row__popover-item"
                  onClick={() => {
                    setMenuOpen(false);
                    onEdit(item.data);
                  }}
                >
                  Editar
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                className="tx-row__popover-item tx-row__popover-item--danger"
                onClick={() => {
                  setMenuOpen(false);
                  onRequestDelete(item);
                }}
              >
                Excluir
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
