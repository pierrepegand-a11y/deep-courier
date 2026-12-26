export const WEAPONS = [
  { id: 'stamp', name: '邮戳枪', gun: 0, xp: [12, 24, 24], desc: '邮差的标配。打出去的每一发，都盖着今天的日期。' },
  { id: 'parcel', name: '弹跳包裹', gun: 1, xp: [16, 30, 24], desc: '包得太扎实的包裹。会沿着地面一路蹦下去。' },
  { id: 'plane', name: '纸飞机', gun: 2, xp: [18, 34, 30], desc: '折好以后，会自己去找收件人。' },
  { id: 'rocket', name: '加急火箭', gun: 3, xp: [14, 28, 20], ammo: 6, desc: '最快的投递方式，也是最响的。需要弹药，能炸开钢箱。' },
  { id: 'wax', name: '火漆喷枪', gun: 4, xp: [30, 50, 50], ammo: 100, regen: true, desc: '用来封信的火漆，温度略高。满级时朝下喷，人会飞起来。' },
];
export const ITEMS = {
  letter0: { name: '寄往井底的信', icon: 'letter', desc: '“井底　守灯人　收”。在死信柜里躺了三十年。信必达。' },
  map: { name: '邮路图', icon: 'mapitem', desc: '走过的地方会自动画上去。按 M 查看。' },
  boots: { name: '蒸汽邮包', icon: 'booster', desc: '铆叔的手艺。在空中再按一次跳跃，并按住不放，就能喷气上升。' },
  tank: { name: '潜水气瓶', icon: 'tank', desc: '有了它，在水下想待多久就待多久。' },
  gatekey: { name: '闸门钥匙', icon: 'key', desc: '通往沉水矿道的铁闸门，用它打开。' },
  pass: { name: '旧工牌', icon: 'key', desc: '“工号 0001　林鹊”。照片已经褪色了。' },
  l1: { name: '死信：给老烛', icon: 'letter', dead: true, desc: '收件人：灯芯村　老烛' },
  l2: { name: '死信：给阿蔓', icon: 'letter', dead: true, desc: '收件人：灯芯村茶馆　阿蔓' },
  l3: { name: '死信：给铆叔', icon: 'letter', dead: true, desc: '收件人：矿务局机修组　铆钉（外号）' },
  l4: { name: '死信：给阿闪', icon: 'letter', dead: true, desc: '收件人：极速达快运　阿闪' },
  l5: { name: '死信：给挖井的人', icon: 'letter', dead: true, desc: '收件人：井底　所有挖井的人' },
};
