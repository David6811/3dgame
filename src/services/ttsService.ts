/**
 * Youdao TTS Service for Chinese character pronunciation
 * API: https://ai.youdao.com/DOCSIRMA/html/tts/api/yyhc/index.html
 */

import CryptoJS from 'crypto-js'

type VoiceType = 'child' | 'female' | 'male'

const VOICES: Record<VoiceType, { name: string; id: string }> = {
  child: { name: '优小童', id: '2' },
  female: { name: '优小琴', id: '0' },
  male: { name: '优小白', id: '1' },
}

const API_URL = 'https://openapi.youdao.com/ttsapi'

const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

const truncateForSign = (q: string): string => {
  if (!q) return ''
  const len = q.length
  if (len <= 20) return q
  return q.substring(0, 10) + len + q.substring(len - 10, len)
}

class TTSService {
  private static instance: TTSService
  private appKey: string
  private appSecret: string
  private currentAudio: HTMLAudioElement | null = null
  private audioCache = new Map<string, ArrayBuffer>()
  private readonly maxCacheSize = 50
  private onPlayStartCallback: ((duration?: number) => void) | null = null
  private onPlayEndCallback: (() => void) | null = null

  private constructor() {
    this.appKey = import.meta.env.VITE_YOUDAO_APP_KEY || ''
    this.appSecret = import.meta.env.VITE_YOUDAO_APP_SECRET || ''
  }

  static getInstance(): TTSService {
    if (!TTSService.instance) {
      TTSService.instance = new TTSService()
    }
    return TTSService.instance
  }

  private generateSignature(q: string, salt: string, curtime: string): string {
    const signStr = this.appKey + truncateForSign(q) + salt + curtime + this.appSecret
    return CryptoJS.SHA256(signStr).toString()
  }

  private async fetchAudio(text: string, voiceId: string): Promise<ArrayBuffer> {
    const cacheKey = `${voiceId}:${text}`
    const cached = this.audioCache.get(cacheKey)
    if (cached) return cached

    const salt = generateUUID()
    const curtime = Math.round(Date.now() / 1000).toString()

    const params = new URLSearchParams({
      q: text,
      appKey: this.appKey,
      salt,
      curtime,
      voice: voiceId,
      format: 'mp3',
      langType: 'zh-CHS',
      sign: this.generateSignature(text, salt, curtime),
      signType: 'v3',
    })

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    })

    if (!response.ok) {
      throw new Error(`TTS API error: ${response.status}`)
    }

    const contentType = response.headers.get('content-type')
    if (!contentType?.includes('audio')) {
      const error = await response.json()
      throw new Error(`TTS error ${error.errorCode}: ${error.msg || 'Unknown'}`)
    }

    const buffer = await response.arrayBuffer()

    // Cache management
    if (this.audioCache.size >= this.maxCacheSize) {
      const firstKey = this.audioCache.keys().next().value
      if (firstKey) this.audioCache.delete(firstKey)
    }
    this.audioCache.set(cacheKey, buffer)

    return buffer
  }

  /**
   * Speak Chinese text
   */
  async speak(text: string, voice: VoiceType = 'child'): Promise<void> {
    if (!text.trim()) return

    if (!this.appKey || !this.appSecret) {
      console.warn('Youdao TTS credentials not configured')
      return
    }

    this.stop()

    const voiceConfig = VOICES[voice]
    const buffer = await this.fetchAudio(text, voiceConfig.id)

    return new Promise((resolve, reject) => {
      const blob = new Blob([buffer], { type: 'audio/mpeg' })
      const url = URL.createObjectURL(blob)

      this.currentAudio = new Audio(url)

      // Call onPlayStart when audio starts playing
      this.currentAudio.onplay = () => {
        const duration = this.currentAudio?.duration
          ? Math.round(this.currentAudio.duration * 1000)
          : undefined
        this.onPlayStartCallback?.(duration)
      }

      this.currentAudio.onended = () => {
        URL.revokeObjectURL(url)
        this.currentAudio = null
        this.onPlayEndCallback?.()
        resolve()
      }
      this.currentAudio.onerror = () => {
        URL.revokeObjectURL(url)
        this.currentAudio = null
        this.onPlayEndCallback?.()
        reject(new Error('Audio playback failed'))
      }
      this.currentAudio.play().catch(reject)
    })
  }

  /**
   * Stop current playback
   */
  stop(): void {
    if (this.currentAudio) {
      this.currentAudio.pause()
      this.currentAudio = null
    }
  }

  /**
   * Check if configured
   */
  isConfigured(): boolean {
    return !!(this.appKey && this.appSecret)
  }

  /**
   * Set callback for when audio playback starts
   */
  setOnPlayStart(callback: ((duration?: number) => void) | null): void {
    this.onPlayStartCallback = callback
  }

  /**
   * Set callback for when audio playback ends
   */
  setOnPlayEnd(callback: (() => void) | null): void {
    this.onPlayEndCallback = callback
  }

  /**
   * Check if currently playing
   */
  isCurrentlyPlaying(): boolean {
    return this.currentAudio !== null && !this.currentAudio.paused
  }
}

export const ttsService = TTSService.getInstance()
