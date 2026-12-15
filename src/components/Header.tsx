import { useEffect, useRef, useState } from 'react';
import type { ParticipantId } from '../types/domain';
import avatarEle from '../assets/figma/avatar-ele.svg';
import avatarEla from '../assets/figma/avatar-ela.svg';
import { HandGesture } from './HandGesture';
import './Header.css';

interface HeaderProps {
  onLogoClick?: () => void;
  defaultUser: ParticipantId | null;
  onSelectDefaultUser: (user: ParticipantId | null) => void;
}

export function Header({
  onLogoClick,
  defaultUser,
  onSelectDefaultUser,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(e: MouseEvent | TouchEvent) {
      if (
        menuWrapRef.current &&
        !menuWrapRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  function handleSelect(user: ParticipantId) {
    const next = defaultUser === user ? null : user;
    onSelectDefaultUser(next);
    setMenuOpen(false);
  }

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

      <div className="app-header__menu-wrap" ref={menuWrapRef}>
        <button
          type="button"
          className={`app-header__menu ${menuOpen ? 'is-open' : ''}`}
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Menu de configurações"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
        >
          <span />
          <span />
          <span />
        </button>

        {menuOpen && (
          <div className="app-header__dropdown" role="menu" aria-label="Usuário padrão do dispositivo">
            <div className="app-header__dropdown-title">Usuário padrão</div>

            <button
              type="button"
              role="menuitemradio"
              aria-checked={defaultUser === 'ele'}
              className={`app-header__dropdown-item ${defaultUser === 'ele' ? 'is-selected is-ele' : ''}`}
              onClick={() => handleSelect('ele')}
            >
              <img src={avatarEle} alt="" className="app-header__dropdown-avatar" />
              <span className="app-header__dropdown-label">Ele</span>
              {defaultUser === 'ele' && <span className="app-header__dropdown-dot" aria-hidden="true" />}
            </button>

            <button
              type="button"
              role="menuitemradio"
              aria-checked={defaultUser === 'ela'}
              className={`app-header__dropdown-item ${defaultUser === 'ela' ? 'is-selected is-ela' : ''}`}
              onClick={() => handleSelect('ela')}
            >
              <img src={avatarEla} alt="" className="app-header__dropdown-avatar" />
              <span className="app-header__dropdown-label">Ela</span>
              {defaultUser === 'ela' && <span className="app-header__dropdown-dot" aria-hidden="true" />}
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
