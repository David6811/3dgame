export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          created_at: string
          nickname: string | null
          avatar_url: string | null
          coins: number
          arrows: number
          stars: number
        }
        Insert: {
          id: string
          created_at?: string
          nickname?: string | null
          avatar_url?: string | null
          coins?: number
          arrows?: number
          stars?: number
        }
        Update: {
          id?: string
          created_at?: string
          nickname?: string | null
          avatar_url?: string | null
          coins?: number
          arrows?: number
          stars?: number
        }
      }
      characters: {
        Row: {
          id: string
          hanzi: string
          pinyin: string
          meaning: string
          stroke_count: number
          video_url: string | null
          order: number
        }
        Insert: {
          id?: string
          hanzi: string
          pinyin: string
          meaning: string
          stroke_count: number
          video_url?: string | null
          order: number
        }
        Update: {
          id?: string
          hanzi?: string
          pinyin?: string
          meaning?: string
          stroke_count?: number
          video_url?: string | null
          order?: number
        }
      }
      user_progress: {
        Row: {
          id: string
          user_id: string
          character_id: string
          completed: boolean
          stars: number
          completed_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          character_id: string
          completed?: boolean
          stars?: number
          completed_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          character_id?: string
          completed?: boolean
          stars?: number
          completed_at?: string | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}

// 便捷类型别名
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Character = Database['public']['Tables']['characters']['Row']
export type UserProgress = Database['public']['Tables']['user_progress']['Row']
