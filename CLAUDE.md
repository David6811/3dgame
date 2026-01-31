# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A React application built with Vite, TypeScript, Tailwind CSS v4, and Shadcn/UI.

## Development Commands

```bash
npm run dev      # Start development server
npm run build    # TypeScript check + production build
npm run lint     # Run ESLint
npm run preview  # Preview production build
```

## Architecture

```
src/
├── components/
│   └── ui/          # Shadcn/UI components
├── lib/
│   └── utils.ts     # cn() utility for class merging
├── App.tsx          # Main application component
├── main.tsx         # Entry point
└── index.css        # Tailwind CSS with theme variables
```

## Shadcn/UI

- Components are added via `npx shadcn@latest add <component>`
- Configuration in `components.json`
- Uses `@` path alias pointing to `src/`
- Tailwind v4 uses `@theme` directive for CSS variables (not legacy tailwind.config.js)
