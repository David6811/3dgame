/**
 * 课件系统类型定义
 *
 * 设计原则：Data / Calculation / Action 分离
 * - 这里只定义数据类型（Data）
 * - 课件定义是纯数据，不包含任何逻辑
 */

/** 讲师布局模式 */
export type TeacherLayout = 'fullscreen' | 'floating' | 'side' | 'hidden'

/** 讲师步骤 - 讲师讲话环节 */
export type TeacherStep = {
  type: 'teacher'
  layout: TeacherLayout
  script: string              // TTS 台词
  autoAdvance: boolean        // 说完自动进入下一步
}

/** 视频步骤 - 播放教学视频 */
export type VideoStep = {
  type: 'video'
  url: string
  teacherLayout: TeacherLayout
  autoAdvance: boolean        // 播完自动进入下一步
}

/** 动画步骤 - HTML/CSS 动画演示 */
export type AnimationStep = {
  type: 'animation'
  animationId: string         // 动画组件 ID
  teacherLayout: TeacherLayout
  duration: number            // 持续时间（毫秒）
  autoAdvance: boolean
}

/** 互动步骤 - AI 对话互动 */
export type InteractionStep = {
  type: 'interaction'
  prompt: string              // AI 引导语
  teacherLayout: TeacherLayout
  maxTurns?: number           // 最大对话轮数
  suggestions?: string[]      // 提示词供小朋友点击
  aiSystemPrompt?: string     // AI 系统提示词，限制 AI 行为
}

/** 游戏步骤 - 笔画练习、小游戏等 */
export type GameStep = {
  type: 'game'
  gameId: string              // 游戏类型：'stroke' | 'archery' | ...
  teacherLayout: TeacherLayout
  config?: Record<string, unknown>
}

/** 课件步骤（联合类型） */
export type LessonStep =
  | TeacherStep
  | VideoStep
  | AnimationStep
  | InteractionStep
  | GameStep

/** 课件定义 */
export type Lesson = {
  id: string
  title: string               // 课件标题
  description: string         // 课件描述
  character?: string          // 关联的汉字（可选）
  thumbnail?: string          // 封面图
  steps: LessonStep[]         // 步骤列表
}

/** 播放器状态 */
export type PlayerState =
  | { status: 'idle' }
  | { status: 'playing'; stepIndex: number; stepState: StepState }
  | { status: 'completed' }

/** 步骤执行状态 */
export type StepState =
  | { status: 'entering' }    // 进入动画
  | { status: 'running' }     // 执行中
  | { status: 'exiting' }     // 退出动画
  | { status: 'waiting' }     // 等待用户操作
