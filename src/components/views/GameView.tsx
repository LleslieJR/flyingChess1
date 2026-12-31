import { useState, useCallback } from 'react';
import { Player, PathCoord, TileType, TaskEventData } from '../../types';
import type { GameSound } from '../../hooks/useGameSounds';
import { GameBoard } from '../GameBoard';
import { Dice } from '../Dice';
import { calculateNewPosition, rollDice } from '../../utils/gameLogic';
import { User, UserRound, ArrowLeft, Sparkles, Volume2, VolumeX, SlidersHorizontal } from 'lucide-react';

interface GameViewProps {
  players: Player[];
  boardMap: TileType[];
  pathCoords: PathCoord[];
  currentTurn: number;
  turnCount: number;
  isRolling: boolean;
  onMoveTo: (step: number) => void;
  onCheckTile: (landingStep: number) => TaskEventData | 'win' | null;
  onEndTurn: () => void;
  onSetRolling: (rolling: boolean) => void;
  onWin: (winnerId: number) => void;
  onTaskTrigger: (data: TaskEventData) => void;
  soundEnabled: boolean;
  soundVolume: number;
  onToggleSound: () => void;
  onSetSoundVolume: (volume: number) => void;
  onPlaySound: (sound: GameSound) => void;
  onBack: () => void;
}

