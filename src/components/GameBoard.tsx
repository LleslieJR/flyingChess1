import { TileType, PathCoord, Player } from '../types';
import { ArrowRight, Heart, Sparkles, Bomb, User, UserRound } from 'lucide-react';
import { Dice } from './Dice';
import { BOARD_GRID_SIZE } from '../utils/gameLogic';

interface GameBoardProps {
  boardMap: TileType[];
  pathCoords: PathCoord[];
  players: Player[];
  currentTurn: number;
  onRoll: () => void;
}

export function GameBoard({ boardMap, pathCoords, players, currentTurn, onRoll }: GameBoardProps) {
  const routeLine = pathCoords.map((coord, index) => `${index === 0 ? 'M' : 'L'} ${(coord.c + 0.5) * 100} ${(coord.r + 0.5) * 100}`).join(' ');
  const renderTile = (coord: PathCoord, idx: number) => {
    const type = boardMap[idx];
    const isStart = idx === 0;
    const isEnd = idx === pathCoords.length - 1;
    const nextCoord = pathCoords[idx + 1];
    const directionAngle = nextCoord
      ? Math.atan2(nextCoord.r - coord.r, nextCoord.c - coord.c) * 180 / Math.PI
      : 0;
    let className = 'heart-track-cell relative rounded-[9px] flex items-center justify-center transition-colors duration-300';

    if (isStart) className += ' heart-start-cell';
    else if (isEnd) className += ' heart-end-cell';
    else if (type === 'lucky') className += ' heart-lucky-cell';
    else if (type === 'trap') className += ' heart-trap-cell';
    else className += ' heart-blank-cell';

    return (
      <div key={`${coord.r}-${coord.c}`} className={className} style={{ gridRow: coord.r + 1, gridColumn: coord.c + 1 }}>
        {isStart && <span className="heart-start-label">START</span>}
        {isEnd && (
          <button type="button" className="heart-dice-button" onClick={onRoll} aria-label="掷骰子">
            <Dice isRolling={false} result={null} size={50} />
          </button>
        )}
        {!isStart && !isEnd && idx % 3 === 0 && (
          <span className="heart-route-direction" aria-hidden="true" style={{ transform: `rotate(${directionAngle}deg)` }}>
            <ArrowRight size={9} strokeWidth={2.5} />
          </span>
        )}
        {!isStart && !isEnd && type === 'lucky' && <Sparkles className="text-[#ef7058]" size={13} fill="currentColor" />}
        {!isStart && !isEnd && type === 'trap' && <Bomb className="text-[#9778bd]" size={13} />}
        {!isStart && !isEnd && type === 'blank' && <span className="heart-safe-dot" />}
      </div>
    );
  };

  return (
    <div className="heart-game-board w-full aspect-square relative" style={{ maxWidth: 'min(84vh, 820px)' }}>
      <svg className="heart-route-line absolute inset-0 w-full h-full" viewBox="0 0 1500 1500" aria-hidden="true"><path d={routeLine} /></svg>
      <div className="heart-center-note"><Heart size={16} fill="currentColor" /><strong>DUO</strong><small>一路同心</small></div>
      <div className="absolute inset-0 grid heart-track-grid" style={{ gridTemplateColumns: `repeat(${BOARD_GRID_SIZE}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${BOARD_GRID_SIZE}, minmax(0, 1fr))` }}>
        {pathCoords.map((coord, idx) => renderTile(coord, idx))}
      </div>
      <div className="absolute inset-0 pointer-events-none">
        {players.map(player => {
          const coord = pathCoords[player.step];
          const playersOnSameTile = players.filter(p => p.step === player.step);
          const isOverlapping = playersOnSameTile.length > 1;
          const indexOnTile = playersOnSameTile.findIndex(p => p.id === player.id);
          const translate = isOverlapping ? (indexOnTile === 0 ? 'translate(-18%, -18%)' : 'translate(18%, 18%)') : 'translate(0, 0)';
          const isActive = player.id === currentTurn;

          return (
            <div key={player.id} className="absolute flex items-center justify-center transition-all duration-500 ease-in-out z-20" style={{ top: `${(coord.r / BOARD_GRID_SIZE) * 100}%`, left: `${(coord.c / BOARD_GRID_SIZE) * 100}%`, width: `${100 / BOARD_GRID_SIZE}%`, height: `${100 / BOARD_GRID_SIZE}%` }}>
              <div className={`relative flex items-center justify-center w-[86%] h-[86%] rounded-full shadow-lg transition-transform duration-300 ${isActive ? 'avatar-pulse' : ''}`} style={{ backgroundColor: player.color, transform: translate, border: '3px solid white' }}>
                {player.avatarDataUrl ? <img className="h-full w-full rounded-full object-cover" src={player.avatarDataUrl} alt={`${player.name}头像`} /> : player.id === 0 ? <User className="text-white w-5 h-5" /> : <UserRound className="text-white w-5 h-5" />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
