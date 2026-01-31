import type { Character } from '@/domain/character'

export const sampleCharacters: Character[] = [
  { id: '1', hanzi: '日', pinyin: 'rì', meaning: '太阳', level: 1, status: 'completed' },
  { id: '2', hanzi: '月', pinyin: 'yuè', meaning: '月亮', level: 1, status: 'in-progress' },
  { id: '3', hanzi: '山', pinyin: 'shān', meaning: '山', level: 1, status: 'locked' },
  { id: '4', hanzi: '水', pinyin: 'shuǐ', meaning: '水', level: 1, status: 'locked' },
  { id: '5', hanzi: '火', pinyin: 'huǒ', meaning: '火', level: 1, status: 'locked' },
]
