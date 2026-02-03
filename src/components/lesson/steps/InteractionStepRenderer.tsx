import { useState, useEffect, useRef, useCallback } from 'react'
import type { InteractionStep } from '@/types/lesson'
import { aiService, ttsService, type AIMessage } from '@/services'

interface InteractionStepRendererProps {
  step: InteractionStep
  character: string
  onComplete: () => void
  onSpeakStart: () => void
  onSpeakEnd: () => void
}

type Message = {
  role: 'teacher' | 'student'
  content: string
}

type CallState = 'connecting' | 'listening' | 'thinking' | 'speaking'

export function InteractionStepRenderer({
  step,
  character,
  onComplete,
  onSpeakStart,
  onSpeakEnd,
}: InteractionStepRendererProps) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'teacher', content: step.prompt }
  ])
  const [callState, setCallState] = useState<CallState>('connecting')
  const [transcript, setTranscript] = useState('')
  const [turnCount, setTurnCount] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const waitingVideoRef = useRef<HTMLVideoElement>(null)
  const speakingVideoRef = useRef<HTMLVideoElement>(null)
  const startListeningRef = useRef<() => void>(() => {})
  const hasPlayedGreeting = useRef(false)

  const maxTurns = step.maxTurns ?? 3

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Setup TTS callbacks
  useEffect(() => {
    ttsService.setOnPlayStart(() => {
      setCallState('speaking')
      onSpeakStart()
    })

    ttsService.setOnPlayEnd(() => {
      onSpeakEnd()
      // Auto restart listening after speaking
      setTimeout(() => {
        setCallState('listening')
        startListeningRef.current()
      }, 500)
    })

    return () => {
      ttsService.setOnPlayStart(null)
      ttsService.setOnPlayEnd(null)
    }
  }, [onSpeakStart, onSpeakEnd])

  // Handle video crossfade based on call state
  useEffect(() => {
    const waitingVideo = waitingVideoRef.current
    const speakingVideo = speakingVideoRef.current

    if (waitingVideo) {
      waitingVideo.loop = true
      waitingVideo.play().catch(() => {})
    }
    if (speakingVideo) {
      speakingVideo.loop = true
      speakingVideo.play().catch(() => {})
    }
  }, [])

  // Initialize and play greeting
  useEffect(() => {
    // Prevent double play in React StrictMode
    if (hasPlayedGreeting.current) return
    hasPlayedGreeting.current = true

    const initCall = async () => {
      // Wait a moment then play greeting
      setTimeout(async () => {
        setCallState('speaking')
        onSpeakStart()
        const voice = (localStorage.getItem('tts_voice') as 'child' | 'female' | 'male') || 'female'
        await ttsService.speak(step.prompt, voice)
        // Note: setCallState('listening') will be triggered by onPlayEnd callback
      }, 500)
    }

    initCall()

    return () => {
      // Cleanup
      ttsService.stop()
      if (recognitionRef.current) {
        recognitionRef.current.stop()
        recognitionRef.current = null
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current)
      }
    }
  }, [step.prompt, onSpeakStart])

  // Initialize speech recognition
  const initializeSpeechRecognition = useCallback(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition
      const recognition = new SpeechRecognition()

      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'zh-CN'

      let currentTranscript = ''

      recognition.onresult = (event: any) => {
        let interimTranscript = ''
        let finalTranscript = ''

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcriptText = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalTranscript += transcriptText + ' '
          } else {
            interimTranscript += transcriptText
          }
        }

        // Show interim results
        if (interimTranscript) {
          setTranscript(currentTranscript + interimTranscript)

          // Reset silence timer when user is speaking
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current)
          }

          // Auto-send after 2 seconds of silence
          silenceTimerRef.current = setTimeout(() => {
            const fullText = currentTranscript + interimTranscript
            if (fullText.trim()) {
              handleUserSpeech(fullText.trim())
              currentTranscript = ''
              setTranscript('')
            }
          }, 2000)
        }

        if (finalTranscript) {
          currentTranscript += finalTranscript
          setTranscript(currentTranscript)
        }
      }

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error)
        if (event.error === 'no-speech' && callState === 'listening' && !isMuted) {
          // Restart if no speech detected
          setTimeout(() => {
            if (recognitionRef.current) {
              try {
                recognitionRef.current.start()
              } catch (e) {
                // Already started
              }
            }
          }, 1000)
        }
      }

      recognition.onend = () => {
        // Auto-restart in continuous listening mode
        if (callState === 'listening' && !isMuted) {
          setTimeout(() => {
            try {
              recognition.start()
            } catch (e) {
              // Already started
            }
          }, 100)
        }
      }

      recognitionRef.current = recognition
    }
  }, [callState, isMuted])

  // Start continuous listening
  const startContinuousListening = useCallback(() => {
    if (!recognitionRef.current) {
      initializeSpeechRecognition()
    }

    if (recognitionRef.current && !isMuted) {
      try {
        recognitionRef.current.start()
        console.log('Continuous listening started')
      } catch (e) {
        console.log('Recognition already running')
      }
    }
  }, [initializeSpeechRecognition, isMuted])

  // Keep ref updated for use in callbacks
  useEffect(() => {
    startListeningRef.current = startContinuousListening
  }, [startContinuousListening])

  // Stop continuous listening
  const stopContinuousListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
  }, [])

  // Handle user speech
  const handleUserSpeech = async (userText: string) => {
    if (!userText.trim()) return

    setCallState('thinking')
    stopContinuousListening()

    // Add user message
    setMessages(prev => [...prev, { role: 'student', content: userText }])

    try {
      // Convert messages to AI format
      const aiHistory: AIMessage[] = messages.map(msg => ({
        role: msg.role === 'teacher' ? 'assistant' : 'user',
        content: msg.content,
      }))

      // Get AI response
      const response = await aiService.generateTeacherResponse(
        character,
        aiHistory,
        userText,
        step.aiSystemPrompt
      )

      setMessages(prev => [...prev, { role: 'teacher', content: response.text }])
      setTurnCount(prev => prev + 1)

      // Speak the response (callbacks will handle state transitions)
      const voice = (localStorage.getItem('tts_voice') as 'child' | 'female' | 'male') || 'female'
      await ttsService.speak(response.text, voice)
    } catch (error) {
      console.error('AI response error:', error)
      const errorMsg = '老师没听清楚，你能再说一遍吗？'
      setMessages(prev => [...prev, { role: 'teacher', content: errorMsg }])
      const voice = (localStorage.getItem('tts_voice') as 'child' | 'female' | 'male') || 'female'
      await ttsService.speak(errorMsg, voice)
    }
  }

  // Toggle mute
  const toggleMute = () => {
    const newMuteState = !isMuted
    setIsMuted(newMuteState)

    if (newMuteState) {
      stopContinuousListening()
    } else if (callState === 'listening') {
      setTimeout(() => startContinuousListening(), 200)
    }
  }

  const canContinue = turnCount >= 1

  // Check if speech recognition is supported
  const isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window

  // Video opacity based on state
  const isSpeaking = callState === 'speaking'

  return (
    <div className="flex-1 relative overflow-hidden rounded-2xl">
      {/* Fullscreen Video Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-900 via-purple-800 to-pink-700">
        {/* Waiting video (teacher.mp4) - shown when not speaking */}
        <video
          ref={waitingVideoRef}
          src="/video/teacher.mp4"
          className="absolute inset-0 w-full h-full object-contain transition-opacity duration-500"
          style={{ opacity: isSpeaking ? 0 : 1 }}
          loop
          muted
          playsInline
          autoPlay
        />
        {/* Speaking video (speak.mp4) - shown when speaking */}
        <video
          ref={speakingVideoRef}
          src="/video/speak.mp4"
          className="absolute inset-0 w-full h-full object-contain transition-opacity duration-500"
          style={{ opacity: isSpeaking ? 1 : 0 }}
          loop
          muted
          playsInline
          autoPlay
        />
      </div>

      {/* Overlay Content */}
      <div className="absolute inset-0 flex flex-col">
        {/* Status indicator - top */}
        <div className="p-4">
          <div className="flex items-center justify-center">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-sm ${
              callState === 'connecting' ? 'bg-gray-500/50' :
              callState === 'listening' ? 'bg-blue-500/50' :
              callState === 'thinking' ? 'bg-yellow-500/50' :
              'bg-purple-500/50'
            }`}>
              {callState === 'connecting' && (
                <>
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" />
                  <span className="text-white text-sm">连接中...</span>
                </>
              )}
              {callState === 'listening' && (
                <>
                  <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                  <span className="text-white text-sm">正在听你说话...</span>
                </>
              )}
              {callState === 'thinking' && (
                <>
                  <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
                  <span className="text-white text-sm">老师在想...</span>
                </>
              )}
              {callState === 'speaking' && (
                <>
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-pulse" />
                  <span className="text-white text-sm">老师在说话...</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Spacer to push conversation to bottom */}
        <div className="flex-1" />

        {/* Conversation overlay - bottom */}
        <div className="max-h-[40%] overflow-auto p-4 space-y-3">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'student' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2 backdrop-blur-sm ${
                  msg.role === 'student'
                    ? 'bg-purple-500/70 text-white'
                    : 'bg-yellow-400/70 text-white'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs opacity-80">
                    {msg.role === 'student' ? '我' : '老师'}
                  </span>
                </div>
                <p className="text-base">{msg.content}</p>
              </div>
            </div>
          ))}

          {/* Real-time transcript */}
          {callState === 'listening' && transcript && (
            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl px-4 py-2 bg-purple-500/50 text-white border-2 border-dashed border-purple-300 backdrop-blur-sm">
                <p className="text-base">{transcript}</p>
              </div>
            </div>
          )}

          {/* Thinking indicator */}
          {callState === 'thinking' && (
            <div className="flex justify-start">
              <div className="bg-yellow-400/70 text-white rounded-2xl px-4 py-2 backdrop-blur-sm">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion buttons - show when listening and no user message yet */}
        {step.suggestions && step.suggestions.length > 0 && callState === 'listening' && messages.length === 1 && (
          <div className="px-4 pb-2">
            <div className="flex flex-wrap justify-center gap-2">
              {step.suggestions.map((suggestion, i) => (
                <button
                  key={i}
                  onClick={() => handleUserSpeech(suggestion)}
                  className="px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-full text-sm hover:bg-white/30 transition-colors border border-white/30"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Controls - bottom bar */}
        <div className="p-4 bg-gradient-to-t from-black/80 to-transparent">
          {turnCount < maxTurns ? (
            <div className="flex items-center justify-center gap-4">
              {/* Mute button */}
              {isSupported && (
                <button
                  onClick={toggleMute}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    isMuted
                      ? 'bg-red-500'
                      : callState === 'listening' && transcript
                      ? 'bg-blue-500 ring-4 ring-blue-400/50'
                      : callState === 'speaking'
                      ? 'bg-purple-500'
                      : 'bg-white/20'
                  }`}
                >
                  {isMuted ? (
                    <span className="text-2xl">🔇</span>
                  ) : (
                    <span className={`text-2xl ${callState === 'listening' && transcript ? 'animate-pulse' : ''}`}>🎤</span>
                  )}
                </button>
              )}

              {/* Continue button when available */}
              {canContinue && (
                <button
                  onClick={onComplete}
                  className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-full hover:scale-105 transition-transform"
                >
                  继续学习 →
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center">
              <button
                onClick={onComplete}
                className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-full hover:scale-105 transition-transform"
              >
                继续学习 →
              </button>
            </div>
          )}

          {/* Instructions */}
          {turnCount < maxTurns && (
            <div className="text-white/70 text-sm text-center mt-2">
              {isMuted ? '点击开启麦克风' :
               callState === 'listening' ? '直接说话，停顿2秒自动发送' :
               callState === 'speaking' ? '老师正在讲话...' :
               callState === 'thinking' ? '请稍等...' : '准备中...'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
