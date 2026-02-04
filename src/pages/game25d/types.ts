export type GameState = 'city' | 'wilderness' | 'dragonland' | 'battle' | 'victory' | 'defeat' | 'talking' | 'interior'
export type BattlePhase = 'question' | 'attack' | 'enemy-turn'
export type MapType = 'city' | 'wilderness' | 'dragonland'

export interface QuestionOption {
  text: string
  pinyin: string
}

export interface Question {
  character: string
  pinyin: string
  options: QuestionOption[]
  answer: number
}

export const questions: Question[] = [
  { character: '日', pinyin: 'rì', options: [
    { text: '太阳', pinyin: 'tài yáng' },
    { text: '月亮', pinyin: 'yuè liang' },
    { text: '星星', pinyin: 'xīng xing' },
    { text: '云朵', pinyin: 'yún duǒ' }
  ], answer: 0 },
  { character: '月', pinyin: 'yuè', options: [
    { text: '太阳', pinyin: 'tài yáng' },
    { text: '月亮', pinyin: 'yuè liang' },
    { text: '星星', pinyin: 'xīng xing' },
    { text: '云朵', pinyin: 'yún duǒ' }
  ], answer: 1 },
  { character: '水', pinyin: 'shuǐ', options: [
    { text: '火焰', pinyin: 'huǒ yàn' },
    { text: '土地', pinyin: 'tǔ dì' },
    { text: '水滴', pinyin: 'shuǐ dī' },
    { text: '空气', pinyin: 'kōng qì' }
  ], answer: 2 },
  { character: '火', pinyin: 'huǒ', options: [
    { text: '火焰', pinyin: 'huǒ yàn' },
    { text: '水滴', pinyin: 'shuǐ dī' },
    { text: '土地', pinyin: 'tǔ dì' },
    { text: '空气', pinyin: 'kōng qì' }
  ], answer: 0 },
  { character: '山', pinyin: 'shān', options: [
    { text: '河流', pinyin: 'hé liú' },
    { text: '高山', pinyin: 'gāo shān' },
    { text: '大海', pinyin: 'dà hǎi' },
    { text: '森林', pinyin: 'sēn lín' }
  ], answer: 1 },
  { character: '木', pinyin: 'mù', options: [
    { text: '石头', pinyin: 'shí tou' },
    { text: '大树', pinyin: 'dà shù' },
    { text: '河水', pinyin: 'hé shuǐ' },
    { text: '火焰', pinyin: 'huǒ yàn' }
  ], answer: 1 },
  { character: '土', pinyin: 'tǔ', options: [
    { text: '天空', pinyin: 'tiān kōng' },
    { text: '大海', pinyin: 'dà hǎi' },
    { text: '土地', pinyin: 'tǔ dì' },
    { text: '森林', pinyin: 'sēn lín' }
  ], answer: 2 },
  { character: '天', pinyin: 'tiān', options: [
    { text: '天空', pinyin: 'tiān kōng' },
    { text: '大地', pinyin: 'dà dì' },
    { text: '河流', pinyin: 'hé liú' },
    { text: '山峰', pinyin: 'shān fēng' }
  ], answer: 0 },
  { character: '人', pinyin: 'rén', options: [
    { text: '动物', pinyin: 'dòng wù' },
    { text: '植物', pinyin: 'zhí wù' },
    { text: '人类', pinyin: 'rén lèi' },
    { text: '石头', pinyin: 'shí tou' }
  ], answer: 2 },
  { character: '口', pinyin: 'kǒu', options: [
    { text: '眼睛', pinyin: 'yǎn jing' },
    { text: '嘴巴', pinyin: 'zuǐ ba' },
    { text: '耳朵', pinyin: 'ěr duo' },
    { text: '鼻子', pinyin: 'bí zi' }
  ], answer: 1 },
]
