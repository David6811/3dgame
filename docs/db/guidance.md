# Supabase 数据库配置指南

## 1. 创建 Supabase 项目

1. 访问 [supabase.com](https://supabase.com) 并登录
2. 点击 "New Project" 创建新项目
3. 选择组织，填写项目名称和数据库密码
4. 选择离你最近的区域
5. 等待项目创建完成

## 2. 获取 API 密钥

在 Supabase Dashboard 中：

1. 进入 **Settings** > **API**
2. 复制以下信息：
   - **Project URL**: `https://your-project.supabase.co`
   - **anon public key**: `eyJhbGciOiJIUzI1NiIs...`

## 3. 配置环境变量

在项目根目录创建 `.env` 文件：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

> ⚠️ 注意：`.env` 文件已在 `.gitignore` 中，不会被提交到 Git

## 4. 创建数据库表

使用 Supabase 内置的 `auth.users` 进行用户认证，创建 `profiles` 表存储用户扩展信息。

在 Supabase Dashboard 中，进入 **SQL Editor**，执行以下 SQL：

```sql
-- ============================================
-- 用户资料表 (profiles)
-- 关联 Supabase Auth 的 auth.users
-- ============================================
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  nickname text,
  avatar_url text,
  coins int default 0,
  arrows int default 0,
  stars int default 0
);

comment on table profiles is '用户资料表，关联 auth.users';
comment on column profiles.id is '用户ID，与 auth.users.id 相同';
comment on column profiles.nickname is '用户昵称';
comment on column profiles.coins is '金币数量';
comment on column profiles.arrows is '箭的数量';
comment on column profiles.stars is '星星总数';

-- ============================================
-- 汉字表 (characters)
-- ============================================
create table characters (
  id uuid primary key default gen_random_uuid(),
  hanzi text not null unique,
  pinyin text not null,
  meaning text not null,
  stroke_count int not null,
  video_url text,
  "order" int not null
);

comment on table characters is '汉字信息表';
comment on column characters.hanzi is '汉字';
comment on column characters.pinyin is '拼音';
comment on column characters.meaning is '含义';
comment on column characters.stroke_count is '笔画数';
comment on column characters.video_url is '教学视频URL';
comment on column characters."order" is '显示顺序';

-- ============================================
-- 用户学习进度表 (user_progress)
-- ============================================
create table user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  character_id uuid references characters(id) on delete cascade,
  completed boolean default false,
  stars int default 0,
  completed_at timestamptz,
  unique(user_id, character_id)
);

comment on table user_progress is '用户学习进度表';
comment on column user_progress.completed is '是否完成学习';
comment on column user_progress.stars is '获得的星星数 (0-3)';
comment on column user_progress.completed_at is '完成时间';

-- ============================================
-- 开发阶段：禁用 RLS，全部公开访问
-- ============================================
alter table profiles enable row level security;
alter table characters enable row level security;
alter table user_progress enable row level security;

-- 所有表公开读写（仅开发阶段）
create policy "Public access" on profiles for all using (true) with check (true);
create policy "Public access" on characters for all using (true) with check (true);
create policy "Public access" on user_progress for all using (true) with check (true);

-- ============================================
-- 自动创建用户资料 (触发器)
-- 当新用户注册时自动创建 profiles 记录
-- ============================================
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, nickname)
  values (new.id, coalesce(new.raw_user_meta_data->>'nickname', '小学者'));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

## 5. 插入初始数据

```sql
-- 插入初始汉字数据
insert into characters (hanzi, pinyin, meaning, stroke_count, video_url, "order") values
  ('日', 'rì', '太阳，白天', 4, '/video/1.mp4', 1),
  ('月', 'yuè', '月亮，月份', 4, '/video/2.mp4', 2),
  ('山', 'shān', '山峰，高山', 3, '/video/3.mp4', 3),
  ('水', 'shuǐ', '水，液体', 4, '/video/4.mp4', 4),
  ('火', 'huǒ', '火焰，燃烧', 4, '/video/5.mp4', 5),
  ('土', 'tǔ', '土地，泥土', 3, '/video/6.mp4', 6);
```

## 6. 数据库结构图

```
┌─────────────────┐       ┌─────────────────┐
│   auth.users    │       │   characters    │
│   (Supabase)    │       ├─────────────────┤
├─────────────────┤       │ id (PK)         │
│ id (PK)         │       │ hanzi           │
│ email           │       │ pinyin          │
│ ...             │       │ meaning         │
└────────┬────────┘       │ stroke_count    │
         │                │ video_url       │
         │                │ order           │
┌────────┴────────┐       └────────┬────────┘
│    profiles     │                │
├─────────────────┤                │
│ id (PK/FK)      │                │
│ created_at      │                │
│ nickname        │                │
│ avatar_url      │                │
│ coins           │                │
│ arrows          │                │
│ stars           │                │
└────────┬────────┘                │
         │                         │
         │    ┌─────────────────┐  │
         └────┤  user_progress  ├──┘
              ├─────────────────┤
              │ id (PK)         │
              │ user_id (FK)    │
              │ character_id(FK)│
              │ completed       │
              │ stars           │
              │ completed_at    │
              └─────────────────┘
```

## 7. 使用示例

```typescript
import { supabase } from '@/lib/supabase'

// 用户登录 (邮箱)
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password'
})

// 用户注册
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'password',
  options: {
    data: { nickname: '小明' }
  }
})

// 获取当前用户
const { data: { user } } = await supabase.auth.getUser()

// 获取用户资料
const { data: profile } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', user.id)
  .single()

// 获取所有汉字
const { data: characters } = await supabase
  .from('characters')
  .select('*')
  .order('order')

// 获取用户进度
const { data: progress } = await supabase
  .from('user_progress')
  .select('*, characters(*)')
  .eq('user_id', user.id)

// 更新用户金币
await supabase
  .from('profiles')
  .update({ coins: newCoins })
  .eq('id', user.id)
```
