// 气动邮管：站点之间快速移动
import { say, ask, sfx } from '../../game/script.js';
export const STOPS = { village: ['灯芯村', 'U'], mine: ['沉水矿道', 'U'], factory: ['齿轮工厂', 'U'], crater: ['星坑', 'U'] };
export function* ride(g, here) {
  if (!g.flag('t_' + here)) g.set('t_' + here); const list = Object.keys(STOPS).filter((k) => k !== here && g.flag('t_' + k)); if (!list.length) { yield* say(g, null, '气动邮管呼呼地响着。\n{g}（还没有别的站点接通。）{/}'); return; }
  const k = yield* ask(g, '{y}气动邮管{/}\n要把自己寄到哪里？', [...list.map((x) => STOPS[x][0]), '算了']); if (k >= list.length) return; const p = g.p; sfx('boost'); p.inv = 0; for (let i = 0; i < 16; i++) { p.y -= 2; g.fx.smoke(p.cx, p.y + 14, 1); yield 1; } p.hidden = true; sfx('dash'); yield* g.travel(list[k], STOPS[list[k]][1]); p.hidden = false; g.fx.smoke(g.p.cx, g.p.cy, 8, 1.4); sfx('pop');
}
