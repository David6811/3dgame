// 字的学习状态
export type LearningStatus = 'locked' | 'in-progress' | 'completed'

// 核心学习单元
export type Character = {
  id: string
  hanzi: string
  pinyin: string
  meaning: string
  level: number // 1-5
  status: LearningStatus
}
