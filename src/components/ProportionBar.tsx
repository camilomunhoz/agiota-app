import { motion } from 'framer-motion';

interface ProportionBarProps {
  eleRatioPct: number;
  height?: number;
  borderRadius?: number;
}

export function ProportionBar({
  eleRatioPct,
  height = 44,
  borderRadius = 14,
}: ProportionBarProps) {
  const clampedEle = Math.max(0, Math.min(100, eleRatioPct));

  return (
    <div
      role="img"
      aria-label={`Proporção: Ele ${Math.round(clampedEle)}%, Ela ${Math.round(100 - clampedEle)}%`}
      style={{
        width: '100%',
        height,
        borderRadius,
        overflow: 'hidden',
        display: 'flex',
        backgroundColor: 'var(--color-ela)',
      }}
    >
      <motion.div
        animate={{ width: `${clampedEle}%` }}
        transition={{ type: 'spring', stiffness: 220, damping: 28 }}
        style={{
          height: '100%',
          backgroundColor: 'var(--color-ele)',
          flexShrink: 0,
        }}
      />
    </div>
  );
}
