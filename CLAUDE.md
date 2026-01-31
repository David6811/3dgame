# CLAUDE.md

## Project

**汉字启蒙** - 儿童中文识字学习平台

技术栈：React + Vite + TypeScript + Tailwind CSS v4 + Shadcn/UI

架构文档：`docs/architecture/`

## Commands

```bash
npm run dev      # Start development server
npm run build    # TypeScript check + production build
npm run lint     # Run ESLint
```

## Code Style

- Data / Calculation / Action 分离
- 用 discriminated union 表达状态
- Shadcn/UI 组件：`npx shadcn@latest add <component>`
- Path alias：`@` → `src/`
