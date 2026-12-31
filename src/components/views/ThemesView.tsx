import { useMemo, useState } from 'react';
import { Plus, Search, SlidersHorizontal, Sparkles, Trash2 } from 'lucide-react';
import { Theme } from '../../types';

interface ThemesViewProps {
  themes: Theme[];
  onCreateTheme: () => void;
  onEditTheme: (themeId: string) => void;
  onDeleteTheme: (themeId: string) => void;
}

type AudienceFilter = 'all' | Theme['audience'];

const audienceLabel: Record<Theme['audience'], string> = {
  common: '通用',
  male: '仅男方',
  female: '仅女方'
};

const filters: Array<{ value: AudienceFilter; label: string }> = [
  { value: 'all', label: '全部主题' },
  { value: 'common', label: '通用' },
  { value: 'male', label: '仅男方' },
  { value: 'female', label: '仅女方' }
];

export function ThemesView({ themes, onCreateTheme, onEditTheme, onDeleteTheme }: ThemesViewProps) {
  const [query, setQuery] = useState('');
  const [audienceFilter, setAudienceFilter] = useState<AudienceFilter>('all');
  const normalizedQuery = query.trim().toLocaleLowerCase();

  const filteredThemes = useMemo(() => themes.filter(theme => {
    if (audienceFilter !== 'all' && theme.audience !== audienceFilter) return false;
    if (!normalizedQuery) return true;
    return [theme.name, theme.desc, audienceLabel[theme.audience], ...theme.tasks]
      .some(value => value.toLocaleLowerCase().includes(normalizedQuery));
  }), [themes, audienceFilter, normalizedQuery]);

  return (
    <section className="themes-library-page">
      <div className="themes-library-heading">
        <div>
          <div className="themes-library-eyebrow"><Sparkles size={13} /> YOUR TASK COLLECTION</div>
          <h2>任务主题库</h2>
          <p>把喜欢的互动收进主题，随时为今晚挑一条新路线。</p>
        </div>
        <button type="button" className="themes-create-button" onClick={onCreateTheme}>
          <Plus size={17} /> 新建主题
        </button>
      </div>

      <div className="themes-library-tools">
        <label className="themes-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="搜索主题、描述或任务内容"
            aria-label="搜索主题、描述或任务内容"
          />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="清除搜索">清除</button>}
        </label>
        <div className="themes-filter-label"><SlidersHorizontal size={14} /> 适用对象</div>
        <div className="themes-filter-list" role="group" aria-label="按适用对象筛选">
          {filters.map(filter => (
            <button
              type="button"
              key={filter.value}
              className={`themes-filter-chip ${audienceFilter === filter.value ? 'is-active' : ''}`}
              aria-pressed={audienceFilter === filter.value}
              onClick={() => setAudienceFilter(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="themes-results-heading">
        <span>{normalizedQuery || audienceFilter !== 'all' ? '筛选结果' : '全部主题'}</span>
        <span>{filteredThemes.length} / {themes.length} 个主题</span>
      </div>

      {filteredThemes.length > 0 ? (
        <div className="themes-library-grid">
          {filteredThemes.map(theme => (
            <article className="themes-library-card" key={theme.id}>
              <div className="themes-card-heading">
                <div className="themes-card-icon"><Sparkles size={17} /></div>
                <div className="themes-card-title">
                  <h3>{theme.name}</h3>
                  <span className={`themes-audience-badge audience-${theme.audience}`}>
                    {audienceLabel[theme.audience]}
                  </span>
                </div>
                <span className="themes-task-count"><b>{theme.tasks.length}</b> 条任务</span>
              </div>
              <p className={`themes-card-description ${theme.desc ? '' : 'is-empty'}`}>
                {theme.desc || '还没有添加主题描述'}
              </p>

              <div className="themes-task-preview">
                {theme.tasks.length ? (
                  theme.tasks.slice(0, 2).map((task, index) => (
                    <div className="themes-task-preview-row" key={`${theme.id}-${index}`}>
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      <p>{task}</p>
                    </div>
                  ))
                ) : (
                  <div className="themes-no-tasks">添加几条任务卡，让这个主题可以开始游戏。</div>
                )}
                {theme.tasks.length > 2 && <div className="themes-more-tasks">还有 {theme.tasks.length - 2} 条任务</div>}
              </div>

              <div className="themes-card-actions">
                <button type="button" className="themes-edit-button" onClick={() => onEditTheme(theme.id)}>
                  编辑主题
                </button>
                <button
                  type="button"
                  className="themes-delete-button"
                  onClick={() => onDeleteTheme(theme.id)}
                  aria-label={`删除主题：${theme.name}`}
                  title="删除主题"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="themes-empty-state">
          <div className="themes-empty-icon"><Search size={20} /></div>
          <h3>{themes.length === 0 ? '主题库还是空的' : '没有找到匹配的主题'}</h3>
          <p>{themes.length === 0 ? '先创建一个主题，再把你们喜欢的任务卡放进去。' : '试试换一个关键词，或清除适用对象筛选。'}</p>
          {themes.length === 0 ? (
            <button type="button" className="themes-create-button" onClick={onCreateTheme}><Plus size={16} /> 新建主题</button>
          ) : (
            <button type="button" className="themes-reset-button" onClick={() => { setQuery(''); setAudienceFilter('all'); }}>清除筛选</button>
          )}
        </div>
      )}
    </section>
  );
}
