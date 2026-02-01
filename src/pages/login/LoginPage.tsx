import { useState } from 'react'
import { useAuth } from '@/hooks'

type Mode = 'login' | 'register'

export function LoginPage() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('surfmate.team@gmail.com')
  const [password, setPassword] = useState('123456')
  const [nickname, setNickname] = useState('小明')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password)
        if (error) setError(error)
      } else {
        const { error } = await signUp(email, password, nickname)
        if (error) setError(error)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-purple-900 to-indigo-900 flex flex-col items-center justify-center px-4">
      {/* Logo */}
      <div className="mb-8 text-center">
        <span className="text-6xl">🏰</span>
        <h1 className="text-3xl font-bold text-white mt-4">
          <ruby>汉字<rp>(</rp><rt>hàn zì</rt><rp>)</rp></ruby>
          <ruby>城堡<rp>(</rp><rt>chéng bǎo</rt><rp>)</rp></ruby>
        </h1>
      </div>

      {/* Form */}
      <div className="w-full max-w-sm bg-white/10 backdrop-blur-sm rounded-2xl p-6">
        <h2 className="text-xl font-bold text-white text-center mb-6">
          {mode === 'login' ? (
            <ruby>登录<rp>(</rp><rt>dēng lù</rt><rp>)</rp></ruby>
          ) : (
            <ruby>注册<rp>(</rp><rt>zhù cè</rt><rp>)</rp></ruby>
          )}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-white/80 text-sm mb-1">
                <ruby>昵称<rp>(</rp><rt>nì chēng</rt><rp>)</rp></ruby>
              </label>
              <input
                type="text"
                value={nickname}
                onChange={e => setNickname(e.target.value)}
                placeholder="小学者"
                className="w-full px-4 py-3 rounded-xl bg-white/20 text-white placeholder-white/50 outline-none focus:ring-2 focus:ring-yellow-400"
              />
            </div>
          )}

          <div>
            <label className="block text-white/80 text-sm mb-1">
              <ruby>邮箱<rp>(</rp><rt>yóu xiāng</rt><rp>)</rp></ruby>
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="example@email.com"
              className="w-full px-4 py-3 rounded-xl bg-white/20 text-white placeholder-white/50 outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>

          <div>
            <label className="block text-white/80 text-sm mb-1">
              <ruby>密码<rp>(</rp><rt>mì mǎ</rt><rp>)</rp></ruby>
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              placeholder="••••••"
              className="w-full px-4 py-3 rounded-xl bg-white/20 text-white placeholder-white/50 outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>

          {error && (
            <div className="text-red-400 text-sm text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-yellow-400 text-black font-bold text-lg hover:bg-yellow-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? (
              <ruby>加载中<rp>(</rp><rt>jiā zài zhōng</rt><rp>)</rp></ruby>
            ) : mode === 'login' ? (
              <ruby>登录<rp>(</rp><rt>dēng lù</rt><rp>)</rp></ruby>
            ) : (
              <ruby>注册<rp>(</rp><rt>zhù cè</rt><rp>)</rp></ruby>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError(null)
            }}
            className="text-white/70 hover:text-white text-sm"
          >
            {mode === 'login' ? (
              <>
                <ruby>没有<rp>(</rp><rt>méi yǒu</rt><rp>)</rp></ruby>
                <ruby>账号<rp>(</rp><rt>zhàng hào</rt><rp>)</rp></ruby>？
                <span className="text-yellow-400 ml-1">
                  <ruby>注册<rp>(</rp><rt>zhù cè</rt><rp>)</rp></ruby>
                </span>
              </>
            ) : (
              <>
                <ruby>已有<rp>(</rp><rt>yǐ yǒu</rt><rp>)</rp></ruby>
                <ruby>账号<rp>(</rp><rt>zhàng hào</rt><rp>)</rp></ruby>？
                <span className="text-yellow-400 ml-1">
                  <ruby>登录<rp>(</rp><rt>dēng lù</rt><rp>)</rp></ruby>
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
