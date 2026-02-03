export type Page = 'home' | 'video' | 'learn' | 'game' | 'game3d' | 'admin' | 'profile'

type NavItem = {
  id: Page
  icon: string
  label: string
  pinyin: string
}

const navItems: NavItem[] = [
  { id: 'home', icon: '🏠', label: '首页', pinyin: 'shǒu yè' },
  { id: 'video', icon: '📹', label: '刷字', pinyin: 'shuā zì' },
  { id: 'learn', icon: '📚', label: '学习', pinyin: 'xué xí' },
  { id: 'game', icon: '🎮', label: '2D', pinyin: 'yóu xì' },
  { id: 'game3d', icon: '🎲', label: '3D', pinyin: 'sān wéi' },
  { id: 'admin', icon: '⚙️', label: '管理', pinyin: 'guǎn lǐ' },
]

type BottomNavProps = {
  currentPage: Page
  onNavigate: (page: Page) => void
}

export function BottomNav({ currentPage, onNavigate }: BottomNavProps) {
  return (
    <nav className="absolute bottom-0 left-0 right-0 z-30 bg-black/80 backdrop-blur-md border-t border-white/10">
      <div className="flex justify-around items-center h-16 px-4 pb-safe">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center flex-1 py-2 transition-colors ${
              currentPage === item.id ? 'text-yellow-400' : 'text-white/60'
            }`}
          >
            <span className="text-2xl">{item.icon}</span>
            <span className="text-xs mt-0.5">
              <ruby>
                {item.label}
                <rp>(</rp>
                <rt className="text-[8px]">{item.pinyin}</rt>
                <rp>)</rp>
              </ruby>
            </span>
          </button>
        ))}
      </div>
    </nav>
  )
}
