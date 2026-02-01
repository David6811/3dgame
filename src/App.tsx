import { useState } from 'react'
import { BottomNav, type Page } from '@/components/navigation'
import { HomePage, LearnPage, ProfilePage } from '@/pages'

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('home')

  return (
    <div className="h-screen w-screen relative overflow-hidden">
      {/* 页面内容 */}
      <div className="h-full pb-16">
        {currentPage === 'home' && <HomePage />}
        {currentPage === 'learn' && <LearnPage />}
        {currentPage === 'profile' && <ProfilePage />}
      </div>

      {/* 底部导航 */}
      <BottomNav currentPage={currentPage} onNavigate={setCurrentPage} />
    </div>
  )
}

export default App