export function GameView({
  players,
  boardMap,
  pathCoords,
  currentTurn,
  turnCount,
  isRolling,
  onMoveTo,
  onCheckTile,
  onEndTurn,
  onSetRolling,
  onWin,
  onTaskTrigger,
  soundEnabled,
  soundVolume,
  onToggleSound,
  onSetSoundVolume,
  onPlaySound,
  onBack
}: GameViewProps) {
  const [diceResult, setDiceResult] = useState<number | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [isDicePopupOpen, setIsDicePopupOpen] = useState(false);
  const [isDicePopupClosing, setIsDicePopupClosing] = useState(false);
  const [isVolumeOpen, setIsVolumeOpen] = useState(false);

  const handleRoll = useCallback(() => {
    if (isRolling || isMoving || diceResult) return;

    onPlaySound('dice');
    setIsDicePopupOpen(true);
    onSetRolling(true);
    const result = rollDice();

    if (navigator.vibrate) {
      navigator.vibrate(20);
    }

    setTimeout(() => {
      setDiceResult(result);
      onSetRolling(false);
    }, 2000);
  }, [isRolling, isMoving, diceResult, onPlaySound, onSetRolling]);

  const handleRollComplete = useCallback(() => {
    if (diceResult) {
      setIsDicePopupClosing(true);
      window.setTimeout(() => {
        setIsDicePopupOpen(false);
        setIsDicePopupClosing(false);
      }, 180);
      const landingStep = calculateNewPosition(players[currentTurn].step, diceResult);
      const startStep = players[currentTurn].step;
      const movementPath = Array.from(
        { length: diceResult },
        (_, index) => calculateNewPosition(startStep, index + 1)
      );
      setIsMoving(true);

      const moveDelayMs = 220;
      let movedSteps = 0;

      const stepOnce = () => {
        onPlaySound('step');
        onMoveTo(movementPath[movedSteps]);
        movedSteps += 1;

        if (movedSteps < diceResult) {
          setTimeout(stepOnce, moveDelayMs);
          return;
        }

        setTimeout(() => {
          const tileCheck = onCheckTile(landingStep);

          if (tileCheck === 'win') {
            onWin(currentTurn);
          } else if (tileCheck) {
            onTaskTrigger(tileCheck);
          } else {
            onEndTurn();
          }

          setDiceResult(null);
          setIsMoving(false);
        }, moveDelayMs);
      };

      setTimeout(stepOnce, moveDelayMs);
    }
  }, [diceResult, players, currentTurn, onMoveTo, onCheckTile, onWin, onTaskTrigger, onEndTurn, onPlaySound]);

  const activePlayer = players[currentTurn];
  return (
    <div className="fixed inset-0 z-50 game-screen flex flex-col">
      <div className="relative z-10 flex flex-col h-full game-frame mx-auto w-full">
        <header className="pt-12 pb-2 px-4 flex items-center gap-4 shrink-0">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center ios-btn border border-white/5"
          >
            <ArrowLeft className="text-white" size={20} />
          </button>
          <div className="flex-1 flex justify-center">
            <div className="game-turn-center">
            <div className="turn-pill">
              <div
                className={`turn-player turn-player-blue ${
                  currentTurn === 0
                    ? 'is-active'
                    : ''
                }`}
              >
                {players[0].avatarDataUrl ? <img className="h-5 w-5 rounded-full object-cover border border-white/70" src={players[0].avatarDataUrl} alt={`${players[0].name}头像`} /> : <User size={14} />}
                <span className="text-xs font-bold">{players[0].name}</span>
              </div>
              <div className="turn-count text-[10px] font-bold text-gray-500 uppercase tracking-widest px-2">
                Turn {turnCount}
              </div>
              <div
                className={`turn-player turn-player-pink ${
                  currentTurn === 1
                    ? 'is-active'
                    : ''
                }`}
              >
                <span className="text-xs font-bold">{players[1].name}</span>
                {players[1].avatarDataUrl ? <img className="h-5 w-5 rounded-full object-cover border border-white/70" src={players[1].avatarDataUrl} alt={`${players[1].name}头像`} /> : <UserRound size={14} />}
              </div>
            </div>
            <div className="game-turn-context">
              <span className="game-context-avatar" style={{ backgroundColor: `${activePlayer.color}22`, color: activePlayer.color }}>
                {activePlayer.avatarDataUrl ? <img src={activePlayer.avatarDataUrl} alt="" /> : currentTurn === 0 ? <User size={14} /> : <UserRound size={14} />}
              </span>
              <span className="game-context-player"><small>轮到</small><b>{activePlayer.name}</b></span>
              <span className="game-context-divider" />
              <span className="game-context-action">点击终点骰子掷骰</span>
            </div>
            </div>
          </div>
          <div className="game-audio-controls">
            <button
              type="button"
              className={`game-sound-toggle ${soundEnabled && soundVolume > 0 ? 'is-enabled' : ''}`}
              onClick={onToggleSound}
              aria-label={soundEnabled && soundVolume > 0 ? '关闭音效' : '开启音效'}
              aria-pressed={soundEnabled && soundVolume > 0}
              title={soundEnabled && soundVolume > 0 ? '关闭音效' : '开启音效'}
            >
              {soundEnabled && soundVolume > 0 ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            <button
              type="button"
              className={`game-volume-button ${isVolumeOpen ? 'is-open' : ''}`}
              onClick={() => setIsVolumeOpen(open => !open)}
              aria-label="调节音效音量"
              aria-expanded={isVolumeOpen}
              title="调节音效音量"
            >
              <SlidersHorizontal size={16} />
            </button>
            {isVolumeOpen && (
              <div className="game-volume-popover" role="group" aria-label="音效音量设置">
                <div className="game-volume-heading"><span>音效音量</span><b>{soundVolume}%</b></div>
                <input
                  className="game-volume-range"
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={soundVolume}
                  onChange={event => onSetSoundVolume(Number(event.target.value))}
                  aria-label="音效音量"
                />
                <div className="game-volume-ends"><span>轻柔</span><span>明亮</span></div>
              </div>
            )}
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center px-4 game-board-wrap">
          <GameBoard
            boardMap={boardMap}
            pathCoords={pathCoords}
            players={players}
            currentTurn={currentTurn}
            onRoll={handleRoll}
          />
        </div>
      </div>

      {isDicePopupOpen && (
        <div className={`dice-roll-overlay ${isDicePopupClosing ? 'is-closing' : ''}`} role="status" aria-live="polite" aria-label="3D骰子正在掷出">
          <div className="dice-roll-card">
            <div className="dice-roll-eyebrow"><Sparkles size={13} /> HEART DICE</div>
            <div className={`dice-roll-stage ${isRolling ? 'is-rolling' : ''}`}>
              <Dice isRolling={isRolling} result={diceResult} onRollComplete={handleRollComplete} size={96} />
            </div>
            <h2>{isRolling ? '正在摇出下一步' : diceResult ? `摇到了 ${diceResult} 点` : '好运即将揭晓'}</h2>
            <p>棋子会沿着爱心棋道前进</p>
          </div>
        </div>
      )}
    </div>
  );
}
