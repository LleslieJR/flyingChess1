import { Player, Theme } from '../../types';
import { ArrowUpRight, Camera, Check, ChevronRight, Dice5, Heart, Plane, Sparkles, Trophy, User, UserRound } from 'lucide-react';
import { BOARD_GRID_SIZE, generateHeartPath } from '../../utils/gameLogic';

interface HomeViewProps {
  players: Player[];
  themes: Theme[];
  onSelectTheme: (playerId: number) => void;
  onAvatarUpload: (playerId: number, file: File) => void;
  onStartGame: () => void;
}

const heartPath = generateHeartPath();

export function HomeView({ players, themes, onSelectTheme, onAvatarUpload, onStartGame }: HomeViewProps) {
  return (
    <div className="home-layout">
      <section className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> DATE NIGHT, GAME NIGHT</div>
        <h2>把今晚，<br /><em>走成一段旅程。</em></h2>
        <p>掷一颗骰子，选一条路线。下一格会发生什么，留给你们一起揭晓。</p>
        <div className="hero-meta"><span><Heart size={15} fill="currentColor" /> 两个人的专属棋局</span><span className="meta-divider" /><span>准备好就出发</span></div>
      </section>

      <section className="board-stage" aria-label="飞行棋棋盘预览">
        <div className="board-note note-top"><Sparkles size={14} /> LUCKY MOMENTS</div>
        <div className="board-shadow">
          <div className="home-heart-board">
            {heartPath.map((coord, idx) => (
              <div key={idx} className={`home-heart-cell ${idx === 0 ? 'home-heart-start' : idx === heartPath.length - 1 ? 'home-heart-end' : idx % 5 === 0 ? 'home-heart-blank' : idx % 2 ? 'home-heart-lucky' : 'home-heart-trap'}`} style={{ gridRow: coord.r + 1, gridColumn: coord.c + 1 }}>
                {idx === 0 ? <Plane size={12} fill="currentColor" /> : idx === heartPath.length - 1 ? <Trophy size={13} /> : idx % 5 === 0 ? <span className="heart-safe-dot" /> : idx % 2 ? <Sparkles size={10} /> : <Heart size={9} fill="currentColor" />}
              </div>
            ))}
            {players.slice(0, 2).map((player, idx) => {
              const coord = heartPath[idx === 0 ? 0 : 2];
              return <div key={player.id} className={`player-pin ${idx === 0 ? 'pin-one' : 'pin-two'}`} style={{ top: `${((coord.r + .5) / BOARD_GRID_SIZE) * 100}%`, left: `${((coord.c + .5) / BOARD_GRID_SIZE) * 100}%` }}>{player.avatarDataUrl ? <img src={player.avatarDataUrl} alt={`${player.name}头像`} /> : idx === 0 ? <User size={14} /> : <UserRound size={14} />}</div>;
            })}
          </div>
        </div>
        <div className="board-note note-bottom"><span className="mini-dice"><Dice5 size={16} /></span> 48 格 · 无限种今晚</div>
      </section>

      <aside className="setup-panel">
        <div className="panel-heading"><div><div className="eyebrow">FIRST, PICK YOUR VIBE</div><h3>选好主题，开始玩</h3></div><span className="step-count">01 <i>/ 02</i></span></div>
        <div className="player-list">
          {players.map((player, idx) => {
            const theme = themes.find(t => t.id === player.themeId);
            const male = idx === 0;
            return <div key={player.id} role="button" tabIndex={0} className={`player-card ${male ? 'player-coral' : 'player-lime'}`} onClick={() => onSelectTheme(player.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectTheme(player.id); } }}>
              <label className="player-avatar-upload" style={{ backgroundColor: player.color }} title="上传玩家头像" onClick={event => event.stopPropagation()}>
                {player.avatarDataUrl ? <img src={player.avatarDataUrl} alt={`${player.name}头像`} /> : (male ? <User size={21} /> : <UserRound size={21} />)}
                <span className="avatar-camera"><Camera size={11} /></span>
                <input type="file" accept="image/*" aria-label={`上传${player.name}头像`} onClick={event => event.stopPropagation()} onChange={event => { const file = event.currentTarget.files?.[0]; if (file) onAvatarUpload(player.id, file); event.currentTarget.value = ''; }} />
              </label>
              <div className="player-info"><span className="player-role">{male ? 'PLAYER ONE' : 'PLAYER TWO'}</span><b>{player.name}</b><small>{theme?.name || '挑一个任务主题'}</small></div>
              <div className="select-arrow"><ChevronRight size={18} /></div>
            </div>;
          })}
        </div>
        <div className="ready-line"><span className="ready-icon"><Check size={14} /></span> 你们的棋子已经就位</div>
        <button className="start-button" onClick={onStartGame}><span>开始这局</span><ArrowUpRight size={19} /></button>
        <div className="panel-foot">掷骰子 · 走棋 · 把平凡夜晚变成回忆 <span>✳</span></div>
      </aside>
    </div>
  );
}
