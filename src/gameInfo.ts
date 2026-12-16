export interface GameInfoConfig {
  readonly name: string;
  readonly description: string;
  readonly developer: string;
  readonly gitUrl: string;
}

/**
 * 独立的游戏基础信息配置对象。
 * 仅用于关于游戏页面。
 */
export const GAME_INFO: GameInfoConfig = {
  name: '仓鼠地下王国',
  description: '带领仓鼠挖掘地道、修建房间，在地下种出第一朵向日葵。',
  developer: '向日葵 × 黎明 × 织光 · Liming Lab',
  gitUrl: 'https://github.com/daswe-studio/hamster-underground',
};
