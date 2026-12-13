import handOutlineDark from '../assets/figma/hand-outline.svg';
import handOutlineGrey from '../assets/figma/hand-outline-grey.svg';

interface HandGestureProps {
  variant: 'logo' | 'pay' | 'settle';
  tone?: 'dark' | 'grey';
  coinColor?: string;
  size?: number;
  className?: string;
}

/**
 * Matches Figma Gesture component proportions (103.93 x 106.89).
 * Hand sits at 66% height; coin sits cleanly on top of the hand in exact Figma coordinates.
 */
export function HandGesture({
  variant,
  tone = 'dark',
  coinColor = '#1E1E1E',
  size = 64,
  className = '',
}: HandGestureProps) {
  const handSrc = tone === 'grey' ? handOutlineGrey : handOutlineDark;
  const isPay = variant === 'pay';
  const height = Math.round(size * 1.03);

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: size,
        height,
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      {/* Layer 1: Hand outline */}
      <img
        src={handSrc}
        alt=""
        style={{
          position: 'absolute',
          left: 0,
          width: '100%',
          height: '66.1%',
          objectFit: 'contain',
          ...(isPay
            ? { top: 0, transform: 'rotate(180deg)' }
            : { bottom: 0 }),
        }}
      />

      {/* Layer 2: Coin (rendered on top of hand, matching Figma z-order) */}
      {variant === 'logo' ? (
        <svg
          viewBox="0 0 100 100"
          style={{
            position: 'absolute',
            top: '5%',
            left: '29%',
            width: '50%',
            height: '48.5%',
            overflow: 'visible',
          }}
        >
          <g transform="rotate(-40 50 50)">
            {/* Top-left orange half (Ele) */}
            <path
              d="M 10,44 A 42,42 0 0,1 90,44 Z"
              fill="#E88F00"
            />
            {/* Bottom-right teal half (Ela) */}
            <path
              d="M 10,56 A 42,42 0 0,0 90,56 Z"
              fill="#2CB4CC"
            />
          </g>
        </svg>
      ) : (
        <div
          style={{
            position: 'absolute',
            width: '48%',
            height: '46.6%',
            borderRadius: '50%',
            backgroundColor: coinColor,
            transition: 'background-color 0.28s ease',
            ...(isPay
              ? { bottom: '5%', left: '20%' }
              : { top: '5%', left: '30%' }),
          }}
        />
      )}
    </div>
  );
}
