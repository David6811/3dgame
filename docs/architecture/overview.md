# 汉字启蒙 - 架构概览

## 产品定位

儿童中文识字学习平台，以单字为学习单元。

## 学习流程

```
Video(引入) → Story(加深) → Game(巩固) → Rewards(激励)
```

## Key Concepts

- **Character (字)** - 学习的核心单元，一个汉字及其相关信息
- **Learning Flow** - 学习流程状态机
- **Reward** - 奖励系统，游戏成功后获得金币/物品
- **Progress** - 用户学习进度

## 目录结构

```
src/
├── components/
│   ├── ui/              # Shadcn/UI 基础组件
│   ├── learning/        # 学习流程组件
│   └── game/            # 游戏组件
├── domain/              # 领域模型 (Data)
├── services/            # 业务逻辑 (Calculation)
├── data/                # 静态数据（字库、故事）
├── lib/utils.ts
├── App.tsx
├── main.tsx
└── index.css
```

## 设计原则

1. **Separation**: Data / Calculation / Action 分离
2. **Type Safety**: 用 discriminated union 表达状态
3. **Child-friendly**: 大按钮、鲜艳颜色、即时反馈


supabase Database password:
FMUuZxDsozVAjoHL