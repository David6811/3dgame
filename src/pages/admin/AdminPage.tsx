import { useState, useEffect, useRef } from 'react'
import { characterService, storageService } from '@/services'
import { supabase } from '@/lib/supabase'
import type { Character } from '@/lib/supabase/types'

type EditingCharacter = Partial<Character> & { isNew?: boolean }

export function AdminPage() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<EditingCharacter | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadCharacters()
  }, [])

  const loadCharacters = async () => {
    setLoading(true)
    try {
      const data = await characterService.getAll()
      setCharacters(data)
    } catch (err) {
      console.error('Failed to load characters:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = () => {
    setEditing({
      isNew: true,
      hanzi: '',
      pinyin: '',
      meaning: '',
      stroke_count: 1,
      video_url: null,
      order: characters.length + 1
    })
  }

  const handleEdit = (char: Character) => {
    setEditing({ ...char })
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除？')) return

    try {
      const { error } = await supabase
        .from('characters')
        .delete()
        .eq('id', id)

      if (error) throw error
      await loadCharacters()
    } catch (err) {
      console.error('Delete failed:', err)
      alert('删除失败')
    }
  }

  const handleSave = async () => {
    if (!editing) return

    try {
      if (editing.isNew) {
        const { error } = await supabase
          .from('characters')
          .insert({
            hanzi: editing.hanzi,
            pinyin: editing.pinyin,
            meaning: editing.meaning,
            stroke_count: editing.stroke_count,
            video_url: editing.video_url,
            order: editing.order
          })
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('characters')
          .update({
            hanzi: editing.hanzi,
            pinyin: editing.pinyin,
            meaning: editing.meaning,
            stroke_count: editing.stroke_count,
            video_url: editing.video_url,
            order: editing.order
          })
          .eq('id', editing.id)
        if (error) throw error
      }

      setEditing(null)
      await loadCharacters()
    } catch (err) {
      console.error('Save failed:', err)
      alert('保存失败')
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !editing) return

    setUploading(true)
    try {
      const filename = `video_${Date.now()}.mp4`
      await storageService.upload(`videos/${filename}`, file)
      setEditing({ ...editing, video_url: `videos/${filename}` })
    } catch (err) {
      console.error('Upload failed:', err)
      alert('上传失败')
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const getVideoFullUrl = (path: string | null) => {
    if (!path) return null
    return storageService.getPublicUrl(path)
  }

  if (loading) {
    return (
      <div className="h-full w-full bg-gray-900 flex items-center justify-center">
        <div className="text-white">加载中...</div>
      </div>
    )
  }

  return (
    <div className="h-full w-full bg-gray-900 flex flex-col overflow-hidden">
      {/* 顶部标题 */}
      <header className="px-4 pt-4 pb-2 flex items-center justify-between border-b border-gray-700">
        <h1 className="text-xl font-bold text-white">
          汉字管理
        </h1>
        <button
          onClick={handleAdd}
          className="px-4 py-2 bg-yellow-400 text-black rounded-lg font-bold text-sm"
        >
          + 添加
        </button>
      </header>

      {/* 列表 */}
      <div className="flex-1 overflow-auto p-4">
        <div className="space-y-2">
          {characters.map(char => (
            <div
              key={char.id}
              className="bg-gray-800 rounded-xl p-4 flex items-center gap-4"
            >
              <div className="w-12 h-12 bg-yellow-400 rounded-lg flex items-center justify-center text-2xl font-bold">
                {char.hanzi}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-white font-bold">{char.hanzi}</div>
                <div className="text-gray-400 text-sm">{char.pinyin} · {char.meaning}</div>
                <div className="text-gray-500 text-xs mt-1">
                  笔画: {char.stroke_count} | 顺序: {char.order}
                  {char.video_url && <span className="text-green-400 ml-2">✓ 有视频</span>}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(char)}
                  className="px-3 py-1 bg-blue-500 text-white rounded text-sm"
                >
                  编辑
                </button>
                <button
                  onClick={() => handleDelete(char.id)}
                  className="px-3 py-1 bg-red-500 text-white rounded text-sm"
                >
                  删除
                </button>
              </div>
            </div>
          ))}

          {characters.length === 0 && (
            <div className="text-center text-gray-500 py-8">
              暂无汉字，点击"添加"创建
            </div>
          )}
        </div>
      </div>

      {/* 编辑弹窗 */}
      {editing && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-auto">
            <h2 className="text-xl font-bold text-white mb-4">
              {editing.isNew ? '添加汉字' : '编辑汉字'}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-gray-400 text-sm mb-1">汉字</label>
                <input
                  type="text"
                  value={editing.hanzi || ''}
                  onChange={e => setEditing({ ...editing, hanzi: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg"
                  placeholder="日"
                />
              </div>

              <div>
                <label className="block text-gray-400 text-sm mb-1">拼音</label>
                <input
                  type="text"
                  value={editing.pinyin || ''}
                  onChange={e => setEditing({ ...editing, pinyin: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg"
                  placeholder="rì"
                />
              </div>

              <div>
                <label className="block text-gray-400 text-sm mb-1">含义</label>
                <input
                  type="text"
                  value={editing.meaning || ''}
                  onChange={e => setEditing({ ...editing, meaning: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg"
                  placeholder="太阳，白天"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-400 text-sm mb-1">笔画数</label>
                  <input
                    type="number"
                    value={editing.stroke_count || 1}
                    onChange={e => setEditing({ ...editing, stroke_count: parseInt(e.target.value) || 1 })}
                    className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg"
                    min={1}
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-sm mb-1">顺序</label>
                  <input
                    type="number"
                    value={editing.order || 1}
                    onChange={e => setEditing({ ...editing, order: parseInt(e.target.value) || 1 })}
                    className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg"
                    min={1}
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-400 text-sm mb-1">视频</label>
                {editing.video_url && (
                  <div className="mb-2">
                    <video
                      src={getVideoFullUrl(editing.video_url) || ''}
                      className="w-full h-32 object-contain bg-black rounded-lg"
                      controls
                    />
                    <div className="text-gray-500 text-xs mt-1 truncate">
                      {editing.video_url}
                    </div>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 disabled:opacity-50"
                >
                  {uploading ? '上传中...' : editing.video_url ? '更换视频' : '上传视频'}
                </button>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setEditing(null)}
                className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg"
              >
                取消
              </button>
              <button
                onClick={handleSave}
                className="flex-1 px-4 py-2 bg-yellow-400 text-black rounded-lg font-bold"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
