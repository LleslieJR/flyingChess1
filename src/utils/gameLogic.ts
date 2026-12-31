import { TileType, PathCoord } from '../types';

const TILES_COUNT = 49;
export const BOARD_GRID_SIZE = 15;

export function generateHeartPath(): PathCoord[] {
  const coordinates: Array<[number, number]> = [
    // Start at the cleft, loop around both rounded lobes and meet at the tip.
    [2, 7], [1, 8], [0, 8], [0, 9], [0, 10], [0, 11], [1, 12], [2, 13], [3, 14], [4, 14],
    [5, 13], [6, 12], [7, 11], [8, 10], [9, 9], [10, 8], [11, 8], [12, 8], [13, 7], [14, 7],
    [13, 6], [12, 6], [11, 6], [10, 6], [9, 5], [8, 4], [7, 3], [6, 2], [5, 1], [4, 0],
    [3, 0], [2, 1], [1, 2], [0, 3], [0, 4], [0, 5], [1, 5], [2, 6],
    // Curl back through the middle so the finish and 3D die sit at the heart.
    [3, 5], [4, 5], [5, 6], [6, 7], [7, 8], [8, 8], [9, 7], [10, 7], [9, 6], [8, 6], [7, 7]
  ];
  return coordinates.map(([r, c]) => ({ r, c }));
}

export function generateBoardMap(): TileType[] {
  const boardMap: TileType[] = new Array(TILES_COUNT).fill('blank');

  // Blank tiles may appear on alternating spaces only, so players always
  // encounter a task tile between two empty spaces (including start/end).
  const blankCandidates = Array.from({ length: 23 }, (_, index) => (index + 1) * 2);
  shuffle(blankCandidates);
  const blankIndices = new Set(blankCandidates.slice(0, 9));
  const taskTiles: TileType[] = [
    ...Array<TileType>(19).fill('lucky'),
    ...Array<TileType>(19).fill('trap')
  ];
  shuffle(taskTiles);

  let taskIndex = 0;
  for (let index = 1; index < TILES_COUNT - 1; index++) {
    if (!blankIndices.has(index)) boardMap[index] = taskTiles[taskIndex++];
  }

  return boardMap;
}

function shuffle<T>(items: T[]) {
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
}

export function calculateNewPosition(current: number, steps: number): number {
  let target = current + steps;

  if (target >= 48) {
    target = 48 - (target - 48);
  }

  return target;
}

export function rollDice(): number {
  return Math.floor(Math.random() * 6) + 1;
}
