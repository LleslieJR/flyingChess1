import { useEffect, useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { useGameState } from './hooks/useGameState';
import { useGameSounds } from './hooks/useGameSounds';
import type { TaskEventData } from './types';
import { HomeView } from './components/views/HomeView';
import { GameView } from './components/views/GameView';
import { ThemesView } from './components/views/ThemesView';
import { ThemeSelectorModal } from './components/modals/ThemeSelectorModal';
import { TaskCardModal } from './components/modals/TaskCardModal';
import { WinModal } from './components/modals/WinModal';
import { BottomNav } from './components/BottomNav';
import { ThemeCreateModal } from './components/modals/ThemeCreateModal';
import { ThemeEditorModal } from './components/modals/ThemeEditorModal';
import { AiImportModal } from './components/modals/AiImportModal';
import { NoticeModal } from './components/modals/NoticeModal';

function App() {
  const { enabled: soundEnabled, volume: soundVolume, toggle: toggleSound, setVolume: setSoundVolume, play: playSound } = useGameSounds();
  const {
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
  } = useGameState();

  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState<number>(0);
  const [taskData, setTaskData] = useState<TaskEventData | null>(null);
  const [winnerId, setWinnerId] = useState<number | null>(null);
  const [isStartWarningOpen, setIsStartWarningOpen] = useState(false);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const [isCreateThemeModalOpen, setIsCreateThemeModalOpen] = useState(false);
  const [editingThemeId, setEditingThemeId] = useState<string | null>(null);
  const [deletingThemeId, setDeletingThemeId] = useState<string | null>(null);
  const [aiImportThemeId, setAiImportThemeId] = useState<string | null>(null);

  useEffect(() => {
    const hasOpenModal = isThemeModalOpen || !!taskData || winnerId !== null || isStartWarningOpen ||
      isLeaveConfirmOpen || isCreateThemeModalOpen || !!editingThemeId || !!deletingThemeId || !!aiImportThemeId;
    if (!hasOpenModal) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [
    isThemeModalOpen,
    taskData,
    winnerId,
    isStartWarningOpen,
    isLeaveConfirmOpen,
    isCreateThemeModalOpen,
    editingThemeId,
    deletingThemeId,
    aiImportThemeId
  ]);

  const handleSelectTheme = (playerId: number) => {
    setSelectedPlayerId(playerId);
    setIsThemeModalOpen(true);
  };

  const handleAvatarUpload = (playerId: number, file: File) => {
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 256;
        const cropSize = Math.min(image.naturalWidth, image.naturalHeight);
        const cropX = (image.naturalWidth - cropSize) / 2;
        const cropY = (image.naturalHeight - cropSize) / 2;
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext('2d');
        if (!context) return;
        context.drawImage(image, cropX, cropY, cropSize, cropSize, 0, 0, size, size);
        setPlayerAvatar(playerId, canvas.toDataURL('image/jpeg', 0.84));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleThemeSelect = (themeId: string) => {
    selectTheme(selectedPlayerId, themeId);
  };

  const selectedPlayer = state.players.find(p => p.id === selectedPlayerId) || state.players[0];
  const selectableThemes = state.themes.filter(
    t => t.audience === 'common' || t.audience === selectedPlayer.role
  );

  const handleStartGame = () => {
    const success = startGame();
    if (!success) {
      setIsStartWarningOpen(true);
    }
  };

  const handleTaskTrigger = (data: TaskEventData) => {
    playSound(data.type);
    setTaskData(data);
  };

  const handleTaskAccept = () => {
    if (!taskData) return;
    playSound('accept');
    setTaskData(null);
    resolveTask(taskData, 'accept');
  };

  const handleTaskReject = () => {
    if (!taskData) return;
    playSound('reject');
    setTaskData(null);
    resolveTask(taskData, 'reject');
  };

  const handleWin = (id: number) => {
    playSound('win');
    setWinnerId(id);
  };

  const handleBackFromGame = () => {
    setIsLeaveConfirmOpen(true);
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand-lockup" href="#home" onClick={e => { e.preventDefault(); switchView('home'); }}>
          <div className="brand-mark"><Heart size={21} fill="currentColor" /></div>
          <div><div className="brand-name">今晚玩点<span>新的</span></div><div className="brand-caption">A LITTLE GAME FOR TWO</div></div>
        </a>
        <div className="header-center"><Sparkles size={15} /> 把普通的一晚，玩得特别一点</div>
      </header>

      <main className="site-main">
          <div
            className={`absolute inset-0 flex flex-col transition-all duration-500 ease-in-out ${
              state.view === 'home'
                ? 'translate-x-0 opacity-100'
                : 'opacity-0 pointer-events-none -translate-x-full'
            }`}
          >
            <HomeView
              players={state.players}
              themes={state.themes}
              onSelectTheme={handleSelectTheme}
              onAvatarUpload={handleAvatarUpload}
              onStartGame={handleStartGame}
            />
          </div>

          <div
            className={`absolute inset-0 flex flex-col min-h-0 px-6 pt-4 transition-all duration-500 ease-in-out ${
              state.view === 'themes'
                ? 'translate-x-0 opacity-100'
                : 'opacity-0 pointer-events-none translate-x-full'
            }`}
          >
            <ThemesView
              themes={state.themes}
              onCreateTheme={() => setIsCreateThemeModalOpen(true)}
              onEditTheme={themeId => setEditingThemeId(themeId)}
              onDeleteTheme={themeId => setDeletingThemeId(themeId)}
            />
          </div>
      </main>

      <BottomNav activeView={state.view} onNavigate={switchView} />

      <ThemeSelectorModal
        isOpen={isThemeModalOpen}
        themes={selectableThemes}
        selectedThemeId={selectedPlayer?.themeId || null}
        onSelect={handleThemeSelect}
        onClose={() => setIsThemeModalOpen(false)}
      />

      <TaskCardModal
        isOpen={!!taskData}
        taskData={taskData}
        onReveal={() => playSound('reveal')}
        onAccept={handleTaskAccept}
        onReject={handleTaskReject}
      />

      <WinModal
        isOpen={winnerId !== null}
        winnerName={winnerId !== null ? state.players[winnerId].name : ''}
        onRestart={() => {
          resetGame();
          setWinnerId(null);
        }}
      />

      <NoticeModal
        isOpen={isStartWarningOpen}
        title="还没选好主题"
        message="请先为双方各选一个有任务卡的主题，再开始这局。"
        primaryLabel="知道了"
        onConfirm={() => setIsStartWarningOpen(false)}
        onCancel={() => setIsStartWarningOpen(false)}
      />

      <NoticeModal
        isOpen={isLeaveConfirmOpen}
        title="离开这局吗？"
        message="离开后本局进度会重置，头像和主题库会保留。"
        primaryLabel="离开游戏"
        cancelLabel="继续玩"
        onConfirm={() => {
          setIsLeaveConfirmOpen(false);
          resetGame();
          switchView('home');
        }}
        onCancel={() => setIsLeaveConfirmOpen(false)}
      />

      <NoticeModal
        isOpen={!!deletingThemeId}
        title="删除这个主题？"
        message={(() => {
          const theme = state.themes.find(item => item.id === deletingThemeId);
          if (!theme) return '删除后主题和其中的任务卡都会移出主题库。';
          const selectedCount = state.players.filter(player => player.themeId === theme.id).length;
          return `「${theme.name}」和其中 ${theme.tasks.length} 条任务卡将被删除。${selectedCount ? `已有 ${selectedCount} 位玩家选择了它，删除后需要重新选主题。` : ''}`;
        })()}
        primaryLabel="删除主题"
        cancelLabel="保留主题"
        onConfirm={() => {
          if (deletingThemeId) deleteTheme(deletingThemeId);
          setDeletingThemeId(null);
        }}
        onCancel={() => setDeletingThemeId(null)}
      />

      <ThemeCreateModal
        isOpen={isCreateThemeModalOpen}
        onClose={() => setIsCreateThemeModalOpen(false)}
        onCreate={input => {
          const id = createTheme(input);
          setIsCreateThemeModalOpen(false);
          if (id) setEditingThemeId(id);
        }}
      />

      <ThemeEditorModal
        isOpen={!!editingThemeId}
        theme={editingThemeId ? state.themes.find(t => t.id === editingThemeId) || null : null}
        onClose={() => {
          setEditingThemeId(null);
          setAiImportThemeId(null);
        }}
        onSaveMeta={(themeId, patch) => updateThemeMeta(themeId, patch)}
        onAddTask={(themeId, taskText) => addThemeTask(themeId, taskText)}
        onUpdateTask={(themeId, index, taskText) => updateThemeTask(themeId, index, taskText)}
        onRemoveTask={(themeId, index) => removeThemeTask(themeId, index)}
        onOpenAiImport={themeId => setAiImportThemeId(themeId)}
      />

      <AiImportModal
        isOpen={!!aiImportThemeId}
        themeName={aiImportThemeId ? state.themes.find(t => t.id === aiImportThemeId)?.name || '' : ''}
        onClose={() => setAiImportThemeId(null)}
        onImport={(tasks, mode) => {
          if (!aiImportThemeId) return;
          importThemeTasks(aiImportThemeId, tasks, mode);
        }}
      />

      {state.view === 'game' && (
        <GameView
          players={state.players}
          boardMap={state.boardMap}
          pathCoords={state.pathCoords}
          currentTurn={state.turn}
          turnCount={state.turnCount}
          isRolling={state.isRolling}
          onMoveTo={movePlayerTo}
          onCheckTile={checkTile}
          onEndTurn={endTurn}
          onSetRolling={setIsRolling}
          onWin={handleWin}
          onTaskTrigger={handleTaskTrigger}
          soundEnabled={soundEnabled}
          soundVolume={soundVolume}
          onToggleSound={toggleSound}
          onSetSoundVolume={setSoundVolume}
          onPlaySound={playSound}
          onBack={handleBackFromGame}
        />
      )}
    </div>
  );
}

export default App;
