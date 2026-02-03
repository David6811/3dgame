import { useState } from 'react'
import { LessonPlayer } from '@/components/lesson'
import { lessons } from '@/lessons'
import type { Lesson } from '@/types/lesson'

export function TeachPage() {
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null)

  // 如果选中了课件，显示播放器
  if (selectedLesson) {
    return (
      <LessonPlayer
        lesson={selectedLesson}
        onComplete={() => {
          // 完成后可以选择返回列表或其他操作
        }}
        onExit={() => setSelectedLesson(null)}
      />
    )
  }

  // 课件选择列表
  return (
    <div className="h-full w-full bg-gradient-to-b from-indigo-900 via-purple-800 to-pink-700 relative overflow-hidden">
      {/* 背景星星 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(30)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-white rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`,
              opacity: Math.random() * 0.5 + 0.3,
            }}
          />
        ))}
      </div>

      <div className="h-full w-full flex flex-col p-6 relative z-10">
        {/* 标题 */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🏰</div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
            汉字魔法城堡
          </h1>
          <p className="text-white/70 mt-2">选择一个课件开始学习</p>
        </div>

        {/* 课件列表 */}
        <div className="flex-1 overflow-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {lessons.map(lesson => (
              <button
                key={lesson.id}
                onClick={() => setSelectedLesson(lesson)}
                className="group bg-white/10 backdrop-blur-sm rounded-2xl p-6 border-2 border-yellow-400/30 hover:border-yellow-400 hover:bg-white/20 transition-all hover:scale-105 text-left"
              >
                {/* 汉字展示 */}
                {lesson.character && (
                  <div className="w-20 h-20 mx-auto mb-4 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-lg group-hover:shadow-yellow-500/30 transition-shadow">
                    <span className="text-4xl font-bold text-white">
                      {lesson.character}
                    </span>
                  </div>
                )}

                {/* 课件信息 */}
                <h3 className="text-xl font-bold text-white text-center mb-2">
                  {lesson.title}
                </h3>
                <p className="text-white/60 text-sm text-center">
                  {lesson.description}
                </p>

                {/* 步骤数 */}
                <div className="mt-4 flex items-center justify-center gap-2 text-white/40 text-sm">
                  <span>📚</span>
                  <span>{lesson.steps.length} 个步骤</span>
                </div>

                {/* 开始按钮 */}
                <div className="mt-4 py-2 bg-gradient-to-r from-yellow-400/20 to-orange-400/20 rounded-lg text-center text-yellow-400 font-bold group-hover:from-yellow-400 group-hover:to-orange-400 group-hover:text-white transition-all">
                  开始学习 →
                </div>
              </button>
            ))}

            {/* 更多课件占位 */}
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 border-2 border-dashed border-white/20 flex flex-col items-center justify-center text-white/30">
              <span className="text-4xl mb-2">✨</span>
              <span>更多课件</span>
              <span className="text-sm">敬请期待</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
