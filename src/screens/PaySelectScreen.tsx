import { motion } from 'framer-motion';
import type { ParticipantId } from '../types/domain';
import avatarEle from '../assets/figma/avatar-ele.svg';
import avatarEla from '../assets/figma/avatar-ela.svg';
import './PaySelectScreen.css';

interface PaySelectScreenProps {
  onSelectPayer: (payer: ParticipantId) => void;
  onCancel: () => void;
}

export function PaySelectScreen({ onSelectPayer, onCancel }: PaySelectScreenProps) {
  return (
    <div className="screen-layer pay-select-screen">
      <div className="pay-select-body">
        <p className="pay-select-prompt">Quem está pagando?</p>

        <div className="pay-select-avatars">
          <motion.button
            type="button"
            layoutId="payer-avatar-ele"
            className="pay-select-avatar-card"
            whileTap={{ scale: 0.94 }}
            onClick={() => onSelectPayer('ele')}
            aria-label="Ele"
          >
            <img src={avatarEle} alt="Ele" className="pay-select-avatar-img" />
          </motion.button>

          <motion.button
            type="button"
            layoutId="payer-avatar-ela"
            className="pay-select-avatar-card"
            whileTap={{ scale: 0.94 }}
            onClick={() => onSelectPayer('ela')}
            aria-label="Ela"
          >
            <img src={avatarEla} alt="Ela" className="pay-select-avatar-img" />
          </motion.button>
        </div>
      </div>

      <footer className="pay-select-footer">
        <button type="button" className="cancel-link-btn" onClick={onCancel}>
          Cancelar
        </button>
      </footer>
    </div>
  );
}
