export const TYPES = [
  { name: '橘猫', role: '连击', color: '#e9a453', damage: 13, rate: 0.68, desc: '稳定的单体输出' },
  { name: '蓝猫', role: '减速', color: '#86b4db', damage: 8, rate: 0.8, desc: '命中后使敌人减速' },
  { name: '黑猫', role: '穿透', color: '#82769c', damage: 12, rate: 1, desc: '连带攻击同路下一只敌人' },
  { name: '奶牛猫', role: '群攻', color: '#eee1cd', damage: 10, rate: 0.95, desc: '伤害附近及相邻路线的敌人' },
  { name: '布偶猫', role: '助攻', color: '#dfa9b2', damage: 7, rate: 0.75, desc: '上下左右相邻队友攻击力 +25%' },
] as const;

export const STAGES = [
  { name: '风铃草原', hp: 1.2, speed: 1, color: '#b7d9a1' },
  { name: '月光花园', hp: 1.5, speed: 1.08, color: '#a4c7b8' },
  { name: '星星山谷', hp: 1.9, speed: 1.16, color: '#a9c1d9' },
] as const;

export const RULES = {
  maxTier: 3, maxWave: 10, summonCost: 20, coins: 85, hearts: 10,
  fieldSize: 6, benchSize: 8, lanes: 3, step: 0.05,
  sellBase: 8, tierDamage: 1.85, adjacentBuff: 0.25,
  slowDuration: 1.3, slowSpeed: 0.52, pierceDamage: 0.65,
  splashDamage: 0.55, splashRange: 0.15, attackThreshold: [0.08, 0.25],
  wave: {
    baseCount: 6, countIncrement: 2, bossEvery: 5, toughEvery: 5,
    baseHp: 23, hpIncrement: 6, bossHp: 3.6, toughHp: 1.45,
    baseSpeed: 0.077, speedIncrement: 0.002, toughSpeed: 0.82,
    lateFrom: 7, interval: 0.72, lateInterval: 0.52,
  },
  reward: { kill: 3, boss: 12, wave: 18, waveIncrement: 3, prep: 20, reviveHearts: 5 },
} as const;

export const waveReward = (wave: number) => RULES.reward.wave + wave * RULES.reward.waveIncrement;
