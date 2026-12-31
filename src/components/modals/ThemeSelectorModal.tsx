import { Theme } from '../../types';
import { Check, X, Sparkles } from 'lucide-react';

interface ThemeSelectorModalProps {
  isOpen: boolean;
  themes: Theme[];
  selectedThemeId: string | null;
  onSelect: (themeId: string) => void;
  onClose: () => void;
}

export function ThemeSelectorModal({
  isOpen,
  themes,
  selectedThemeId,
  onSelect,
  onClose
}: ThemeSelectorModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] theme-modal">
      <div
        className="absolute inset-0 theme-backdrop transition-opacity"
        onClick={onClose}
      />
      <div className="theme-dialog">
        <div className="theme-dialog-heading">
          <div className="theme-dialog-icon"><Sparkles size={18} /></div>
          <div className="theme-dialog-title"><span>MAKE IT YOURS</span><h3>选择主题</h3><p>为这位玩家挑选今晚的互动路线</p></div>
          <button className="theme-dialog-close" onClick={onClose} aria-label="关闭"><X size={18} /></button>
        </div>
        <div className="theme-options max-h-[50vh] overflow-y-auto no-scrollbar">
          {themes.map(theme => (
            <div
              key={theme.id}
              onClick={() => {
                onSelect(theme.id);
                onClose();
              }}
              className={`theme-option ${selectedThemeId === theme.id ? 'is-selected' : ''}`}
            >
              <span className="theme-option-mark">✳</span><span className="theme-option-name">{theme.name}</span>
              {selectedThemeId === theme.id && (
                <span className="theme-option-check"><Check size={15} /></span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
