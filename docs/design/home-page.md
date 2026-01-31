# 主页设计 - 魔法城堡主题

## 整体布局

```
┌─────────────────────────────────────────────┐
│              Magic Castle Header             │
│  🏰 城堡剪影 + 云朵 + 星星                    │
│  [金币: 120] [设置⚙]                         │
├─────────────────────────────────────────────┤
│  筛选: [全部] [等级1] [等级2] [等级3]         │
├─────────────────────────────────────────────┤
│                                             │
│   ┌───────┐  ┌───────┐  ┌───────┐          │
│   │  日   │  │  月   │  │  山   │          │
│   │  rì   │  │  yuè  │  │ shān  │          │
│   │  ✓    │  │  ○    │  │  ○    │          │
│   └───────┘  └───────┘  └───────┘          │
│                                             │
│   ┌───────┐  ┌───────┐  ┌───────┐          │
│   │  水   │  │  火   │  │  土   │          │
│   │ shuǐ  │  │  huǒ  │  │  tǔ   │          │
│   │  ○    │  │  ○    │  │  ○    │          │
│   └───────┘  └───────┘  └───────┘          │
│                                             │
│              (字卡网格，可滚动)               │
└─────────────────────────────────────────────┘
```

## Header 设计

### AI 生成提示词

**英文 (Midjourney/DALL-E):**
```
A magical fairy tale castle header banner for children's app, purple and blue gradient night sky, cute cartoon style, sparkling stars, fluffy clouds, castle silhouette with glowing windows, fantasy theme, soft lighting, child-friendly, flat illustration style, wide aspect ratio 16:4, no text
```

**备选风格:**
```
Whimsical candy-colored castle on dreamy purple clouds, kawaii style, golden stars twinkling, pastel gradient sky from deep indigo to soft violet, children's educational app header, horizontal banner format, magical sparkles, simple and clean, vector art style
```

### 视觉元素
- 城堡剪影作为背景（渐变紫/蓝色天空）
- 飘动的云朵
- 闪烁的星星点缀
- 城堡塔楼上的旗帜

### 功能元素
- 左侧：Logo/标题「汉字城堡」
- 右侧：金币显示 + 设置按钮

### 主题色
- 主色：`#6366F1` (靛蓝/魔法紫)
- 天空渐变：`#1E1B4B` → `#4338CA`
- 金币色：`#FCD34D`
- 星星：`#FEF3C7`

## 字卡设计

### 卡片样式
- 外观：像魔法卡牌，圆角 + 微光边框
- 尺寸：响应式，一行 3-4 张
- 悬停：轻微上浮 + 发光效果

### 卡片内容
```
┌─────────────┐
│             │
│     日      │  ← 汉字（大号，居中）
│     rì      │  ← 拼音（小号）
│             │
│     ✓       │  ← 状态图标
└─────────────┘
```

### 状态样式
| 状态 | 视觉表现 |
|------|----------|
| 未学 | 灰色边框，锁定图标 🔒 |
| 进行中 | 金色边框，闪烁效果 |
| 已完成 | 绿色勾，卡牌发光 ✓ |

## 筛选栏

- 水平排列的 Chip/Tag 按钮
- 选中态：填充色 + 微动画
- 选项：全部 / 等级1 / 等级2 / 等级3 / 已学 / 未学

## 交互

1. **点击字卡** → 进入学习流程（Video → Story → Game）
2. **长按字卡** → 预览字的信息（拼音、释义）
3. **下拉刷新** → 无（静态内容）
4. **滚动** → 字卡网格无限滚动

## 组件拆分

```
HomePage
├── CastleHeader        # 城堡主题头部
│   ├── CastleSilhouette
│   ├── CoinDisplay
│   └── SettingsButton
├── FilterBar           # 筛选栏
│   └── FilterChip
└── CharacterGrid       # 字卡网格
    └── CharacterCard   # 单个字卡
```
