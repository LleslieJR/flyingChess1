import { useState, useEffect, useCallback } from 'react';
import { GameState, Player, TaskEventData, Theme, TileType } from '../types';
import { loadFromStorage, saveToStorage } from '../utils/localStorage';
import { generateHeartPath, generateBoardMap } from '../utils/gameLogic';
import { DEFAULT_THEMES } from '../data/defaultThemes';

const STORAGE_KEY = 'couples-ludo-game-state';

const initialPlayers: Player[] = [
  { id: 0, name: '男方', color: '#0A84FF', role: 'male', step: 0, themeId: null },
  { id: 1, name: '女方', color: '#FF375F', role: 'female', step: 0, themeId: null }
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isThemeAllowedForRole(theme: Theme, role: Player['role']) {
  return theme.audience === 'common' || theme.audience === role;
}

function normalizeTaskContent(content: string) {
  return content.trim().replace(/\s+/g, ' ');
}

function selectTaskWithUnusedPriority(themes: Theme[], usedTaskContents: string[]) {
  const used = new Set(usedTaskContents.map(normalizeTaskContent));

  for (const theme of themes) {
    const availableTasks = theme.tasks
      .map(content => ({ content: content.trim(), key: normalizeTaskContent(content) }))
      .filter(task => task.content.length > 0 && !used.has(task.key));

    if (availableTasks.length === 0) continue;

    const selected = availableTasks[Math.floor(Math.random() * availableTasks.length)];
    return { task: selected.content, taskKey: selected.key, theme };
  }

  const uniqueTasks = new Map<string, { task: string; taskKey: string; theme: Theme }>();
  for (const theme of themes) {
    for (const content of theme.tasks) {
      const task = content.trim();
      const taskKey = normalizeTaskContent(task);
      if (task && !uniqueTasks.has(taskKey)) uniqueTasks.set(taskKey, { task, taskKey, theme });
    }
  }

  const repeatableTasks = [...uniqueTasks.values()];
  return repeatableTasks.length > 0
    ? repeatableTasks[Math.floor(Math.random() * repeatableTasks.length)]
    : null;
}

function normalizePlayers(input: unknown): Player[] {
  const incoming = Array.isArray(input) ? input : [];

  return initialPlayers.map(base => {
    const found = incoming.find(
      p => isRecord(p) && typeof p.id === 'number' && p.id === base.id
    );
    const record = isRecord(found) ? found : {};
    const roleValue = record.role;
    const themeIdValue = record.themeId;

    return {
      id: base.id,
      name: typeof record.name === 'string' ? record.name : base.name,
      color: typeof record.color === 'string' ? record.color : base.color,
      role: roleValue === 'male' || roleValue === 'female' ? roleValue : base.role,
      step: typeof record.step === 'number' && Number.isFinite(record.step)
        ? Math.max(0, Math.min(48, Math.trunc(record.step)))
        : 0,
      themeId: typeof themeIdValue === 'string' || themeIdValue === null ? themeIdValue : null,
      avatarDataUrl:
        typeof record.avatarDataUrl === 'string' && record.avatarDataUrl.startsWith('data:image/')
          ? record.avatarDataUrl
          : null
    };
  });
}

function normalizeThemes(input: unknown): Theme[] {
  const incoming = Array.isArray(input) ? input : [];
  const source = incoming.length > 0 ? incoming : DEFAULT_THEMES;

  return source
    .map(t => {
      const record = isRecord(t) ? t : {};
      const tasksValue = record.tasks;
      const tasks = Array.isArray(tasksValue)
        ? tasksValue
            .map(x => (typeof x === 'string' ? x.trim() : ''))
            .filter((x): x is string => x.length > 0)
        : [];

      const audienceValue = record.audience;

      return {
        id: typeof record.id === 'string' ? record.id : `theme_${Date.now()}`,
        name: typeof record.name === 'string' ? record.name : '未命名主题',
        desc: typeof record.desc === 'string' ? record.desc : '',
        audience:
          audienceValue === 'common' || audienceValue === 'male' || audienceValue === 'female'
            ? audienceValue
            : 'common',
        tasks
      } satisfies Theme;
    })
    .reduce<Theme[]>((acc, theme) => {
      if (acc.some(t => t.id === theme.id)) return acc;
      acc.push(theme);
      return acc;
    }, []);
}

function normalizeGameState(saved: unknown): GameState | null {
  if (!isRecord(saved)) return null;
  const s = saved;

  const themes = normalizeThemes(s.themes);
  const players = normalizePlayers(s.players).map(p => {
    if (p.themeId === null) return p;
    const theme = themes.find(t => t.id === p.themeId);
    if (!theme) return { ...p, themeId: null };
    if (!isThemeAllowedForRole(theme, p.role)) return { ...p, themeId: null };
    return p;
  });

  return {
    view: s.view === 'home' || s.view === 'game' || s.view === 'themes' ? s.view : 'home',
    turn: s.turn === 0 || s.turn === 1 ? s.turn : 0,
    turnCount: typeof s.turnCount === 'number' && Number.isFinite(s.turnCount)
      ? Math.max(1, Math.trunc(s.turnCount))
      : 1,
    players,
    themes,
    boardMap: isUsableBoardMap(s.boardMap) ? s.boardMap : generateBoardMap(),
    pathCoords: generateHeartPath(),
    // Rolling is transient UI state. A refresh during the dice animation must
    // not leave the game permanently locked in a rolling state.
    isRolling: false,
    usedTaskContents: Array.isArray(s.usedTaskContents)
      ? [...new Set(s.usedTaskContents.filter((task): task is string => typeof task === 'string').map(normalizeTaskContent).filter(Boolean))]
      : []
  };
}

function isUsableBoardMap(value: unknown): value is TileType[] {
  if (!Array.isArray(value) || value.length !== 49) return false;
  if (!value.every(tile => tile === 'blank' || tile === 'lucky' || tile === 'trap')) return false;
  if (value[0] !== 'blank' || value[48] !== 'blank') return false;

  const middleTiles = value.slice(1, 48);
  if (
    middleTiles.filter(tile => tile === 'blank').length !== 9 ||
    middleTiles.filter(tile => tile === 'lucky').length !== 19 ||
    middleTiles.filter(tile => tile === 'trap').length !== 19
  ) {
    return false;
  }

  for (let index = 1; index < 48; index++) {
    if (value[index] === 'blank' && (value[index - 1] === 'blank' || value[index + 1] === 'blank')) {
      return false;
    }
  }
  return true;
}

function createThemeId(existingIds: Set<string>) {
  const base =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? (crypto as Crypto).randomUUID()
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

  let id = `user_${base}`;
  while (existingIds.has(id)) {
    id = `user_${base}_${Math.random().toString(36).slice(2, 6)}`;
  }
  return id;
}

export function useGameState() {
  const [state, setState] = useState<GameState>(() => {
    const saved = loadFromStorage<GameState | null>(STORAGE_KEY, null);
    const normalized = normalizeGameState(saved);

    if (normalized) {
      return normalized;
    }

    return {
      view: 'home',
      turn: 0,
      turnCount: 1,
      players: initialPlayers,
      themes: DEFAULT_THEMES,
      boardMap: generateBoardMap(),
      pathCoords: generateHeartPath(),
      isRolling: false,
      usedTaskContents: []
    };
  });

  useEffect(() => {
    saveToStorage(STORAGE_KEY, state);
  }, [state]);

  const switchView = useCallback((view: GameState['view']) => {
    setState(prev => ({ ...prev, view }));
  }, []);

  const selectTheme = useCallback((playerId: number, themeId: string) => {
    setState(prev => ({
      ...prev,
      players: prev.players.map(p =>
        p.id === playerId ? { ...p, themeId } : p
      )
    }));
  }, []);

  const setPlayerAvatar = useCallback((playerId: number, avatarDataUrl: string | null) => {
    setState(prev => ({
      ...prev,
      players: prev.players.map(player =>
        player.id === playerId ? { ...player, avatarDataUrl } : player
      )
    }));
  }, []);

  const createTheme = useCallback((input: { name: string; desc?: string; audience: Theme['audience'] }) => {
    const name = input.name.trim();
    const desc = (input.desc || '').trim();
    if (!name) return null;

    const createdId = createThemeId(new Set(state.themes.map(theme => theme.id)));
    setState(prev => {
      return {
        ...prev,
        themes: [
          ...prev.themes,
          {
            id: createdId,
            name,
            desc,
            audience: input.audience,
            tasks: []
          }
        ]
      };
    });

    return createdId;
  }, [state.themes]);

  const updateThemeMeta = useCallback((themeId: string, patch: Partial<Pick<Theme, 'name' | 'desc' | 'audience'>>) => {
    setState(prev => ({
      ...prev,
      themes: prev.themes.map(t => {
        if (t.id !== themeId) return t;
        const nextName = typeof patch.name === 'string' ? patch.name.trim() : t.name;
        const nextDesc = typeof patch.desc === 'string' ? patch.desc.trim() : t.desc;
        const nextAudience = patch.audience || t.audience;

        return {
          ...t,
          name: nextName || t.name,
          desc: nextDesc,
          audience: nextAudience
        };
      })
    }));
  }, []);

  const deleteTheme = useCallback((themeId: string) => {
    setState(prev => ({
      ...prev,
      themes: prev.themes.filter(theme => theme.id !== themeId),
      players: prev.players.map(player =>
        player.themeId === themeId ? { ...player, themeId: null } : player
      )
    }));
  }, []);

  const addThemeTask = useCallback((themeId: string, taskText: string) => {
    const trimmed = taskText.trim();
    if (!trimmed) return;

    setState(prev => ({
      ...prev,
      themes: prev.themes.map(t => {
        if (t.id !== themeId) return t;
        const taskKey = normalizeTaskContent(trimmed).toLocaleLowerCase();
        if (t.tasks.some(task => normalizeTaskContent(task).toLocaleLowerCase() === taskKey)) return t;
        return { ...t, tasks: [...t.tasks, trimmed] };
      })
    }));
  }, []);

  const updateThemeTask = useCallback((themeId: string, index: number, taskText: string) => {
    const trimmed = taskText.trim();
    if (!trimmed) return;

    setState(prev => ({
      ...prev,
      themes: prev.themes.map(theme => {
        if (theme.id !== themeId || index < 0 || index >= theme.tasks.length) return theme;
        const taskKey = normalizeTaskContent(trimmed).toLocaleLowerCase();
        if (theme.tasks.some((task, taskIndex) =>
          taskIndex !== index && normalizeTaskContent(task).toLocaleLowerCase() === taskKey
        )) return theme;
        return { ...theme, tasks: theme.tasks.map((task, taskIndex) => taskIndex === index ? trimmed : task) };
      })
    }));
  }, []);

  const removeThemeTask = useCallback((themeId: string, index: number) => {
    setState(prev => ({
      ...prev,
      themes: prev.themes.map(t => {
        if (t.id !== themeId) return t;
        if (index < 0 || index >= t.tasks.length) return t;
        return { ...t, tasks: t.tasks.filter((_, i) => i !== index) };
      })
    }));
  }, []);

  const importThemeTasks = useCallback((themeId: string, tasks: string[], mode: 'append' | 'replace' = 'append') => {
    const cleaned = tasks
      .map(t => (typeof t === 'string' ? t.trim() : ''))
      .filter(t => t.length > 0);

    if (cleaned.length === 0) return;

    setState(prev => ({
      ...prev,
      themes: prev.themes.map(t => {
        if (t.id !== themeId) return t;
        const base = mode === 'replace' ? [] : t.tasks;
        const seen = new Set<string>();
        const merged: string[] = [];

        for (const item of [...base, ...cleaned]) {
          if (seen.has(item)) continue;
          seen.add(item);
          merged.push(item);
        }

        return { ...t, tasks: merged };
      })
    }));
  }, []);

  const startGame = useCallback(() => {
    for (const player of state.players) {
      if (!player.themeId) return false;
      const theme = state.themes.find(t => t.id === player.themeId);
      if (!theme) return false;
      if (!isThemeAllowedForRole(theme, player.role)) return false;
      if (theme.tasks.length === 0) return false;
    }
    setState(prev => ({
      ...prev,
      view: 'game',
      turn: Math.random() < 0.5 ? 0 : 1,
      turnCount: 1,
      boardMap: generateBoardMap(),
      isRolling: false,
      usedTaskContents: []
    }));
    return true;
  }, [state.players, state.themes]);

  const movePlayerTo = useCallback((step: number) => {
    setState(prev => {
      const activePlayer = prev.players[prev.turn];
      const newStep = Math.max(0, Math.min(prev.pathCoords.length - 1, Math.trunc(step)));

      return {
        ...prev,
        players: prev.players.map(p =>
          p.id === activePlayer.id ? { ...p, step: newStep } : p
        )
      };
    });
  }, []);

  const endTurn = useCallback(() => {
    setState(prev => ({
      ...prev,
      turn: prev.turn === 0 ? 1 : 0,
      turnCount: prev.turnCount + 1,
      isRolling: false
    }));
  }, []);

  const setIsRolling = useCallback((rolling: boolean) => {
    setState(prev => ({ ...prev, isRolling: rolling }));
  }, []);

  const checkTile = useCallback((landingStep: number): TaskEventData | 'win' | null => {
    const activePlayer = state.players[state.turn];
    const opponent = state.players[state.turn === 0 ? 1 : 0];

    if (landingStep === 48) {
      return 'win';
    }

    const buildTaskEvent = (input: {
      type: TaskEventData['type'];
      executorPlayerId: number;
      preferredThemeId: string | null;
      title: string;
      icon: string;
      color: string;
    }): TaskEventData | null => {
      const candidateThemeIds = [...new Set([input.preferredThemeId, activePlayer.themeId, opponent.themeId].filter((id): id is string => !!id))];
      const candidateThemes = candidateThemeIds
        .map(id => state.themes.find(theme => theme.id === id))
        .filter((theme): theme is Theme => !!theme);
      const selected = selectTaskWithUnusedPriority(candidateThemes, state.usedTaskContents);

      if (!selected) {
        return null;
      }

      const taskKey = selected.taskKey;
      setState(prev => ({
        ...prev,
        usedTaskContents: prev.usedTaskContents.includes(taskKey)
          ? prev.usedTaskContents
          : [...prev.usedTaskContents, taskKey]
      }));

      return {
        type: input.type,
        executorPlayerId: input.executorPlayerId,
        title: input.title,
        subtitle: `任务来自「${selected.theme.name}」`,
        icon: input.icon,
        color: input.color,
        task: selected.task
      };
    };

    if (landingStep !== 0 && landingStep === opponent.step) {
      return buildTaskEvent({
        type: 'collision',
        executorPlayerId: opponent.id,
        preferredThemeId: activePlayer.themeId,
        title: '亲密追尾',
        icon: 'handshake',
        color: 'text-yellow-400'
      });
    }

    const tileType = state.boardMap[landingStep];

    if (tileType === 'lucky') {
      return buildTaskEvent({
        type: 'lucky',
        executorPlayerId: opponent.id,
        preferredThemeId: activePlayer.themeId,
        title: '幸运时刻',
        icon: 'favorite',
        color: 'text-[#FF375F]'
      });
    }

    if (tileType === 'trap') {
      return buildTaskEvent({
        type: 'trap',
        executorPlayerId: activePlayer.id,
        preferredThemeId: opponent.themeId,
        title: '意外陷阱',
        icon: 'lock',
        color: 'text-[#BF5AF2]'
      });
    }

    return null;
  }, [state.players, state.turn, state.themes, state.boardMap, state.usedTaskContents]);

  const resolveTask = useCallback((task: TaskEventData, outcome: 'accept' | 'reject') => {
    setState(prev => {
      let nextPlayers = prev.players;

      if (outcome === 'reject') {
        const executor = prev.players.find(p => p.id === task.executorPlayerId);
        let previousBlankStep = 0;
        if (executor) {
          for (let step = executor.step - 1; step >= 0; step--) {
            if (prev.boardMap[step] === 'blank') {
              previousBlankStep = step;
              break;
            }
          }
        }
        nextPlayers = prev.players.map(p => {
          if (p.id !== task.executorPlayerId) return p;
          return { ...p, step: previousBlankStep };
        });
      }

      return {
        ...prev,
        players: nextPlayers,
        turn: prev.turn === 0 ? 1 : 0,
        turnCount: prev.turnCount + 1,
        isRolling: false
      };
    });
  }, []);

  const resetGame = useCallback(() => {
    setState(prev => ({
      ...prev,
      view: 'home',
      turn: 0,
      turnCount: 1,
      players: prev.players.map(p => ({ ...p, themeId: null, step: 0 })),
      boardMap: generateBoardMap(),
      pathCoords: generateHeartPath(),
      isRolling: false,
      usedTaskContents: []
    }));
  }, []);

  return {
    state,
    switchView,
    selectTheme,
    setPlayerAvatar,
    createTheme,
    updateThemeMeta,
    deleteTheme,
    addThemeTask,
    updateThemeTask,
    removeThemeTask,
    importThemeTasks,
    startGame,
    movePlayerTo,
    endTurn,
    setIsRolling,
    checkTile,
    resolveTask,
    resetGame
  };
}
