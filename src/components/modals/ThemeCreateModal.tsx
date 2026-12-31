import { useEffect, useState } from 'react';
import { Theme } from '../../types';
import { Sparkles, X } from 'lucide-react';

interface ThemeCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: { name: string; desc: string; audience: Theme['audience'] }) => void;
}

const audienceOptions: Array<{ value: Theme['audience']; label: string }> = [
  { value: 'common', label: '通用' },
  { value: 'male', label: '仅限男方' },
  { value: 'female', label: '仅限女方' }
];

export function ThemeCreateModal({ isOpen, onClose, onCreate }: ThemeCreateModalProps) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [audience, setAudience] = useState<Theme['audience']>('common');

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setDesc('');
    setAudience('common');
  }, [isOpen]);

  const canSubmit = name.trim().length > 0;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] theme-modal">
      <div className="absolute inset-0 theme-backdrop" onClick={onClose} />
      <div className="theme-form-dialog">
        <div className="theme-dialog-heading">
          <div className="theme-dialog-icon"><Sparkles size={18} /></div>
          <div className="theme-dialog-title"><span>CREATE YOUR OWN</span><h3>新建主题</h3><p>为你们的棋局加一点专属惊喜</p></div>
          <button className="theme-dialog-close" onClick={onClose} aria-label="关闭"><X size={18} /></button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs text-gray-400">主题名称</div>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              className="theme-field w-full h-11 px-4 rounded-xl outline-none"
              placeholder="例如：甜蜜互动"
              maxLength={24}
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs text-gray-400">描述（可选）</div>
            <input
              value={desc}
              onChange={e => setDesc(e.target.value)}
              className="theme-field w-full h-11 px-4 rounded-xl outline-none"
              placeholder="例如：日常小甜饼、轻量互动"
              maxLength={60}
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs text-gray-400">适用对象</div>
            <div className="grid grid-cols-3 gap-2">
              {audienceOptions.map(opt => (
                <button
                  key={opt.value}
                  className={`h-10 rounded-xl text-sm font-semibold ios-btn border ${
                    audience === opt.value ? 'audience-selected' : 'audience-option'
                  }`}
                  onClick={() => setAudience(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              className="theme-cancel flex-1 h-12 rounded-full font-bold text-sm ios-btn"
              onClick={onClose}
            >
              取消
            </button>
            <button
              className="theme-submit flex-1 h-12 rounded-full font-bold text-sm ios-btn disabled:opacity-40"
              disabled={!canSubmit}
              onClick={() => {
                onCreate({ name: name.trim(), desc: desc.trim(), audience });
              }}
            >
              创建并编辑
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

