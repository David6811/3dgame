/**
 * AI Service - Real AI conversation using Grok API
 */

import { supabase } from '@/lib/supabase'

const GROK_API_URL = import.meta.env.VITE_GROK_API_URL

if (!GROK_API_URL) {
  console.warn('VITE_GROK_API_URL not set. AI conversations will use fallback responses.')
}

export type AIMessage = {
  role: 'user' | 'assistant'
  content: string
}

export type AIResponse = {
  text: string
  tokenUsage?: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
}

/**
 * Build prompt for Chinese learning teacher
 */
const buildTeacherPrompt = (
  character: string,
  conversationHistory: AIMessage[],
  userMessage: string,
  customSystemPrompt?: string
): string => {
  const historyContext = conversationHistory
    .slice(-5)
    .map(msg => `${msg.role === 'user' ? '学生' : '老师'}: ${msg.content}`)
    .join('\n')

  const basePrompt = `你是一位亲切的中文启蒙老师，正在教小朋友认识汉字「${character}」。

你的特点：
- 说话温柔有耐心，是个小学二年级老师
- 用简单易懂的语言，句子要短
- 多用鼓励和表扬
- 可以用生动的比喻帮助理解

当前正在学习的汉字：「${character}」`

  const customInstructions = customSystemPrompt
    ? `\n\n额外要求：\n${customSystemPrompt}`
    : ''

  return `${basePrompt}${customInstructions}

对话历史：
${historyContext}

学生：${userMessage}

请用中文回复，保持亲切温暖的语气，回复要简短（1-2句话）。如果学生回答正确，要大力表扬。如果回答不太对，要温柔地引导。`
}

/**
 * Generate AI response for teacher conversation
 */
export const generateTeacherResponse = async (
  character: string,
  conversationHistory: AIMessage[],
  userMessage: string,
  systemPrompt?: string
): Promise<AIResponse> => {
  // Fallback when API is not configured
  if (!GROK_API_URL) {
    return {
      text: getFallbackResponse(userMessage, character),
    }
  }

  try {
    const prompt = buildTeacherPrompt(character, conversationHistory, userMessage, systemPrompt)

    // Get current session for authentication
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      console.warn('No session, using fallback response')
      return {
        text: getFallbackResponse(userMessage, character),
      }
    }

    const response = await fetch(GROK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        prompt,
        operation: 'chat',
        bookmark_id: 'chinese-lesson-' + Date.now(),
      }),
    })

    if (!response.ok) {
      console.error('API error:', response.status)
      return {
        text: getFallbackResponse(userMessage, character),
      }
    }

    const data = await response.json()

    if (data.success === false) {
      console.warn('API returned error:', data.message)
      return {
        text: getFallbackResponse(userMessage, character),
      }
    }

    return {
      text: data.text || getFallbackResponse(userMessage, character),
      tokenUsage: data.tokenUsage,
    }
  } catch (error) {
    console.error('AI service error:', error)
    return {
      text: getFallbackResponse(userMessage, character),
    }
  }
}

/**
 * Fallback responses when API is unavailable
 */
const getFallbackResponse = (userMessage: string, character: string): string => {
  const responses = [
    `说得真好！你对「${character}」理解得很棒！`,
    `太棒了！你真聪明！「${character}」就是这个意思呢。`,
    `真厉害！继续加油哦！`,
    `没错！你学得真快！「${character}」记住了吗？`,
    `说得对！老师为你感到骄傲！`,
  ]

  const hash = userMessage.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  return responses[hash % responses.length]
}

export const aiService = {
  generateTeacherResponse,
}
