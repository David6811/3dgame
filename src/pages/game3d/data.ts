import type { Question, MonsterData } from './types'

export const questions: Question[] = [
  { character: '日', options: ['太阳', '月亮', '星星', '云朵'], answer: 0 },
  { character: '月', options: ['太阳', '月亮', '星星', '云朵'], answer: 1 },
  { character: '水', options: ['火焰', '土地', '水滴', '空气'], answer: 2 },
  { character: '火', options: ['火焰', '水滴', '土地', '空气'], answer: 0 },
  { character: '山', options: ['河流', '高山', '大海', '森林'], answer: 1 },
  { character: '木', options: ['石头', '大树', '河水', '火焰'], answer: 1 },
  { character: '土', options: ['天空', '大海', '土地', '森林'], answer: 2 },
]

export const TREE_POSITIONS: [number, number, number][] = [
  [-5, 0, -5], [-8, 0, -3], [-6, 0, 2], [-10, 0, 5],
  [5, 0, -8], [8, 0, -4], [10, 0, 0], [7, 0, 6],
  [-3, 0, 8], [0, 0, 10], [4, 0, 9], [-7, 0, 7],
  [12, 0, -8], [-12, 0, -6], [9, 0, 10], [-9, 0, 10],
  [-20, 0, -15], [-25, 0, -8], [-18, 0, 12], [-22, 0, 20],
  [20, 0, -18], [25, 0, -10], [18, 0, 8], [22, 0, 15],
  [-15, 0, 25], [0, 0, 28], [12, 0, 22], [-8, 0, 30],
  [30, 0, -5], [-30, 0, 0], [28, 0, 12], [-28, 0, -12],
  [-40, 0, -30], [-45, 0, -15], [-38, 0, 10], [-42, 0, 35],
  [40, 0, -35], [45, 0, -20], [38, 0, 5], [42, 0, 28],
  [-35, 0, 45], [0, 0, 50], [25, 0, 42], [-20, 0, 48],
  [50, 0, 0], [-50, 0, 15], [48, 0, 25], [-48, 0, -25],
  [-60, 0, -45], [-55, 0, 30], [60, 0, -40], [55, 0, 35],
  [-50, 0, 55], [50, 0, 50], [-45, 0, -55], [45, 0, -50],
  [0, 0, -55], [0, 0, 60], [-65, 0, 0], [65, 0, 0],
]

export const ROCK_POSITIONS: [number, number, number][] = [
  [-2, 0.2, -3], [3, 0.2, -5], [-4, 0.2, 4], [6, 0.2, 3],
  [0, 0.2, -8], [-8, 0.2, 0], [8, 0.2, -2],
  [-15, 0.2, -12], [18, 0.2, -15], [-20, 0.2, 8], [22, 0.2, 10],
  [0, 0.2, 20], [-25, 0.2, 25], [30, 0.2, -8], [-35, 0.2, 0],
  [40, 0.2, 15], [-40, 0.2, -20], [25, 0.2, 35], [-30, 0.2, 40],
  [0, 0.2, -40], [50, 0.2, 0], [-50, 0.2, 25], [45, 0.2, -30],
]

export const INITIAL_MONSTERS: MonsterData[] = [
  { position: [-4, 0.5, -2], type: 'slime', visible: true },
  { position: [5, 0.5, -3], type: 'goblin', visible: true },
  { position: [-6, 0.5, 5], type: 'slime', visible: true },
  { position: [7, 0.5, 4], type: 'goblin', visible: true },
  { position: [-15, 0.5, -10], type: 'slime', visible: true },
  { position: [18, 0.5, -12], type: 'goblin', visible: true },
  { position: [-12, 0.5, 15], type: 'slime', visible: true },
  { position: [20, 0.5, 18], type: 'goblin', visible: true },
  { position: [0, 0.5, 22], type: 'slime', visible: true },
  { position: [-22, 0.5, 0], type: 'goblin', visible: true },
  { position: [-35, 0.5, -25], type: 'goblin', visible: true },
  { position: [38, 0.5, -30], type: 'slime', visible: true },
  { position: [-30, 0.5, 35], type: 'goblin', visible: true },
  { position: [35, 0.5, 32], type: 'slime', visible: true },
  { position: [0, 0.5, 45], type: 'goblin', visible: true },
  { position: [0, 0.5, -42], type: 'slime', visible: true },
]
