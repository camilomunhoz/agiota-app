import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import type { AgiotaDatabase, HistoryItem, ParticipantId, Settlement, Transaction } from './types/domain';
import { PARTICIPANTS } from './config/pix';
import {
  calculateBalanceSummary,
  calculateTotalSpent,
  getCurrentBillTransactions,
  getUnifiedHistory,
} from './domain/finance';
import { generatePixBrCode } from './domain/pix';
import { storageRepository, UnauthorizedError } from './storage/ApiRepository';
import { getStoredAuthToken } from './storage/deviceAuth';
import { getDefaultDeviceUser, setDefaultDeviceUser } from './storage/deviceUser';
import { getTodayISO } from './utils/format';

import { Header } from './components/Header';
import { HandGesture } from './components/HandGesture';
import { HomeScreen } from './screens/HomeScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { LockScreen } from './screens/LockScreen';
import { PaySelectScreen } from './screens/PaySelectScreen';
import { TransactionFormScreen } from './screens/TransactionFormScreen';
import { SettleScreen } from './screens/SettleScreen';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import './App.css';

type Route =
  | { name: 'home' }
  | { name: 'history' }
  | { name: 'pay-select' }
  | { name: 'pay-details'; payer: ParticipantId }
  | { name: 'view'; tx: Transaction; returnTo: 'home' | 'history' }
  | { name: 'edit'; tx: Transaction; returnTo: 'home' | 'history' }
  | { name: 'settle'; pixCode: string; copied: boolean };

const ELLIPSE_TRANSITION = {
  duration: 0.44,
  ease: [0.22, 1, 0.36, 1] as const,
};

/**
 * Pure vertical content choreography aligned with the grey/white ellipses:
 * - direction > 0 (advancing / ellipse rising): exiting slides slightly UP, entering rises from BELOW.
 * - direction < 0 (returning / ellipse descending): exiting slides slightly DOWN, entering glides from ABOVE.
 */
const verticalScreenVariants = {
  enter: (direction: number) => ({
    y: direction > 0 ? 34 : -26,
    opacity: 0,
  }),
  center: {
    y: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    y: direction > 0 ? -26 : 34,
    opacity: 0,
  }),
};

