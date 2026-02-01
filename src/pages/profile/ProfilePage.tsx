import { useProfile, useAuth } from '@/hooks'

type ProfilePageProps = {
  userId?: string
}

export function ProfilePage({ userId }: ProfilePageProps) {
  const { profile, loading } = useProfile(userId ?? null)
  const { signOut } = useAuth()

  const handleLogout = async () => {
    await signOut()
  }

  return (
    <div className="h-full w-full bg-gradient-to-b from-amber-900 to-orange-900 flex flex-col">
      {/* 顶部标题 */}
      <header className="px-4 pt-4 pb-2 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          <ruby>我的<rp>(</rp><rt>wǒ de</rt><rp>)</rp></ruby>
        </h1>
        <button
          onClick={handleLogout}
          className="text-white/70 text-sm hover:text-white"
        >
          <ruby>退出<rp>(</rp><rt>tuì chū</rt><rp>)</rp></ruby>
        </button>
      </header>

      {/* 用户信息 */}
      <div className="px-4 py-6 flex items-center gap-4">
        <div className="w-20 h-20 rounded-full bg-yellow-400 flex items-center justify-center text-4xl">
          🧒
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">
            {loading ? '...' : profile?.nickname || '小学者'}
          </h2>
          <p className="text-white/70 text-sm mt-1">
            <ruby>已<rp>(</rp><rt>yǐ</rt><rp>)</rp></ruby>
            <ruby>学习<rp>(</rp><rt>xué xí</rt><rp>)</rp></ruby>
            6
            <ruby>个<rp>(</rp><rt>gè</rt><rp>)</rp></ruby>
            <ruby>汉字<rp>(</rp><rt>hàn zì</rt><rp>)</rp></ruby>
          </p>
        </div>
      </div>

      {/* 统计 */}
      <div className="px-4 py-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white/10 rounded-xl p-4 text-center">
            <div className="text-3xl">🪙</div>
            <div className="text-white font-bold text-xl mt-1">
              {loading ? '...' : profile?.coins ?? 0}
            </div>
            <div className="text-white/60 text-xs">
              <ruby>金币<rp>(</rp><rt>jīn bì</rt><rp>)</rp></ruby>
            </div>
          </div>
          <div className="bg-white/10 rounded-xl p-4 text-center">
            <div className="text-3xl">🏹</div>
            <div className="text-white font-bold text-xl mt-1">
              {loading ? '...' : profile?.arrows ?? 0}
            </div>
            <div className="text-white/60 text-xs">
              <ruby>箭<rp>(</rp><rt>jiàn</rt><rp>)</rp></ruby>
            </div>
          </div>
          <div className="bg-white/10 rounded-xl p-4 text-center">
            <div className="text-3xl">⭐</div>
            <div className="text-white font-bold text-xl mt-1">
              {loading ? '...' : profile?.stars ?? 0}
            </div>
            <div className="text-white/60 text-xs">
              <ruby>星星<rp>(</rp><rt>xīng xing</rt><rp>)</rp></ruby>
            </div>
          </div>
        </div>
      </div>

      {/* 成就 */}
      <div className="px-4 py-4 flex-1">
        <h3 className="text-white font-bold mb-3">
          <ruby>成就<rp>(</rp><rt>chéng jiù</rt><rp>)</rp></ruby>
        </h3>
        <div className="space-y-2">
          <div className="bg-white/10 rounded-xl p-3 flex items-center gap-3">
            <span className="text-2xl">🎯</span>
            <div className="flex-1">
              <div className="text-white text-sm font-medium">
                <ruby>神<rp>(</rp><rt>shén</rt><rp>)</rp></ruby>
                <ruby>射手<rp>(</rp><rt>shè shǒu</rt><rp>)</rp></ruby>
              </div>
              <div className="text-white/50 text-xs">
                <ruby>射中<rp>(</rp><rt>shè zhòng</rt><rp>)</rp></ruby>
                10
                <ruby>次<rp>(</rp><rt>cì</rt><rp>)</rp></ruby>
              </div>
            </div>
            <span className="text-yellow-400">3/10</span>
          </div>
          <div className="bg-white/10 rounded-xl p-3 flex items-center gap-3">
            <span className="text-2xl">✍️</span>
            <div className="flex-1">
              <div className="text-white text-sm font-medium">
                <ruby>书法<rp>(</rp><rt>shū fǎ</rt><rp>)</rp></ruby>
                <ruby>大师<rp>(</rp><rt>dà shī</rt><rp>)</rp></ruby>
              </div>
              <div className="text-white/50 text-xs">
                <ruby>完成<rp>(</rp><rt>wán chéng</rt><rp>)</rp></ruby>
                20
                <ruby>个<rp>(</rp><rt>gè</rt><rp>)</rp></ruby>
                <ruby>笔画<rp>(</rp><rt>bǐ huà</rt><rp>)</rp></ruby>
              </div>
            </div>
            <span className="text-yellow-400">6/20</span>
          </div>
        </div>
      </div>
    </div>
  )
}
