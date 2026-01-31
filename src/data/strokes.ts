// 汉字笔画数据
// path: SVG 路径
// startPoint: 笔画起点
// endPoint: 笔画终点

export const strokeData: Record<string, { path: string; startPoint: { x: number; y: number }; endPoint: { x: number; y: number } }[]> = {
  '日': [
    // 笔画1: 左竖
    {
      path: 'M 80 60 L 80 240',
      startPoint: { x: 80, y: 60 },
      endPoint: { x: 80, y: 240 }
    },
    // 笔画2: 横折（上横+右竖）
    {
      path: 'M 80 60 L 220 60 L 220 240',
      startPoint: { x: 80, y: 60 },
      endPoint: { x: 220, y: 240 }
    },
    // 笔画3: 中横
    {
      path: 'M 80 150 L 220 150',
      startPoint: { x: 80, y: 150 },
      endPoint: { x: 220, y: 150 }
    },
    // 笔画4: 下横
    {
      path: 'M 80 240 L 220 240',
      startPoint: { x: 80, y: 240 },
      endPoint: { x: 220, y: 240 }
    }
  ],
  '月': [
    // 笔画1: 撇
    {
      path: 'M 115 55 C 115 90 85 160 65 235',
      startPoint: { x: 115, y: 55 },
      endPoint: { x: 65, y: 235 }
    },
    // 笔画2: 横折钩
    {
      path: 'M 150 55 L 210 55 L 210 235 Q 190 255 170 245',
      startPoint: { x: 150, y: 55 },
      endPoint: { x: 170, y: 245 }
    },
    // 笔画3: 横
    {
      path: 'M 110 125 L 210 125',
      startPoint: { x: 110, y: 125 },
      endPoint: { x: 210, y: 125 }
    },
    // 笔画4: 横
    {
      path: 'M 110 185 L 210 185',
      startPoint: { x: 110, y: 185 },
      endPoint: { x: 210, y: 185 }
    }
  ]
}
