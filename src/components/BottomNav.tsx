import { GamepadIcon, Layers } from 'lucide-react';

interface BottomNavProps {
  activeView: 'home' | 'game' | 'themes';
  onNavigate: (view: 'home' | 'themes') => void;
}

export function BottomNav({ activeView, onNavigate }: BottomNavProps) {
  return (
    <nav className="bottom-nav">
      <button
        className={`group flex flex-col items-center gap-1 w-16 transition-opacity ${
          activeView === 'home' || activeView === 'game' ? 'nav-active' : 'nav-idle'
        }`}
        onClick={() => onNavigate('home')}
      >
        <GamepadIcon
          className={`transition-colors ${
            activeView === 'home' || activeView === 'game'
              ? 'nav-icon-active'
              : 'nav-icon-idle'
          }`}
          size={26}
        />
        <span
          className={`text-[10px] font-medium transition-colors ${
            activeView === 'home' || activeView === 'game'
              ? 'nav-label-active'
              : 'nav-label-idle'
          }`}
        >
          游戏
        </span>
      </button>

      <button
        className={`group flex flex-col items-center gap-1 w-16 transition-opacity ${
          activeView === 'themes' ? 'nav-active' : 'nav-idle'
        }`}
        onClick={() => onNavigate('themes')}
      >
        <Layers
          className={`transition-colors ${
            activeView === 'themes'
              ? 'nav-icon-active'
              : 'nav-icon-idle'
          }`}
          size={26}
        />
        <span
          className={`text-[10px] font-medium transition-colors ${
            activeView === 'themes'
              ? 'nav-label-active'
              : 'nav-label-idle'
          }`}
        >
          题库
        </span>
      </button>
    </nav>
  );
}
