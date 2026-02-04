import Phaser from 'phaser'

// 等距坐标转换工具
export const TILE_WIDTH = 96
export const TILE_HEIGHT = 48

export function isoToScreen(isoX: number, isoY: number, offsetX: number, offsetY: number) {
  return {
    x: (isoX - isoY) * (TILE_WIDTH / 2) + offsetX,
    y: (isoX + isoY) * (TILE_HEIGHT / 2) + offsetY
  }
}

export function screenToIso(screenX: number, screenY: number, offsetX: number, offsetY: number) {
  const x = screenX - offsetX
  const y = screenY - offsetY
  return {
    isoX: (x / (TILE_WIDTH / 2) + y / (TILE_HEIGHT / 2)) / 2,
    isoY: (y / (TILE_HEIGHT / 2) - x / (TILE_WIDTH / 2)) / 2
  }
}

// 绘制等距菱形地砖
export function drawIsoTile(g: Phaser.GameObjects.Graphics, x: number, y: number, color: number, borderColor?: number) {
  g.fillStyle(color)
  g.beginPath()
  g.moveTo(x, y - TILE_HEIGHT / 2)
  g.lineTo(x + TILE_WIDTH / 2, y)
  g.lineTo(x, y + TILE_HEIGHT / 2)
  g.lineTo(x - TILE_WIDTH / 2, y)
  g.closePath()
  g.fill()
  if (borderColor !== undefined) {
    g.lineStyle(1, borderColor, 0.3)
    g.strokePath()
  }
}
