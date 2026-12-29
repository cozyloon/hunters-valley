// What the menu sounds like: every gun is taken in hand its own way, rounds click in, coins fall. [recording, loudness, speed, seconds later]
const coins = [['insert', 0.4, 2.1], ['insert', 0.34, 2.5, 0.07], ['insert', 0.28, 2.3, 0.15]];
export const TAPS = {
  tab: [['woodstep', 0.16, 1.5]], tap: [['cock', 0.14, 1.2]], back: [['woodstep', 0.14, 1.2]], no: [['dry', 0.4, 0.8]],
  carbine: [['pick', 0.4, 0.9], ['cock', 0.34, 0.85, 0.14]], shotgun: [['pick', 0.42, 0.75], ['cock', 0.42, 0.62, 0.15]], rifle: [['pick', 0.35, 1], ['lever', 0.5, 1, 0.12]], long: [['pick', 0.42, 0.8], ['lever', 0.4, 0.78, 0.16]],
  scope: [['pick', 0.42, 0.72], ['cock', 0.26, 1.5, 0.12], ['lever', 0.34, 0.74, 0.24]], revolver: [['pick', 0.28, 1.3], ['cock', 0.42, 1.15, 0.1]], heavy: [['pick', 0.32, 1.05], ['cock', 0.48, 0.8, 0.12]], knife: [['swing', 0.42, 1.35], ['insert', 0.12, 2.6, 0.03]], aid: [['bandage', 0.5, 1.15]], jaws: [['pick', 0.4, 1.1], ['cock', 0.5, 0.6, 0.12], ['cock', 0.3, 0.75, 0.2]], mine: [['mStone', 0.4, 1.7], ['insert', 0.3, 1.9, 0.1]],
  round: [['insert', 0.5, 1.05]], fire: [['insert', 0.5, 1.05], ['swing', 0.4, 0.42, 0.1]], venom: [['insert', 0.5, 1.05], ['bandage', 0.2, 1.7, 0.12]], fill: [...coins, ['insert', 0.6, 0.95, 0.3], ['cock', 0.4, 0.9, 0.52]],
  person: [['earth', 0.32, 0.9], ['earth', 0.24, 1, 0.24]], hire: [...coins, ['earth', 0.45, 0.85, 0.32], ['cock', 0.36, 0.9, 0.5]], buy: [...coins, ['pick', 0.5, 0.9, 0.3]],
  mahasohona: [['roar', 0.34, 0.46]], villager: [['moan', 0.34, 0.92]], cutter: [['moan', 0.3, 0.74], ['swing', 0.26, 1.2, 0.2]], torch: [['moan', 0.3, 1.05], ['swing', 0.36, 0.4]], enter: [['woodstep', 0.5, 0.7], ['lever', 0.5, 0.9, 0.12]]
};
