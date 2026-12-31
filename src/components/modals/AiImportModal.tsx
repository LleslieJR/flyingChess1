import { useEffect, useMemo, useState } from 'react';

interface AiImportModalProps {
  isOpen: boolean;
  themeName: string;
  onClose: () => void;
  onImport: (tasks: string[], mode: 'append' | 'replace') => void;
}

export function AiImportModal({ isOpen, themeName, onClose, onImport }: AiImportModalProps) {
  const [mode, setMode] = useState<'append' | 'replace'>('append');
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode('append');
    setJsonText('');
    setError('');
    setCopied(false);
  }, [isOpen]);

  const prompt = useMemo(() => {
    const base = `# Role 
你是一位深谙亲密关系心理学的“情侣游戏设计师”。你的专长是设计既能升温感情，又具有趣味性和互动性的飞行棋任务卡片。 

 # Goal 
 请根据主题「${themeName}」生成 20 条可执行的飞行棋任务指令。 
 
 # Content Rules 
 1. **主题关联**：如果主题有意义，则任务必须深度契合「${themeName}」主题。 
 2. **行动导向**：指令必须是具体的行动，避免抽象概念。 
 3. **字数限制**：每条指令必须是中文，长度严格控制在 6 ~ 22 字之不能过长。 
 4. **语气风格**：轻松、撩人、幽默或温馨，适合情侣互动。 
 5. **禁忌**：禁止出现编号、Emoji 表情、Markdown 格式、解释性文字。 
 
 # Output Format 
 你必须且只能输出纯 JSON 字符串，不要包含 "\`\`\`json" 或 "\`\`\`" 包裹。 
 格式严格如下： 
 { 
   "tasks": [ 
     "任务内容1", 
     "任务内容2" 
   ] 
 } 
 
 # Workflow 
 1. 分析主题「${themeName}」的核心互动点。 
 2. 构思 20 条符合规则的创意任务。 
 3. 检查字数和格式。 
 4. 输出最终 JSON。`;
    return base;
  }, [themeName]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[140] sheet-modal-overlay">
      <div className="absolute inset-0 sheet-modal-backdrop ai-import-backdrop" onClick={onClose} />
      <div className="absolute bottom-0 left-0 right-0 sheet-modal-panel ai-import-panel">
        <div className="theme-editor-grabber" />

        <div className="ai-import-header">
          <div>
            <div className="theme-editor-eyebrow">TASK GENERATOR</div>
            <h3>AI 智能导入</h3>
          </div>
          <button
            className={`ai-import-copy ios-btn ${
              copied ? 'is-copied' : ''
            }`}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(prompt);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? '已复制' : '复制提示词'}
          </button>
        </div>

        <div className="ai-import-content no-scrollbar">
          <div className="theme-editor-section">
            <div className="theme-editor-label">提示词（复制后可按喜好修改）</div>
            <textarea
              value={prompt}
              readOnly
              className="theme-editor-textarea ai-import-prompt"
            />
          </div>

          <div className="theme-editor-section">
            <div className="theme-editor-label">粘贴 AI 返回的 JSON</div>
            <textarea
              value={jsonText}
              onChange={e => setJsonText(e.target.value)}
              className="theme-editor-textarea ai-import-json"
              placeholder='例如：{"tasks":["一起拥抱30秒","互相说一句情话"]}'
            />
          </div>

          <div className="theme-editor-section">
            <div className="theme-editor-label">导入方式</div>
            <div className="ai-import-mode-grid">
              <button
                className={`ai-import-mode ios-btn ${
                  mode === 'append' ? 'is-selected' : ''
                }`}
                onClick={() => setMode('append')}
              >
                追加
              </button>
              <button
                className={`ai-import-mode ios-btn ${
                  mode === 'replace' ? 'is-selected' : ''
                }`}
                onClick={() => setMode('replace')}
              >
                覆盖
              </button>
            </div>
          </div>

          {error && <div className="ai-import-error">{error}</div>}

          <div className="ai-import-actions">
            <button
              className="ai-import-cancel ios-btn"
              onClick={onClose}
            >
              取消
            </button>
            <button
              className="ai-import-submit ios-btn"
              onClick={() => {
                setError('');
                const raw = jsonText.trim();
                if (!raw) {
                  setError('请粘贴 JSON');
                  return;
                }

                try {
                  const parsed: unknown = JSON.parse(raw);

                  const isRecord = (v: unknown): v is Record<string, unknown> =>
                    !!v && typeof v === 'object' && !Array.isArray(v);

                  const list: unknown[] | null =
                    Array.isArray(parsed)
                      ? parsed
                      : isRecord(parsed) && Array.isArray(parsed.tasks)
                        ? parsed.tasks
                        : null;

                  if (!list) {
                    setError('JSON 格式不正确：需要数组或包含 tasks 数组的对象');
                    return;
                  }

                  const tasks = list
                    .map(item => {
                      if (typeof item === 'string') return item.trim();
                      if (isRecord(item) && typeof item.task === 'string') return item.task.trim();
                      return '';
                    })
                    .filter((t): t is string => t.length > 0);

                  if (tasks.length === 0) {
                    setError('没有解析到任何任务卡文本');
                    return;
                  }

                  onImport(tasks, mode);
                  onClose();
                } catch {
                  setError('JSON 解析失败：请确认粘贴的是完整 JSON 且没有多余字符');
                }
              }}
            >
              导入
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
