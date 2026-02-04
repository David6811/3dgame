import Phaser from 'phaser'
import { isoToScreen, screenToIso, TILE_WIDTH, TILE_HEIGHT } from '../utils/isometric'

export class BuildingInteriorScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private targetIsoX = 7
  private targetIsoY = 7
  private playerIsoX = 7
  private playerIsoY = 7
  private buildingName = ''

  public onExitBuilding?: () => void

  private gridWidth = 15
  private gridHeight = 15
  private offsetX = 0
  private offsetY = 0

  constructor() {
    super({ key: 'BuildingInteriorScene' })
  }

  init(data: { buildingName: string }) {
    this.buildingName = data.buildingName || '房屋'
  }

  preload() {
    this.load.image('wood_floor', '/assets/tiles/extracted/road_0.png')
  }

  create() {
    const { width, height } = this.scale
    this.offsetX = width / 2
    this.offsetY = 150

    // 室内背景
    const bg = this.add.graphics()
    bg.fillGradientStyle(0x2d1f1f, 0x2d1f1f, 0x1a1210, 0x1a1210, 1)
    bg.fillRect(0, 0, width, height)
    bg.setScrollFactor(0)

    this.createFloor()
    this.createWalls()
    this.createFurniture()
    this.createExitDoor()
    this.createPlayer()

    // 点击移动
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
      const iso = screenToIso(worldPoint.x, worldPoint.y, this.offsetX, this.offsetY)
      this.targetIsoX = Phaser.Math.Clamp(iso.isoX, 1, this.gridWidth - 2)
      this.targetIsoY = Phaser.Math.Clamp(iso.isoY, 1, this.gridHeight - 2)
    })

    // 相机
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1)

    // 建筑名称
    this.add.text(width / 2, 20, `🏠 ${this.buildingName}`, {
      fontSize: '18px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1000)

    // 提示
    this.add.text(width / 2, height - 30, '点击门口离开', {
      fontSize: '14px',
      color: '#aaaaaa',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1000)
  }

  createFloor() {
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        const pos = isoToScreen(x, y, this.offsetX, this.offsetY)

        // 木地板用棋盘格图案
        const g = this.add.graphics()
        const color = (x + y) % 2 === 0 ? 0x8b4513 : 0x6b3510
        g.fillStyle(color)
        g.beginPath()
        g.moveTo(pos.x, pos.y - TILE_HEIGHT / 2)
        g.lineTo(pos.x + TILE_WIDTH / 2, pos.y)
        g.lineTo(pos.x, pos.y + TILE_HEIGHT / 2)
        g.lineTo(pos.x - TILE_WIDTH / 2, pos.y)
        g.closePath()
        g.fill()
        g.setDepth(0)
      }
    }
  }

  createWalls() {
    const wallHeight = 150
    const g = this.add.graphics()

    // 北墙
    for (let x = 0; x < this.gridWidth; x++) {
      const pos = isoToScreen(x, 0, this.offsetX, this.offsetY)
      this.drawWallSegment(g, pos.x, pos.y, wallHeight, 0xd4c4a8, 'north')
    }

    // 西墙
    for (let y = 0; y < this.gridHeight; y++) {
      const pos = isoToScreen(0, y, this.offsetX, this.offsetY)
      this.drawWallSegment(g, pos.x, pos.y, wallHeight, 0xc9b99d, 'west')
    }

    g.setDepth(1)
  }

  drawWallSegment(g: Phaser.GameObjects.Graphics, x: number, y: number, h: number, color: number, side: string) {
    if (side === 'north') {
      // 北墙 - 面向南
      g.fillStyle(color)
      g.beginPath()
      g.moveTo(x - TILE_WIDTH / 2, y)
      g.lineTo(x, y - TILE_HEIGHT / 2)
      g.lineTo(x, y - TILE_HEIGHT / 2 - h)
      g.lineTo(x - TILE_WIDTH / 2, y - h)
      g.closePath()
      g.fill()
    } else {
      // 西墙 - 面向东
      g.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(10).color)
      g.beginPath()
      g.moveTo(x - TILE_WIDTH / 2, y)
      g.lineTo(x, y + TILE_HEIGHT / 2)
      g.lineTo(x, y + TILE_HEIGHT / 2 - h)
      g.lineTo(x - TILE_WIDTH / 2, y - h)
      g.closePath()
      g.fill()
    }
  }

  createFurniture() {
    // 桌子
    this.createTable(7, 5)

    // 椅子
    this.createChair(6, 5)
    this.createChair(8, 5)

    // 柜子
    this.createCabinet(3, 2)
    this.createCabinet(11, 2)

    // 床
    this.createBed(12, 10)

    // 花瓶
    this.createVase(2, 3)
    this.createVase(12, 3)
  }

  createTable(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const table = this.add.graphics()

    // 桌面
    table.fillStyle(0x654321)
    table.beginPath()
    table.moveTo(0, -40)
    table.lineTo(60, -20)
    table.lineTo(0, 0)
    table.lineTo(-60, -20)
    table.closePath()
    table.fill()

    // 桌腿
    table.fillStyle(0x4a3020)
    table.fillRect(-50, -18, 8, 35)
    table.fillRect(42, -18, 8, 35)
    table.fillRect(-5, 0, 8, 35)

    table.setPosition(pos.x, groundY)
    table.setDepth(pos.y + 50)
  }

  createChair(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const chair = this.add.graphics()

    // 座面
    chair.fillStyle(0x8b4513)
    chair.beginPath()
    chair.moveTo(0, -25)
    chair.lineTo(20, -15)
    chair.lineTo(0, -5)
    chair.lineTo(-20, -15)
    chair.closePath()
    chair.fill()

    // 靠背
    chair.fillStyle(0x654321)
    chair.fillRect(-18, -55, 6, 35)
    chair.fillRect(12, -55, 6, 35)
    chair.fillRect(-18, -55, 36, 6)

    // 腿
    chair.fillStyle(0x4a3020)
    chair.fillRect(-18, -12, 4, 25)
    chair.fillRect(14, -12, 4, 25)

    chair.setPosition(pos.x, groundY)
    chair.setDepth(pos.y + 30)
  }

  createCabinet(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const cabinet = this.add.graphics()

    // 柜体
    cabinet.fillStyle(0x8b4513)
    cabinet.fillRect(-30, -100, 60, 100)

    // 门
    cabinet.fillStyle(0x654321)
    cabinet.fillRect(-25, -95, 22, 90)
    cabinet.fillRect(3, -95, 22, 90)

    // 把手
    cabinet.fillStyle(0xffd700)
    cabinet.fillCircle(-8, -50, 4)
    cabinet.fillCircle(8, -50, 4)

    cabinet.setPosition(pos.x, groundY)
    cabinet.setDepth(pos.y + 100)
  }

  createBed(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const bed = this.add.graphics()

    // 床架
    bed.fillStyle(0x654321)
    bed.beginPath()
    bed.moveTo(0, -20)
    bed.lineTo(80, 20)
    bed.lineTo(0, 60)
    bed.lineTo(-80, 20)
    bed.closePath()
    bed.fill()

    // 床垫
    bed.fillStyle(0xffefd5)
    bed.beginPath()
    bed.moveTo(0, -30)
    bed.lineTo(70, 5)
    bed.lineTo(0, 40)
    bed.lineTo(-70, 5)
    bed.closePath()
    bed.fill()

    // 枕头
    bed.fillStyle(0xffe4e1)
    bed.beginPath()
    bed.moveTo(-40, -5)
    bed.lineTo(-10, 10)
    bed.lineTo(-40, 25)
    bed.lineTo(-55, 10)
    bed.closePath()
    bed.fill()

    // 被子
    bed.fillStyle(0x8b0000)
    bed.beginPath()
    bed.moveTo(0, 5)
    bed.lineTo(60, 30)
    bed.lineTo(0, 45)
    bed.lineTo(-30, 25)
    bed.closePath()
    bed.fill()

    bed.setPosition(pos.x, groundY)
    bed.setDepth(pos.y + 80)
  }

  createVase(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const vase = this.add.graphics()

    // 花瓶
    vase.fillStyle(0x4169e1)
    vase.beginPath()
    vase.moveTo(-15, 0)
    vase.lineTo(-20, -30)
    vase.lineTo(-10, -50)
    vase.lineTo(10, -50)
    vase.lineTo(20, -30)
    vase.lineTo(15, 0)
    vase.closePath()
    vase.fill()

    // 花
    vase.fillStyle(0xff69b4)
    vase.fillCircle(-5, -65, 10)
    vase.fillCircle(8, -70, 8)
    vase.fillCircle(0, -75, 9)

    // 叶子
    vase.fillStyle(0x228b22)
    vase.fillEllipse(-12, -55, 8, 15)
    vase.fillEllipse(12, -58, 8, 12)

    vase.setPosition(pos.x, groundY)
    vase.setDepth(pos.y + 80)
  }

  createExitDoor() {
    const pos = isoToScreen(7, 14, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const door = this.add.container(pos.x, groundY)

    const g = this.add.graphics()

    // 门框
    g.fillStyle(0x8b4513)
    g.fillRect(-40, -100, 80, 100)

    // 门
    g.fillStyle(0x654321)
    g.fillRect(-35, -95, 70, 95)

    // 门把手
    g.fillStyle(0xffd700)
    g.fillCircle(25, -50, 6)

    // 出口文字
    door.add(g)

    const exitText = this.add.text(0, -120, '[ 出口 ]', {
      fontSize: '14px',
      color: '#00ff00',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    door.add(exitText)

    door.setDepth(pos.y + 100)

    // 点击离开
    door.setSize(80, 120)
    door.setInteractive({ useHandCursor: true })
    door.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation()
      this.onExitBuilding?.()
    })
  }

  createPlayer() {
    const pos = isoToScreen(this.playerIsoX, this.playerIsoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    this.player = this.add.container(pos.x, groundY)

    const shadow = this.add.ellipse(0, 5, 40, 20, 0x000000, 0.3)
    this.player.add(shadow)

    const g = this.add.graphics()
    // 身体 - 粉色连衣裙
    g.fillStyle(0xff69b4)
    g.fillRoundedRect(-16, -52, 32, 55, 10)
    // 裙摆
    g.fillStyle(0xff85c1)
    g.fillTriangle(-20, 0, 20, 0, 0, 12)
    // 腰带
    g.fillStyle(0xffffff)
    g.fillRect(-18, -24, 36, 5)
    // 头
    g.fillStyle(0xffdbac)
    g.fillCircle(0, -72, 20)
    // 长发 - 棕色双马尾
    g.fillStyle(0x8b4513)
    g.fillCircle(0, -80, 16)
    g.fillEllipse(-22, -58, 10, 28)
    g.fillEllipse(-24, -38, 8, 20)
    g.fillEllipse(22, -58, 10, 28)
    g.fillEllipse(24, -38, 8, 20)
    // 刘海
    g.fillRect(-14, -90, 28, 10)
    // 蝴蝶结发饰
    g.fillStyle(0xff1493)
    g.fillTriangle(-6, -96, 0, -90, -12, -90)
    g.fillTriangle(6, -96, 0, -90, 12, -90)
    g.fillCircle(0, -92, 3)
    // 眼睛 - 大而可爱
    g.fillStyle(0x000000)
    g.fillCircle(-6, -75, 4)
    g.fillCircle(6, -75, 4)
    // 眼睛高光
    g.fillStyle(0xffffff)
    g.fillCircle(-5, -76, 1.5)
    g.fillCircle(7, -76, 1.5)
    // 腮红
    g.fillStyle(0xffb6c1, 0.5)
    g.fillCircle(-12, -70, 4)
    g.fillCircle(12, -70, 4)
    // 嘴 - 微笑
    g.fillStyle(0xff6b6b)
    g.fillEllipse(0, -66, 5, 2.5)

    this.player.add(g)

    const name = this.add.text(0, -108, 'Livia', {
      fontSize: '14px',
      color: '#00ffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    this.player.add(name)

    this.player.setDepth(10000)
  }

  update() {
    const dx = this.targetIsoX - this.playerIsoX
    const dy = this.targetIsoY - this.playerIsoY
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist > 0.1) {
      const speed = 0.15
      this.playerIsoX += (dx / dist) * speed
      this.playerIsoY += (dy / dist) * speed
      const pos = isoToScreen(this.playerIsoX, this.playerIsoY, this.offsetX, this.offsetY)
      const groundY = pos.y + TILE_HEIGHT / 2
      this.player.setPosition(pos.x, groundY)
      this.player.setDepth(pos.y + 100)
    }

    // 靠近门口自动离开
    const doorDist = Math.sqrt(Math.pow(this.playerIsoX - 7, 2) + Math.pow(this.playerIsoY - 14, 2))
    if (doorDist < 1) {
      this.onExitBuilding?.()
    }
  }
}
