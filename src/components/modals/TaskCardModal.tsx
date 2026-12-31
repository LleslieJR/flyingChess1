import { useState, useEffect } from 'react';
import { TaskEventData } from '../../types';
import { Heart, Lock, HandshakeIcon } from 'lucide-react';

interface TaskCardModalProps {
  isOpen: boolean;
  taskData: TaskEventData | null;
  onReveal: () => void;
  onAccept: () => void;
  onReject: () => void;
}

const iconMap: Record<string, React.ReactNode> = {
  favorite: <Heart size={40} fill="currentColor" />,
  lock: <Lock size={40} />,
  handshake: <HandshakeIcon size={40} />
};

export function TaskCardModal({ isOpen, taskData, onReveal, onAccept, onReject }: TaskCardModalProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsFlipped(false);
    }
  }, [isOpen]);

  if (!isOpen || !taskData) return null;

  const rejectLabel = '拒绝（退回上个空白格）';
  const executorLabel = taskData.executorPlayerId === 0 ? '男方' : '女方';
  const executorClassName = taskData.executorPlayerId === 0 ? 'task-executor-male' : 'task-executor-female';

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center px-6 task-modal">
      <div className="absolute inset-0 task-modal-backdrop" />

      <div className="relative w-full max-w-sm h-[460px] perspective-1000 task-card-scene">
        <div className={`flip-card-inner ${isFlipped ? 'flipped' : ''}`}>
          <div
            className="flip-card-front task-card-face task-card-front p-7 flex flex-col items-center justify-center cursor-pointer"
            onClick={() => {
              onReveal();
              setIsFlipped(true);
            }}
          >
            <div className="task-card-kicker">A LITTLE SURPRISE</div>
            <div className="task-icon-bubble">
              <div className={taskData.color}>
                {iconMap[taskData.icon] || iconMap.favorite}
              </div>
            </div>
            <h3 className="task-card-title">{taskData.title}</h3>
            <p className="task-card-hint">
              点一下，翻开今晚的挑战
            </p>
           
          </div>

          <div className="flip-card-back task-card-face task-card-back p-6">
            <div className="flex-1 flex flex-col items-center justify-center w-full">
              <div className={`task-back-icon ${taskData.color}`}>
                {iconMap[taskData.icon] || iconMap.favorite}
              </div>
              <h3 className="task-back-title">{taskData.title}</h3>
              <div className="task-back-meta">
                <div>{taskData.subtitle}</div>
                <div>
                  由 <span className={executorClassName}>{executorLabel}</span> 执行
                </div>
              </div>

              <div className="task-copy-box">
                <p>
                  {taskData.task}
                </p>
              </div>
            </div>

            <div className="w-full flex gap-3 mt-auto">
              <button
                className="task-reject flex-1 h-12 rounded-full font-bold text-sm ios-btn"
                onClick={onReject}
              >
                {rejectLabel}
              </button>
              <button
                className="task-accept flex-1 h-12 rounded-full font-bold text-sm ios-btn"
                onClick={onAccept}
              >
                接受任务
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
