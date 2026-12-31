import { useEffect, useState } from 'react';
import { Check, Pencil, Plus, Trash2, Wand2, X } from 'lucide-react';
import { Theme } from '../../types';

interface ThemeEditorModalProps {
  isOpen: boolean;
  theme: Theme | null;
  onClose: () => void;
  onSaveMeta: (themeId: string, patch: Partial<Pick<Theme, 'name' | 'desc' | 'audience'>>) => void;
  onAddTask: (themeId: string, taskText: string) => void;
  onUpdateTask: (themeId: string, index: number, taskText: string) => void;
  onRemoveTask: (themeId: string, index: number) => void;
  onOpenAiImport: (themeId: string) => void;
}

const audienceOptions: Array<{ value: Theme['audience']; label: string }> = [
  { value: 'common', label: '通用' },
  { value: 'male', label: '仅限男方' },
  { value: 'female', label: '仅限女方' }
];

export function ThemeEditorModal({
  isOpen,
  theme,
  onClose,
  onSaveMeta,
  onAddTask,
  onUpdateTask,
  onRemoveTask,
  onOpenAiImport
}: ThemeEditorModalProps) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [audience, setAudience] = useState<Theme['audience']>('common');
  const [taskText, setTaskText] = useState('');
  const [editingTaskIndex, setEditingTaskIndex] = useState<number | null>(null);
  const [editingTaskText, setEditingTaskText] = useState('');
  const [taskError, setTaskError] = useState('');

  useEffect(() => {
    if (!isOpen || !theme) return;
    setName(theme.name);
    setDesc(theme.desc);
    setAudience(theme.audience);
    setTaskText('');
    setEditingTaskIndex(null);
    setEditingTaskText('');
    setTaskError('');
  }, [isOpen, theme]);

  const canSave = name.trim().length > 0;
  const taskKey = (value: string) => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  const duplicateNewTask = !!taskText.trim() && theme?.tasks.some(task => taskKey(task) === taskKey(taskText));

  if (!isOpen || !theme) return null;

  return (
    <div className="fixed inset-0 z-[130] sheet-modal-overlay">
      <div className="absolute inset-0 sheet-modal-backdrop theme-editor-backdrop" onClick={onClose} />
      <div className="absolute bottom-0 left-0 right-0 sheet-modal-panel theme-editor-panel">
        <div className="theme-editor-grabber" />
        <div className="theme-editor-header">
          <div>
            <div className="theme-editor-eyebrow">THEME LIBRARY</div>
            <h3>编辑主题</h3>
          </div>
          <button
            className="theme-editor-save ios-btn"
            disabled={!canSave}
            onClick={() => {
              onSaveMeta(theme.id, { name: name.trim(), desc: desc.trim(), audience });
              onClose();
            }}
          >
            保存
          </button>
        </div>

        <div className="theme-editor-content no-scrollbar">
          <div className="theme-editor-section">
            <div className="theme-editor-label">主题名称</div>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              className="theme-editor-input"
              maxLength={24}
            />
          </div>

          <div className="theme-editor-section">
            <div className="theme-editor-label">描述</div>
            <input
              value={desc}
              onChange={e => setDesc(e.target.value)}
              className="theme-editor-input"
              maxLength={60}
            />
          </div>

          <div className="theme-editor-section">
            <div className="theme-editor-label">适用对象</div>
            <div className="theme-editor-audience-grid">
              {audienceOptions.map(opt => (
                <button
                  key={opt.value}
                  className={`theme-editor-audience ios-btn ${
                    audience === opt.value
                      ? 'is-selected'
                      : ''
                  }`}
                  onClick={() => setAudience(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="theme-editor-section">
            <button
              className="theme-editor-ai-button ios-btn"
              onClick={() => onOpenAiImport(theme.id)}
            >
              <span className="theme-editor-ai-icon"><Wand2 size={17} /></span>
              <span className="theme-editor-ai-copy"><strong>AI 导入任务卡</strong><small>整理灵感，快速扩充主题</small></span>
              <span className="theme-editor-ai-arrow">↗</span>
            </button>
          </div>

          <div className="theme-editor-section">
            <div className="theme-editor-label">新增任务卡</div>
            <div className="theme-editor-add-row">
              <input
                value={taskText}
                onChange={e => { setTaskText(e.target.value); setTaskError(''); }}
                className="theme-editor-input"
                placeholder="输入一句可执行的小任务"
                maxLength={80}
                aria-label="新增任务卡内容"
              />
              <button
                className="theme-editor-add-button ios-btn"
                disabled={!taskText.trim() || duplicateNewTask}
                onClick={() => {
                  onAddTask(theme.id, taskText);
                  setTaskText('');
                  setTaskError('');
                }}
                aria-label="添加任务卡"
              >
                <Plus size={18} />
                添加
              </button>
            </div>
            {(duplicateNewTask || taskError) && <div className="theme-editor-inline-error">{taskError || '这条任务已在列表中'}</div>}
          </div>

          <div className="theme-editor-section theme-editor-task-section">
            <div className="theme-editor-list-heading">
              <div className="theme-editor-label">任务卡列表</div>
              <div className="theme-editor-task-count">{theme.tasks.length} 张卡片</div>
            </div>
            <div className="theme-editor-task-list">
              {theme.tasks.map((t, idx) => (
                <div
                  key={`${theme.id}_${idx}`}
                  className={`theme-editor-task-card ${editingTaskIndex === idx ? 'is-editing' : ''}`}
                >
                  <div className="theme-editor-task-number">{String(idx + 1).padStart(2, '0')}</div>
                  {editingTaskIndex === idx ? (
                    <div className="theme-editor-task-edit">
                      <input
                        autoFocus
                        value={editingTaskText}
                        onChange={event => { setEditingTaskText(event.target.value); setTaskError(''); }}
                        onKeyDown={event => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            const duplicate = theme.tasks.some((task, taskIndex) => taskIndex !== idx && taskKey(task) === taskKey(editingTaskText));
                            if (!editingTaskText.trim()) return setTaskError('任务内容不能为空');
                            if (duplicate) return setTaskError('这条任务已在列表中');
                            onUpdateTask(theme.id, idx, editingTaskText);
                            setEditingTaskIndex(null);
                            setTaskError('');
                          }
                          if (event.key === 'Escape') { setEditingTaskIndex(null); setTaskError(''); }
                        }}
                        className="theme-editor-input theme-editor-task-edit-input"
                        maxLength={80}
                        aria-label={`编辑第 ${idx + 1} 条任务`}
                      />
                      {taskError && <span className="theme-editor-inline-error">{taskError}</span>}
                    </div>
                  ) : (
                    <div className="theme-editor-task-copy">{t}</div>
                  )}
                  <div className="theme-editor-task-actions">
                    {editingTaskIndex === idx ? (
                      <>
                        <button
                          type="button"
                          className="theme-editor-task-action is-save ios-btn"
                          onClick={() => {
                            const duplicate = theme.tasks.some((task, taskIndex) => taskIndex !== idx && taskKey(task) === taskKey(editingTaskText));
                            if (!editingTaskText.trim()) return setTaskError('任务内容不能为空');
                            if (duplicate) return setTaskError('这条任务已在列表中');
                            onUpdateTask(theme.id, idx, editingTaskText);
                            setEditingTaskIndex(null);
                            setTaskError('');
                          }}
                          aria-label={`保存第 ${idx + 1} 条任务`}
                        ><Check size={15} /></button>
                        <button
                          type="button"
                          className="theme-editor-task-action ios-btn"
                          onClick={() => { setEditingTaskIndex(null); setTaskError(''); }}
                          aria-label={`取消编辑第 ${idx + 1} 条任务`}
                        ><X size={15} /></button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="theme-editor-task-action ios-btn"
                          onClick={() => { setEditingTaskIndex(idx); setEditingTaskText(t); setTaskError(''); }}
                          aria-label={`编辑第 ${idx + 1} 条任务`}
                        ><Pencil size={14} /></button>
                        <button
                          type="button"
                          className="theme-editor-delete ios-btn"
                          onClick={() => onRemoveTask(theme.id, idx)}
                          aria-label={`删除第 ${idx + 1} 条任务`}
                        ><Trash2 size={16} /></button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {theme.tasks.length === 0 && (
                <div className="theme-editor-empty">
                  还没有任务卡，先添加几条吧
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

