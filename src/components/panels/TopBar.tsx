import { useState } from 'react';
import { ChevronLeft, Menu as MenuIcon, LayoutGrid } from 'lucide-react';
import { MainMenu } from './MainMenu';
import { TwitchAccountButton } from './TwitchAccountButton';

interface Props {
  onOpenLayers: () => void;
  layersOpen: boolean;
}

export function TopBar({ onOpenLayers, layersOpen }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="topbar">
      <div className="topbar__left">
        <button className="icon-btn" title="Назад">
          <ChevronLeft size={18} />
        </button>
        <div className="topbar__brand">
          <span className="topbar__brand-dot" />
          SceneDeck
        </div>
        <div className="status-pill">
          <span className="status-dot" />
          {window.location.search.includes('mode=view') ? 'Вывод' : 'Редактор'}
        </div>
      </div>

      <div className="topbar__right">
        <TwitchAccountButton />
        <button className={`icon-btn ${layersOpen ? 'active' : ''}`} title="Слои" onClick={onOpenLayers}>
          <LayoutGrid size={17} />
        </button>
        <div style={{ position: 'relative' }}>
          <button className="icon-btn" title="Меню" onClick={() => setMenuOpen((v) => !v)}>
            <MenuIcon size={18} />
          </button>
          {menuOpen && <MainMenu onClose={() => setMenuOpen(false)} />}
        </div>
      </div>
    </div>
  );
}
