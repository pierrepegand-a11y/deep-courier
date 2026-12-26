// 地图字符 ↔ 图块类型
export const T = { AIR: 0, ROCK: 1, S1: 2, S2: 3, S3: 4, S4: 5, PLAT: 6, SPIKE: 7, BREAK: 8, HARD: 9, METAL: 10, CONVL: 11, CONVR: 12, SPIKED: 13, WOOD: 14, INVIS: 15 };
export const CHAR = { '#': T.ROCK, 1: T.S1, 2: T.S2, 3: T.S3, 4: T.S4, '=': T.PLAT, '^': T.SPIKE, '*': T.BREAK, '%': T.HARD, B: T.METAL, '<': T.CONVL, '>': T.CONVR, V: T.SPIKED, H: T.WOOD, '!': T.INVIS };
export const FULL = new Set([T.ROCK, T.BREAK, T.HARD, T.METAL, T.CONVL, T.CONVR, T.WOOD, T.INVIS]);
export const isSlope = (t) => t >= T.S1 && t <= T.S4;
// 斜坡在 x(0..15) 处的地面高度（自图块底部算起）
export function slopeH(t, x) {
  switch (t) {
    case T.S1: return x / 2;
    case T.S2: return 8 + x / 2;
    case T.S3: return 16 - x / 2;
    case T.S4: return 8 - x / 2;
    default: return 0;
  }
}
