import { CSSProperties, useEffect, useRef } from 'react';

interface DiceProps {
  isRolling: boolean;
  result: number | null;
  onRollComplete?: () => void;
  size?: number;
}

const ROTATIONS: Record<number, string> = {
  1: 'rotateX(0) rotateY(0)',
  2: 'rotateX(-90deg)',
  3: 'rotateY(-90deg)',
  4: 'rotateY(90deg)',
  5: 'rotateX(90deg)',
  6: 'rotateY(180deg)'
};

export function Dice({ isRolling, result, onRollComplete, size = 80 }: DiceProps) {
  const cubeRef = useRef<HTMLDivElement>(null);
  const onRollCompleteRef = useRef(onRollComplete);

  useEffect(() => {
    onRollCompleteRef.current = onRollComplete;
  }, [onRollComplete]);

  useEffect(() => {
    if (isRolling && cubeRef.current) {
      cubeRef.current.style.transform = `translateZ(${-size / 2}px)`;
    } else if (!isRolling && result && cubeRef.current) {
      cubeRef.current.style.transform = `translateZ(${-size / 2}px) ${ROTATIONS[result]}`;

      const timer = setTimeout(() => {
        onRollCompleteRef.current?.();
      }, 600);

      return () => clearTimeout(timer);
    }
  }, [isRolling, result, size]);

  const dimensions = {
    '--dice-size': `${size}px`,
    '--dice-half': `${size / 2}px`,
    '--dice-neg-half': `${-size / 2}px`
  } as CSSProperties;

  return (
    <div className="scene dice-scene cursor-pointer" style={dimensions}>
      <div
        ref={cubeRef}
        className={`cube ${isRolling ? 'rolling' : ''}`}
        style={{ transform: `translateZ(${-size / 2}px)` }}
      >
        <div className="cube__face cube__face--front f1" style={{ transform: `rotateY(0deg) translateZ(${size / 2}px)` }}>
          <div className="dot"></div>
        </div>
        <div className="cube__face cube__face--top face-grid f2" style={{ transform: `rotateX(90deg) translateZ(${size / 2}px)` }}>
          <div className="dot"></div>
          <div className="dot"></div>
        </div>
        <div className="cube__face cube__face--right face-grid f3" style={{ transform: `rotateY(90deg) translateZ(${size / 2}px)` }}>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
        </div>
        <div className="cube__face cube__face--left face-grid f4" style={{ transform: `rotateY(-90deg) translateZ(${size / 2}px)` }}>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
        </div>
        <div className="cube__face cube__face--bottom face-grid f5" style={{ transform: `rotateX(-90deg) translateZ(${size / 2}px)` }}>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
        </div>
        <div className="cube__face cube__face--back face-grid f6" style={{ transform: `rotateY(180deg) translateZ(${size / 2}px)` }}>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
          <div className="dot"></div>
        </div>
      </div>
    </div>
  );
}
