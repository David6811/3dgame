# Supabase Storage 配置

## Bucket

- **名称**: `media`
- **用途**: 存放视频和图片

## 目录结构

```
media/
├── videos/     # 教学视频
└── images/     # 图片资源
```

## RLS 策略

在 SQL Editor 执行：

```sql
-- 公开读写（开发阶段）
create policy "Allow public uploads" on storage.objects for insert with check (bucket_id = 'media');
create policy "Allow public read" on storage.objects for select using (bucket_id = 'media');
create policy "Allow public update" on storage.objects for update using (bucket_id = 'media');
create policy "Allow public delete" on storage.objects for delete using (bucket_id = 'media');
```

## URL 格式

```
https://{project}.supabase.co/storage/v1/object/public/media/videos/xxx.mp4
```

## 代码调用

```typescript
import { storageService } from '@/services'

// 获取 URL
storageService.getVideoUrl('xxx.mp4')  // media/videos/xxx.mp4
storageService.getImageUrl('xxx.jpg')  // media/images/xxx.jpg

// 上传
await storageService.upload('videos/xxx.mp4', file)
```
