import { Sparkles } from 'lucide-react';

interface NoticeModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  primaryLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function NoticeModal({
  isOpen,
  title,
  message,
  primaryLabel,
  cancelLabel,
  onConfirm,
  onCancel
}: NoticeModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] app-notice-overlay" role="dialog" aria-modal="true" aria-labelledby="app-notice-title">
      <button type="button" className="app-notice-backdrop" onClick={onCancel} aria-label="关闭弹窗" />
      <div className="app-notice-card">
        <div className="app-notice-icon"><Sparkles size={19} /></div>
        <span className="app-notice-eyebrow">A LITTLE NOTE</span>
        <h2 id="app-notice-title">{title}</h2>
        <p>{message}</p>
        <div className="app-notice-actions">
          {cancelLabel && <button type="button" className="app-notice-cancel" onClick={onCancel}>{cancelLabel}</button>}
          <button type="button" className="app-notice-confirm" onClick={onConfirm}>{primaryLabel}</button>
        </div>
      </div>
    </div>
  );
}
