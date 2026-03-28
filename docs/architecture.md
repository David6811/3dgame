# 架构文档

## 项目概述

**汉字启蒙 3D 游戏** — 一款基于浏览器的 3D 角色扮演游戏，玩家通过探索地图、与怪物战斗并回答汉字题目来学习中文。

技术栈：React 19 + Vite + TypeScript + Tailwind CSS v4 + Three.js（via @react-three/fiber）

---

## 目录结构

```
src/
├── App.tsx                        # 根组件，直接挂载 Game3DPage
├── main.tsx                       # 入口，挂载 React 应用
├── index.css                      # 全局样式（Tailwind + html/body 全屏设置）
│
├── components/
│   └── game3d/                    # 可复用的游戏 UI 与 3D 组件
│       ├── World3D.tsx            # 所有 3D 网格：地面、树、石头、玩家、怪物、场景
│       ├── BattleUI.tsx           # 战斗 HTML 覆盖层（血量条、题目、按钮）
│       └── HUD.tsx                # 顶部状态栏（金币、经验、游戏状态）
│
└── pages/
    └── game3d/                    # 3D 游戏页面模块
        ├── Game3DPage.tsx         # 主组件：游戏状态管理 + Canvas 编排
        ├── types.ts               # 领域类型定义
        ├── data.ts                # 静态数据（题目、地图位置、初始怪物）
        └── index.ts               # 模块导出
```

---

## 分层架构

本项目遵循 **数据 / 计算 / 动作**（Data / Calculation / Action）分离原则：

### 数据层（Data）

**`types.ts`** — 领域模型，使用 discriminated union 表达状态：

```ts
type GameState = 'exploring' | 'battle' | 'victory' | 'defeat'
type MonsterType = 'slime' | 'goblin'
type MonsterData = { position, type, visible }
type Question   = { character, options, answer }
```

**`data.ts`** — 不可变的静态数据：
- `questions[]` — 汉字题库
- `TREE_POSITIONS[]` — 树木坐标
- `ROCK_POSITIONS[]` — 石头坐标
- `INITIAL_MONSTERS[]` — 怪物初始状态

### 计算层（Calculation）

**`Game3DPage.tsx`** 中的事件处理函数为纯逻辑计算（无副作用）：
- `handleAnswer(optionIndex)` — 判断答题正误，计算伤害、连击、金币/经验奖励
- `handleMonsterEncounter(index)` — 触发战斗，初始化战斗状态
- `handleContinue()` — 结算战斗，重置探索状态

### 动作层（Action）

- **`Game3DPage.tsx`** — `useState` / `useRef` 管理游戏状态，协调 Canvas 与 UI 渲染
- **`World3D.tsx`** — `useFrame` 驱动每帧动画（玩家移动、相机跟随、怪物漂浮）
- **`BattleUI.tsx`** / **`HUD.tsx`** — 纯展示组件，通过 props 接收数据，通过回调向上传递事件

---

## 组件职责

### `Game3DPage`（页面控制器）

唯一拥有游戏状态的组件。负责：
- 维护 `gameState`、`playerHp`、`enemyHp`、`gold`、`exp`、`monsters` 等状态
- 处理相机旋转的指针拖拽事件
- 将数据和回调分发给子组件

### `World3D.tsx`（3D 世界）

包含所有 Three.js 网格组件，仅在 `<Canvas>` 内部渲染：

| 组件 | 职责 |
|------|------|
| `Ground` | 可点击的草地平面，触发玩家移动 |
| `Tree` / `Rock` | 低多边形装饰物，由静态坐标批量生成 |
| `Player` | 玩家角色，`useFrame` 驱动位移与相机跟随 |
| `SlimeBody` / `GoblinBody` | 怪物外形，拆分为独立组件以消除条件渲染复杂度 |
| `Monster` | 怪物逻辑：漂浮动画 + 距离检测 + 遭遇触发 |
| `ExploreContent` | 探索场景根节点：灯光、天空、雾、地形、角色 |
| `BattleCanvas` | 战斗场景 3D 部分：玩家/敌人模型 + 3D 血量条 |

### `HUD`（平视显示器）

无状态展示组件。接收 `gold`、`exp`、`gameState`，渲染顶部悬浮状态栏。

### `BattleUI`（战斗覆盖层）

无状态展示组件。根据 `gameState` 渲染对应面板：
- `battle` — 血量条 + 连击提示 + 汉字题目 + 四选项按钮
- `exploring` — 操作提示
- `victory` / `defeat` — 结算面板 + 继续按钮

---

## 游戏状态机

```
        点击怪物（距离 < 1.2）
exploring ──────────────────► battle
    ▲                            │
    │         答题全对           │ 答题全错
    │    ┌── victory             │ playerHp <= 0
    │    │                       ▼
    └────┘                    defeat
    继续     点击"继续"/        │
             "重新开始"        │
                ◄──────────────┘
```

状态转换均在 `Game3DPage` 的事件处理函数中完成，`GameState` 类型确保穷举处理。

---

## 渲染架构

```
<App>
  <Game3DPage>
    ├── <div> [Canvas 容器，绑定指针事件]
    │     └── <Canvas>          ← Three.js WebGL 上下文
    │           ├── <ExploreContent>   (gameState === 'exploring')
    │           └── <BattleCanvas>     (其他状态)
    │
    ├── <HUD>                   ← 绝对定位，顶部悬浮
    └── <BattleUI>              ← 绝对定位，底部悬浮
```

HTML 覆盖层（HUD / BattleUI）通过 `absolute` 定位叠加在全屏 Canvas 之上，`pointer-events-none` 防止遮挡 3D 交互，仅交互元素恢复 `pointer-events-auto`。

---

## 数据流

```
data.ts
  └── questions / INITIAL_MONSTERS / 坐标常量
        │
        ▼
Game3DPage（状态中心）
  ├── props ──► ExploreContent ──► Player / Monster / Ground
  ├── props ──► BattleCanvas
  ├── props ──► HUD
  └── props ──► BattleUI ──► onAnswer / onContinue ──► Game3DPage（回调）
```

单向数据流：状态从 `Game3DPage` 向下传递，事件通过回调向上冒泡。

---

## 关键技术决策

| 决策 | 原因 |
|------|------|
| 所有游戏状态集中在 `Game3DPage` | 避免跨组件状态同步问题，单一数据源 |
| `GameState` 使用 discriminated union | 穷举所有状态，编译期防止非法状态 |
| 静态数据提取到 `data.ts` | 与运行时状态分离，便于独立修改题库和地图 |
| 无全局状态管理库（无 Redux/Zustand） | 当前规模无需，`useState` 已足够 |
| HUD / BattleUI 为无状态组件 | 便于测试，渲染逻辑与业务逻辑解耦 |
| 不使用 localStorage | 当前为原型阶段，保持简单；持久化可按需添加 |
