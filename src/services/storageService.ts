import { supabase } from '@/lib/supabase'

const BUCKET = 'media'

export const storageService = {
  /**
   * 获取文件的公开 URL
   */
  getPublicUrl(path: string): string {
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
    return data.publicUrl
  },

  /**
   * 上传文件
   */
  async upload(path: string, file: File) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: true
      })

    if (error) {
      console.error('Upload failed:', error)
      throw error
    }

    return data
  },

  /**
   * 删除文件
   */
  async remove(paths: string[]) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .remove(paths)

    if (error) {
      console.error('Remove failed:', error)
      throw error
    }
  },

  /**
   * 列出文件
   */
  async list(folder?: string) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .list(folder)

    if (error) {
      console.error('List failed:', error)
      throw error
    }

    return data
  },

  /**
   * 获取视频 URL（便捷方法）
   */
  getVideoUrl(filename: string): string {
    return this.getPublicUrl(`videos/${filename}`)
  },

  /**
   * 获取图片 URL（便捷方法）
   */
  getImageUrl(filename: string): string {
    return this.getPublicUrl(`images/${filename}`)
  }
}
