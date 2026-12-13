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
 * - agiota-ela.svg (141.736 x 172.889): cx=86.1855 (60.81%), cy=99.3533 (57.47%), d=57 (40.22% w)
 * - agiota-ele.svg (144.795 x 178.623): cx=60.373  (41.70%), cy=105.092 (58.84%), d=57 (39.37% w)
 */
const AGIOTA_CONFIG = {
  ela: {
    src: agiotaEla,
    alt: 'Ela agiota',
    aspectRatio: '141.736 / 172.889',
    coinLeft: '60.81%',
    coinTop: '57.47%',
    coinWidth: '40.22%',
    coinColor: 'var(--color-ele)',
  },
  ele: {
    src: agiotaEle,
    alt: 'Ele agiota',
    aspectRatio: '144.795 / 178.623',
    coinLeft: '41.70%',
    coinTop: '58.84%',
    coinWidth: '39.37%',
    coinColor: 'var(--color-ela)',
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
    }, 2200);
  }

  return (
    <div className="screen-layer settle-screen">
      {/* Top amount block: payment value STAYS visible and receives diagonal strikethrough on confirm */}
      <div className="settle-center">
        <div className="settle-amount-block">
          <div className="settle-amount-wrap">
            <motion.span
              className="settle-amount"
              animate={{ opacity: settling ? 0.45 : 1 }}
              transition={{ delay: settling ? 0.42 : 0, duration: 0.3 }}
            >
              {formatBRL(balance.amountOwedBRL)}
            </motion.span>

            <svg
              className="settle-strikethrough"
              viewBox="0 0 260 64"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <motion.line
                x1="4"
                y1="52"
                x2="256"
                y2="12"
                stroke={cfg.coinColor}
                strokeWidth="7"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={
                  settling
                    ? { pathLength: 1, opacity: 1 }
                    : { pathLength: 0, opacity: 0 }
                }
                transition={
                  settling
                    ? { delay: 0.62, duration: 0.52, ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.1 }
                }
              />
            </svg>
          </div>

          <motion.button
            type="button"
            key={copyPulse}
            className="settle-copy-status"
            initial={copyPulse > 0 ? { scale: 0.94 } : false}
            animate={{
              scale: 1,
              opacity: settling ? 0 : 1,
              y: settling ? -8 : 0,
            }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{ pointerEvents: settling ? 'none' : 'auto' }}
            onClick={handleRecopy}
          >
            {copied ? 'Código Pix já está copiado' : 'Toque para copiar o código Pix'}
          </motion.button>
        </div>

        <motion.button
          type="button"
          className="settle-qr-wrap"
          animate={{
            opacity: settling ? 0 : 1,
            scale: settling ? 0.92 : 1,
          }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          style={{ pointerEvents: settling ? 'none' : 'auto' }}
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
        </motion.button>
      </div>

      {/* Bottom instructions & Cancel (fade out on confirm) */}
      <motion.div
        className="settle-bottom-right"
        animate={{
          opacity: settling ? 0 : 1,
          y: settling ? 16 : 0,
        }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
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

      {/* Agiota: rises from bottom edge on mount; grows via vector width (no CSS scale = crystal-clear SVG) */}
      <motion.button
        type="button"
        className="settle-agiota-stage"
        initial={{ y: '100%' }}
        animate={{
          y: '0%',
          x: settling ? 36 : 0,
        }}
        whileTap={!settling ? { y: 4 } : undefined}
        transition={{
          duration: settling ? 0.72 : 0.48,
          ease: [0.22, 1, 0.36, 1],
        }}
        onClick={handleAgiotaClick}
        aria-label="Clique no agiota quando pagar para concluir o acerto"
      >
        <motion.div
          className="settle-agiota-figure"
          style={{ aspectRatio: cfg.aspectRatio }}
          initial={false}
          animate={{
            width: settling ? 320 : 210,
          }}
          transition={{
            duration: 0.72,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <img
            src={cfg.src}
            alt={cfg.alt}
            className="settle-agiota-img"
          />

          {/* Colored coin: hidden until click, placed onto open palm in sync with diagonal strikethrough */}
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
                      y: 0,
                    }
                  : {
                      opacity: 0,
                      y: -44,
                    }
              }
              transition={
                settling
                  ? {
                      delay: 0.62,
                      duration: 0.48,
                      ease: [0.22, 1, 0.36, 1],
                    }
                  : { duration: 0.1 }
              }
              style={{ backgroundColor: cfg.coinColor }}
            />
          </div>
        </motion.div>
      </motion.button>
    </div>
  );
}