const contentTransition = {
  duration: 0.3,
  ease: [0.22, 1, 0.36, 1] as const,
};

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to legacy execCommand below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function App() {
  const [authenticated, setAuthenticated] = useState<boolean>(() => getStoredAuthToken() !== null);
  const [db, setDb] = useState<AgiotaDatabase>({ transactions: [], settlements: [] });
  const [loaded, setLoaded] = useState(false);
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [direction, setDirection] = useState<number>(1);
  const [activeFormPayer, setActiveFormPayer] = useState<ParticipantId>('ele');
  const [defaultUser, setDefaultUser] = useState<ParticipantId | null>(() => getDefaultDeviceUser());
  const [pendingDelete, setPendingDelete] = useState<HistoryItem | null>(null);

  const handleSelectDefaultUser = useCallback((user: ParticipantId | null) => {
    setDefaultUser(user);
    setDefaultDeviceUser(user);
  }, []);

  useEffect(() => {
    if (!authenticated) {
      return;
    }

    const POLL_INTERVAL_MS = 4000;
    let active = true;
    let inFlight = false;
    let pollTimer: number | null = null;

    const syncDb = async (forceFullLoad = false) => {
      if (inFlight) return;
      inFlight = true;
      try {
        const data = forceFullLoad
          ? await storageRepository.load()
          : await storageRepository.loadIfChanged();
        if (!active) return;
        if (data !== null) {
          setDb(data);
        }
        setLoaded(true);
      } catch (err) {
        if (!active) return;
        if (err instanceof UnauthorizedError) {
          setAuthenticated(false);
        }
        setLoaded(true);
      } finally {
        inFlight = false;
      }
    };

    const startPolling = () => {
      if (pollTimer !== null || document.visibilityState !== 'visible') {
        return;
      }
      pollTimer = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          void syncDb(false);
        }
      }, POLL_INTERVAL_MS);
    };

    const stopPolling = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    void syncDb(true);
    startPolling();

    const handleFocus = () => {
      void syncDb(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncDb(false);
        startPolling();
      } else {
        stopPolling();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      active = false;
      stopPolling();
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [authenticated]);

  const balance = useMemo(() => calculateBalanceSummary(db), [db]);
  const currentBill = useMemo(() => getCurrentBillTransactions(db), [db]);
  const unifiedHistory = useMemo(() => getUnifiedHistory(db), [db]);
  const totalSpent = useMemo(() => calculateTotalSpent(db), [db]);

  const navigate = useCallback((next: Route, dir: 1 | -1) => {
    setDirection(dir);
    if (next.name === 'pay-details') {
      setActiveFormPayer(next.payer);
    } else if (next.name === 'view' || next.name === 'edit') {
      setActiveFormPayer(next.tx.payer);
    }
    setRoute(next);
  }, []);

  const handleOpenSettle = useCallback(async () => {
    if (!balance.creditor || balance.amountOwedBRL <= 0) return;
    const recipient = PARTICIPANTS[balance.creditor];
    const pixCode = generatePixBrCode({
      pixKey: recipient.pixKey,
      merchantName: recipient.pixName,
      merchantCity: recipient.pixCity,
      amountBRL: balance.amountOwedBRL,
      txid: 'AGIOTA',
    });

    // Copy inside the click gesture for frictionless mobile clipboard support
    const copied = await copyToClipboard(pixCode);
    navigate({ name: 'settle', pixCode, copied }, 1);
  }, [balance.amountOwedBRL, balance.creditor, navigate]);

  const handleAuthError = useCallback((err: unknown) => {
    if (err instanceof UnauthorizedError) {
      setAuthenticated(false);
      return;
    }
    throw err;
  }, []);

  const handleCreateTransaction = useCallback(
    async (tx: Transaction) => {
      try {
        const nextDb = await storageRepository.addTransaction(tx);
        setDb(nextDb);
        navigate({ name: 'home' }, -1);
      } catch (err) {
        handleAuthError(err);
      }
    },
    [handleAuthError, navigate],
  );

  const handleUpdateTransaction = useCallback(
    async (tx: Transaction, returnTo: 'home' | 'history') => {
      try {
        const nextDb = await storageRepository.updateTransaction(tx);
        setDb(nextDb);
        navigate({ name: returnTo }, -1);
      } catch (err) {
        handleAuthError(err);
      }
    },
    [handleAuthError, navigate],
  );

  const handleConfirmDelete = useCallback(async (item: HistoryItem) => {
    try {
      const nextDb =
        item.kind === 'transaction'
          ? await storageRepository.deleteTransaction(item.data.id)
          : await storageRepository.deleteSettlement(item.data.id);
      setDb(nextDb);
      setPendingDelete(null);
    } catch (err) {
      setPendingDelete(null);
      handleAuthError(err);
    }
  }, [handleAuthError]);

  const handleConfirmSettle = useCallback(async (amountBRL: number) => {
    if (!balance.creditor || !balance.debtor || balance.amountOwedBRL <= 0 || amountBRL <= 0) {
      navigate({ name: 'home' }, -1);
      return;
    }

    const settledAmount = Math.min(amountBRL, balance.amountOwedBRL);

    const settlement: Settlement = {
      id: crypto.randomUUID(),
      from: balance.debtor,
      to: balance.creditor,
      amountBRL: settledAmount,
      date: getTodayISO(),
      createdAt: Date.now(),
    };

    try {
      const nextDb = await storageRepository.addSettlement(settlement);
      setDb(nextDb);
      navigate({ name: 'home' }, -1);
    } catch (err) {
      handleAuthError(err);
    }
  }, [balance.amountOwedBRL, balance.creditor, balance.debtor, handleAuthError, navigate]);

  if (!authenticated) {
    return (
      <MotionConfig reducedMotion="user">
        <LockScreen
          onAuthenticated={() => {
            setLoaded(false);
            setAuthenticated(true);
          }}
        />
      </MotionConfig>
    );
  }

  if (!loaded) {
    return <div className="app-stage" />;
  }

  const isHome = route.name === 'home';
  const isHistory = route.name === 'history';
  const showHeader = isHome || isHistory;
  const showTopArcGesture = !showHeader;

  // Lower grey ellipse choreography:
  // - Home: sits at 196px behind illustration feet
  // - History: rises up to 78px below persistent Header
  // - Pay / View / Edit / Settle: descends smoothly off the bottom while a separate top grey arc enters from above
  const lowerGreyY = isHome ? '196px' : isHistory ? '78px' : '105dvh';

  const canSettle = balance.amountOwedBRL > 0 && balance.creditor !== null;
  const settleCoinColor =
    balance.creditor === 'ele'
      ? 'var(--color-ele)'
      : balance.creditor === 'ela'
        ? 'var(--color-ela)'
        : 'var(--color-grey)';

  // Top arc gesture props (stays anchored across Pay1 -> Pay2 -> Ver -> Editar, subtly changing coin color)
  const topGestureVariant = route.name === 'settle' ? 'settle' : 'pay';
  const topGestureCoinColor =
    route.name === 'settle'
      ? settleCoinColor
      : route.name === 'pay-select'
        ? '#848E8F'
        : activeFormPayer === 'ele'
          ? 'var(--color-ele)'
          : 'var(--color-ela)';

  const routeKey =
    route.name === 'view' || route.name === 'edit'
      ? `${route.name}-${route.tx.id}`
      : route.name === 'pay-details'
        ? `${route.name}-${route.payer}`
        : route.name;

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-stage">
        {/* 1. Lower Grey Curved Surface (Home 196px <-> History 78px, descends off-screen on Pay/Settle) */}
        <motion.div
          className="stage-lower-grey"
          initial={false}
          animate={{ y: lowerGreyY }}
          transition={ELLIPSE_TRANSITION}
          aria-hidden="true"
        />

        {/* 2. Persistent Header (remains fixed between Home <-> History) */}
        <motion.div
          className="stage-header"
          initial={false}
          animate={{
            y: showHeader ? 0 : -64,
            opacity: showHeader ? 1 : 0,
          }}
          transition={ELLIPSE_TRANSITION}
          style={{ pointerEvents: showHeader ? 'auto' : 'none' }}
        >
          <Header
            onLogoClick={isHistory ? () => navigate({ name: 'home' }, -1) : undefined}
            defaultUser={defaultUser}
            onSelectDefaultUser={handleSelectDefaultUser}
          />
        </motion.div>

        {/* 3. Separate Top Grey Arc + HandGesture (slides down from top on Pay / View / Edit / Settle) */}
        <motion.div
          className="stage-top-arc"
          initial={false}
          animate={{
            y: showTopArcGesture ? 0 : -160,
            opacity: showTopArcGesture ? 1 : 0,
          }}
          transition={ELLIPSE_TRANSITION}
        >
          <div className="stage-top-arc__bg" aria-hidden="true" />
          <div className="stage-top-arc__gesture">
            <HandGesture
              variant={topGestureVariant}
              tone="grey"
              coinColor={topGestureCoinColor}
              size={84}
            />
          </div>
        </motion.div>

        {/* 4. Screen Content Layer (vertical motion aligned with ellipse direction) */}
        <div className="stage-screens">
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={routeKey}
              custom={direction}
              variants={verticalScreenVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={contentTransition}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
            >
              {route.name === 'home' && (
                <HomeScreen
                  balance={balance}
                  currentBill={currentBill}
                  onOpenHistory={() => navigate({ name: 'history' }, 1)}
                  onViewTransaction={(tx) => navigate({ name: 'view', tx, returnTo: 'home' }, 1)}
                  onEditTransaction={(tx) => navigate({ name: 'edit', tx, returnTo: 'home' }, 1)}
                  onRequestDelete={setPendingDelete}
                />
              )}

              {route.name === 'history' && (
                <HistoryScreen
                  items={unifiedHistory}
                  totalSpent={totalSpent}
                  onBack={() => navigate({ name: 'home' }, -1)}
                  onViewTransaction={(tx) => navigate({ name: 'view', tx, returnTo: 'history' }, 1)}
                  onEditTransaction={(tx) => navigate({ name: 'edit', tx, returnTo: 'history' }, 1)}
                  onRequestDelete={setPendingDelete}
                />
              )}

              {route.name === 'pay-select' && (
                <PaySelectScreen
                  onSelectPayer={(payer) => navigate({ name: 'pay-details', payer }, 1)}
                  onCancel={() => navigate({ name: 'home' }, -1)}
                />
              )}

              {route.name === 'pay-details' && (
                <TransactionFormScreen
                  mode="create"
                  initialPayer={route.payer}
                  onPayerChange={setActiveFormPayer}
                  onSubmit={handleCreateTransaction}
                  onCancel={() => navigate({ name: 'pay-select' }, -1)}
                />
              )}

              {route.name === 'view' && (
                <TransactionFormScreen
                  mode="view"
                  initialPayer={route.tx.payer}
                  transaction={route.tx}
                  onCancel={() => navigate({ name: route.returnTo }, -1)}
                  onSwitchToEdit={(tx) =>
                    navigate({ name: 'edit', tx, returnTo: route.returnTo }, 1)
                  }
                />
              )}

              {route.name === 'edit' && (
                <TransactionFormScreen
                  mode="edit"
                  initialPayer={route.tx.payer}
                  transaction={route.tx}
                  onPayerChange={setActiveFormPayer}
                  onSubmit={(updated) => handleUpdateTransaction(updated, route.returnTo)}
                  onCancel={() => navigate({ name: route.returnTo }, -1)}
                />
              )}

              {route.name === 'settle' && (
                <SettleScreen
                  balance={balance}
                  initialPixCode={route.pixCode}
                  initialCopied={route.copied}
                  onCopyPix={(code) => copyToClipboard(code)}
                  onConfirmSettle={handleConfirmSettle}
                  onCancel={() => navigate({ name: 'home' }, -1)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 5. Persistent Home Bottom Footer (White Ellipse descends when leaving Home, rises on return) */}
        <motion.footer
          className="stage-home-footer"
          initial={false}
          animate={{
            y: isHome ? 0 : 156,
            opacity: isHome ? 1 : 0,
          }}
          transition={ELLIPSE_TRANSITION}
          style={{ pointerEvents: isHome ? 'auto' : 'none' }}
        >
          <div className="stage-home-footer__curve" aria-hidden="true" />
          <div className="stage-home-footer__actions">
            <motion.button
              type="button"
              className={`home-action-btn home-action-btn--settle ${!canSettle ? 'is-disabled' : ''}`}
              whileTap={canSettle ? { scale: 0.96 } : undefined}
              onClick={() => {
                if (canSettle) handleOpenSettle();
              }}
              disabled={!canSettle}
            >
              <span className="home-action-btn__label home-action-btn__label--top">
                {canSettle && defaultUser !== null && balance.creditor === defaultUser ? 'cobrar' : 'acertar'}
              </span>
              <div className="home-action-btn__gesture home-action-btn__gesture--right">
                <HandGesture variant="settle" tone="dark" coinColor={settleCoinColor} size={58} />
              </div>
            </motion.button>

            <motion.button
              type="button"
              className="home-action-btn home-action-btn--pay"
              whileTap={{ scale: 0.96 }}
              onClick={() => navigate({ name: 'pay-select' }, 1)}
            >
              <div className="home-action-btn__gesture home-action-btn__gesture--left">
                <HandGesture variant="pay" tone="dark" coinColor="#1E1E1E" size={58} />
              </div>
              <span className="home-action-btn__label home-action-btn__label--bottom">pagar</span>
            </motion.button>
          </div>
        </motion.footer>

        <ConfirmDeleteModal
          item={pendingDelete}
          onCancel={() => setPendingDelete(null)}
          onConfirm={handleConfirmDelete}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
