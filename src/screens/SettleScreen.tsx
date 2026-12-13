import { useState } from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import type { BalanceSummary } from '../types/domain';
import { formatBRL } from '../utils/format';
import agiotaEle from '../assets/figma/agiota-ele.svg';
import agiotaEla from '../assets/figma/agiota-ela.svg';
import './SettleScreen.css';

interface SettleScreenProps {
  balance: BalanceSummary;
  pixCode: string;
  initialCopied: boolean;
  onCopyPix: () => Promise<boolean>;
  onConfirmSettle: () => void;
  onCancel: () => void;
}

/**
 * Exact hand-coin coordinates in the Agiota SVG viewBoxes:
 * - agiota-ela.svg (141.736 x 172.889): cx=86.1855 (60.81%), cy=99.3533 (57.47%), d=57 (40.22% w / 32.97% h)
 * - agiota-ele.svg (144.795 x 178.623): cx=60.373  (41.70%), cy=105.092 (58.84%), d=57 (39.37% w / 31.91% h)
 */
const AGIOTA_CONFIG = {
  ela: {
    src: agiotaEla,
    alt: 'Ela agiota',
    aspectRatio: '141.736 / 172.889',
    coinLeft: '60.81%',
    coinTop: '57.47%',
    coinWidth: '40.22%',
    coinColor: 'var(--color-ele)', // Ele paying Ela -> orange coin placed in Ela's hand
  },
  ele: {
    src: agiotaEle,
    alt: 'Ele agiota',
    aspectRatio: '144.795 / 178.623',
    coinLeft: '41.70%',
    coinTop: '58.84%',
    coinWidth: '39.37%',
    coinColor: 'var(--color-ela)', // Ela paying Ele -> teal coin placed in Ele's hand
  },
} as const;

export function SettleScreen({
  balance,
  pixCode,
  initialCopied,
  onCopyPix,
  onConfirmSettle,
  onCancel,
}: SettleScreenProps) {
  const [copied, setCopied] = useState(initialCopied);
  const [copyPulse, setCopyPulse] = useState(0);
  const [settling, setSettling] = useState(false);

  const creditor = balance.creditor ?? 'ela';
  const cfg = AGIOTA_CONFIG[creditor];

  async function handleRecopy() {
    if (settling) return;
    const ok = await onCopyPix();
    if (ok) {
      setCopied(true);
      setCopyPulse((n) => n + 1);
    }
  }

  function handleAgiotaClick() {
    if (settling) return;
    setSettling(true);
    window.setTimeout(() => {
      onConfirmSettle();
    }, 1450);
  }

  return (
    <div className="screen-layer settle-screen">
      {/* Main content (fades out cleanly during theatrical confirmation) */}
      <motion.div
        className="settle-center"
        animate={{
          opacity: settling ? 0 : 1,
          scale: settling ? 0.94 : 1,
          y: settling ? -12 : 0,
        }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        style={{ pointerEvents: settling ? 'none' : 'auto' }}
      >
        <div className="settle-amount-block">
          <div className="settle-amount">{formatBRL(balance.amountOwedBRL)}</div>
          <motion.button
            type="button"
            key={copyPulse}
            className="settle-copy-status"
            initial={copyPulse > 0 ? { scale: 0.94 } : false}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            onClick={handleRecopy}
          >
            {copied ? 'Código Pix já está copiado' : 'Toque para copiar o código Pix'}
          </motion.button>
        </div>

        <button
          type="button"
          className="settle-qr-wrap"
          onClick={handleRecopy}
          aria-label="QR Code Pix — toque para copiar novamente"
        >
          <QRCodeSVG
            value={pixCode}
            size={162}
            bgColor="#FFFFFF"
            fgColor="#1E1E1E"
            level="M"
          />
        </button>
      </motion.div>

      {/* Bottom instructions & Cancel (also fade out during theatrical confirmation) */}
      <motion.div
        className="settle-bottom-right"
        animate={{
          opacity: settling ? 0 : 1,
          y: settling ? 16 : 0,
        }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        style={{ pointerEvents: settling ? 'none' : 'auto' }}
      >
        <p className="settle-instruction">Clique no agiota quando pagar.</p>

        <button
          type="button"
          className="cancel-link-btn settle-cancel-btn"
          onClick={onCancel}
          disabled={settling}
        >
          Cancelar
        </button>
      </motion.div>

      {/* Theatrical Agiota character: anchored bottom-left idle -> grows into center of screen on confirm */}
      <motion.button
        type="button"
        className="settle-agiota-stage"
        whileTap={!settling ? { scale: 0.95 } : undefined}
        animate={
          settling
            ? {
                left: '50%',
                bottom: '50%',
                x: '-50%',
                y: '46%',
                scale: 1.32,
              }
            : {
                left: '8px',
                bottom: '0px',
                x: '0%',
                y: '0%',
                scale: 1,
              }
        }
        transition={{
          type: 'spring',
          stiffness: 170,
          damping: 22,
          mass: 0.95,
        }}
        onClick={handleAgiotaClick}
        aria-label="Clique no agiota quando pagar para concluir o acerto"
      >
        <div
          className="settle-agiota-figure"
          style={{ aspectRatio: cfg.aspectRatio }}
        >
          <img
            src={cfg.src}
            alt={cfg.alt}
            className="settle-agiota-img"
          />

          {/* Colored coin: hidden before click, placed dramatically onto the open hand during confirmation */}
          <div
            className="settle-agiota-coin-anchor"
            style={{
              left: cfg.coinLeft,
              top: cfg.coinTop,
              width: cfg.coinWidth,
            }}
            aria-hidden="true"
          >
            <motion.span
              className="settle-agiota-coin"
              initial={false}
              animate={
                settling
                  ? {
                      opacity: 1,
                      scale: 1,
                      y: 0,
                    }
                  : {
                      opacity: 0,
                      scale: 1.45,
                      y: -36,
                    }
              }
              transition={
                settling
                  ? {
                      delay: 0.42,
                      type: 'spring',
                      stiffness: 290,
                      damping: 19,
                    }
                  : { duration: 0.1 }
              }
              style={{ backgroundColor: cfg.coinColor }}
            />
          </div>
        </div>
      </motion.button>
    </div>
  );
}
