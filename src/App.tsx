import { useState } from 'react'
import { BottomNav, type Page } from '@/components/navigation'
import { AdminPage, HomePage, LearnPage, LoginPage, ProfilePage, TeachPage } from '@/pages'
import { useAuth } from '@/hooks'

function App() {
  const { user, loading, isAuthenticated } = useAuth()
  const [currentPage, setCurrentPage] = useState<Page>('home')

  // 加载中
  if (loading) {
    return (
      <div className="h-screen w-screen bg-gradient-to-b from-purple-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <span className="text-6xl">🏰</span>
          <div className="text-white text-xl mt-4">
            <ruby>加载<rp>(</rp><rt>jiā zài</rt><rp>)</rp></ruby>
            <ruby>中<rp>(</rp><rt>zhōng</rt><rp>)</rp></ruby>...
          </div>
        </div>
      </div>
    )
  }

  // 未登录
  if (!isAuthenticated) {
    return <LoginPage />
  }

  return (
    <div className="h-screen w-screen relative overflow-hidden">
      {/* 页面内容 */}
      <div className="h-full pb-16">
        {currentPage === 'home' && <TeachPage />}
        {currentPage === 'video' && <HomePage />}
        {currentPage === 'learn' && <LearnPage />}
        {currentPage === 'admin' && <AdminPage />}
        {currentPage === 'profile' && <ProfilePage userId={user?.id} />}
      </div>

      {/* 底部导航 */}
      <BottomNav currentPage={currentPage} onNavigate={setCurrentPage} />
    </div>
  )
}

export default App
