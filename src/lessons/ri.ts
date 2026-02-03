import type { Lesson } from '@/types/lesson'

/**
 * 「日」字课件
 *
 * 课件流程：
 * 1. 讲师全屏打招呼
 * 2. 讲师退到小屏，播放教学视频
 * 3. 与讲师互动问答
 * 4. 讲师总结
 */
export const lessonRi: Lesson = {
  id: 'ri',
  title: '认识「日」',
  description: '学习汉字「日」的读音、含义和写法',
  character: '日',
  thumbnail: '/images/lessons/ri.png',
  steps: [
    // Step 1: 讲师全屏打招呼
    {
      type: 'teacher',
      layout: 'fullscreen',
      script: '小朋友你好！我是你的魔法老师。今天我们一起来学习一个很重要的汉字——「日」！',
      autoAdvance: true,
    },
    // Step 2: 讲师介绍，然后退到小屏
    {
      type: 'teacher',
      layout: 'floating',
      script: '「日」代表太阳，是我们每天都能看到的。现在请看大屏幕，我来给你讲解这个字。',
      autoAdvance: true,
    },
    // Step 3: 笔画练习游戏
    {
      type: 'game',
      gameId: 'stroke',
      teacherLayout: 'floating',
    },
    // Step 4: 互动问答
    {
      type: 'interaction',
      prompt: '视频看完了！小朋友，你能告诉我「日」是什么意思吗？',
      teacherLayout: 'floating',
      maxTurns: 3,
    },
    // Step 5: 讲师总结
    {
      type: 'teacher',
      layout: 'fullscreen',
      script: '太棒了！你学得真好！「日」就是太阳的意思。记住这个字，我们下次再见！',
      autoAdvance: true,
    },
  ],
}
