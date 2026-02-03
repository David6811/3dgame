import type { Lesson } from '@/types/lesson'
import { lessonRi } from './ri'

/** 所有可用课件 */
export const lessons: Lesson[] = [
  lessonRi,
]

/** 根据 ID 获取课件 */
export const getLessonById = (id: string): Lesson | undefined => {
  return lessons.find(lesson => lesson.id === id)
}

export { lessonRi }
