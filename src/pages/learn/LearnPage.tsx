export function LearnPage() {
  return (
    <div className="h-full w-full bg-gradient-to-b from-purple-900 to-indigo-900 flex flex-col">
      {/* 顶部标题 */}
      <header className="px-4 pt-4 pb-2">
        <h1 className="text-2xl font-bold text-white">
          <ruby>学习<rp>(</rp><rt>xué xí</rt><rp>)</rp></ruby>
          <ruby>进度<rp>(</rp><rt>jìn dù</rt><rp>)</rp></ruby>
        </h1>
      </header>

      {/* 内容区域 */}
      <div className="flex-1 px-4 py-4 overflow-auto">
        <div className="grid grid-cols-3 gap-3">
          {['日', '月', '山', '水', '火', '土'].map((hanzi, index) => (
            <div
              key={hanzi}
              className="aspect-square rounded-2xl bg-white/10 flex flex-col items-center justify-center"
            >
              <span className="text-4xl text-white">{hanzi}</span>
              <div className="mt-2 flex gap-1">
                {[1, 2, 3].map(star => (
                  <span
                    key={star}
                    className={star <= index % 4 ? 'text-yellow-400' : 'text-white/20'}
                  >
                    ⭐
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
