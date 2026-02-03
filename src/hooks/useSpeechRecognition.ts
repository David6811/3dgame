import { useState, useRef, useCallback, useEffect } from 'react'

export interface SpeechRecognitionState {
  isListening: boolean
  transcript: string
  error: string | null
  isSupported: boolean
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition
    webkitSpeechRecognition: new () => SpeechRecognition
  }
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => void) | null
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null
  onend: ((this: SpeechRecognition, ev: Event) => void) | null
  onstart: ((this: SpeechRecognition, ev: Event) => void) | null
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string
  readonly message: string
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number
  readonly results: SpeechRecognitionResultList
}

interface SpeechRecognitionResultList {
  readonly length: number
  item(index: number): SpeechRecognitionResult
  [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean
  readonly length: number
  item(index: number): SpeechRecognitionAlternative
  [index: number]: SpeechRecognitionAlternative
}

interface SpeechRecognitionAlternative {
  readonly transcript: string
  readonly confidence: number
}

const createSpeechRecognition = (): SpeechRecognition | null => {
  if (typeof window === 'undefined') return null
  const SpeechRecognitionConstructor = window.SpeechRecognition || window.webkitSpeechRecognition
  return SpeechRecognitionConstructor ? new SpeechRecognitionConstructor() : null
}

const requestMicrophonePermission = async (): Promise<void> => {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('浏览器不支持麦克风')
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    stream.getTracks().forEach(track => track.stop())
  } catch (error) {
    if (error instanceof Error) {
      switch (error.name) {
        case 'NotAllowedError':
          throw new Error('请允许使用麦克风')
        case 'NotFoundError':
          throw new Error('没有找到麦克风')
        case 'NotReadableError':
          throw new Error('麦克风正在被其他程序使用')
        default:
          throw new Error(`麦克风错误: ${error.message}`)
      }
    }
    throw new Error('无法访问麦克风')
  }
}

const getSpeechErrorMessage = (error: string): string => {
  switch (error) {
    case 'no-speech':
      return '没有检测到语音，请大声说话'
    case 'audio-capture':
      return '录音失败，请检查麦克风'
    case 'not-allowed':
      return '请允许使用麦克风'
    case 'network':
      return '网络错误'
    case 'aborted':
      return '语音识别被中断'
    default:
      return `语音识别错误: ${error}`
  }
}

export const useSpeechRecognition = (
  onTranscript?: (transcript: string, isFinal: boolean) => void
) => {
  const recognitionRef = useRef<SpeechRecognition | null>(null)

  const [state, setState] = useState<SpeechRecognitionState>(() => ({
    isListening: false,
    transcript: '',
    error: null,
    isSupported: createSpeechRecognition() !== null,
  }))

  const updateState = useCallback((updates: Partial<SpeechRecognitionState>) => {
    setState(prev => ({ ...prev, ...updates }))
  }, [])

  const initializeRecognition = useCallback(() => {
    if (!state.isSupported) return null

    const recognition = createSpeechRecognition()
    if (!recognition) return null

    // 设置为中文
    recognition.lang = 'zh-CN'
    recognition.continuous = false // 单次识别，适合小朋友
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      updateState({ isListening: true, error: null })
    }

    recognition.onend = () => {
      updateState({ isListening: false })
    }

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const errorMessage = getSpeechErrorMessage(event.error)
      updateState({
        error: errorMessage,
        isListening: false
      })
    }

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = ''
      let interimTranscript = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        const transcript = result[0].transcript

        if (result.isFinal) {
          finalTranscript += transcript
        } else {
          interimTranscript += transcript
        }
      }

      const combinedTranscript = finalTranscript || interimTranscript

      updateState({
        transcript: combinedTranscript,
        error: null
      })

      if (onTranscript) {
        onTranscript(combinedTranscript, !!finalTranscript)
      }
    }

    return recognition
  }, [state.isSupported, onTranscript, updateState])

  const startListening = useCallback(async () => {
    if (!state.isSupported) {
      updateState({ error: '浏览器不支持语音识别' })
      return
    }

    try {
      await requestMicrophonePermission()

      recognitionRef.current = initializeRecognition()
      if (recognitionRef.current) {
        updateState({ transcript: '' })
        recognitionRef.current.start()
      }
    } catch (error) {
      updateState({
        error: error instanceof Error ? error.message : '无法开始语音识别'
      })
    }
  }, [state.isSupported, initializeRecognition, updateState])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
  }, [])

  const resetTranscript = useCallback(() => {
    updateState({ transcript: '', error: null })
  }, [updateState])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
        recognitionRef.current = null
      }
    }
  }, [])

  return {
    ...state,
    startListening,
    stopListening,
    resetTranscript,
  }
}
