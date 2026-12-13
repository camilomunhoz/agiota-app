import { HandGesture } from './HandGesture';
import './Header.css';

interface HeaderProps {
  onLogoClick?: () => void;
}

export function Header({ onLogoClick }: HeaderProps) {
  return (
    <header className="app-header">
      <button
        type="button"
        className="app-header__brand"
        onClick={onLogoClick}
        aria-label="Agiotas"
      >
        <HandGesture variant="logo" tone="dark" size={44} />
        <span className="app-header__wordmark">agiotas</span>
      </button>

      {/* Menu hamburger visually included, intentionally disabled per specification */}
      <button
        type="button"
        className="app-header__menu"
        disabled
        aria-label="Menu (em breve)"
        aria-disabled="true"
      >
        <span />
        <span />
        <span />
      </button>
    </header>
  );
}
