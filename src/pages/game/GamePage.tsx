import { useEffect, useRef, useState } from 'react'
import Phaser from 'phaser'

// 题目数据
const questions = [
  { character: '日', options: ['太阳', '月亮', '星星', '云朵'], answer: 0 },
  { character: '月', options: ['太阳', '月亮', '星星', '云朵'], answer: 1 },
  { character: '水', options: ['火焰', '土地', '水滴', '空气'], answer: 2 },
  { character: '火', options: ['火焰', '水滴', '土地', '空气'], answer: 0 },
  { character: '山', options: ['河流', '高山', '大海', '森林'], answer: 1 },
  { character: '木', options: ['石头', '大树', '河水', '火焰'], answer: 1 },
  { character: '土', options: ['天空', '大海', '土地', '森林'], answer: 2 },
  { character: '天', options: ['天空', '大地', '河流', '山峰'], answer: 0 },
  { character: '人', options: ['动物', '植物', '人类', '石头'], answer: 2 },
  { character: '口', options: ['眼睛', '嘴巴', '耳朵', '鼻子'], answer: 1 },
]

type GameState = 'city' | 'wilderness' | 'dragonland' | 'battle' | 'victory' | 'defeat' | 'talking'
type BattlePhase = 'question' | 'attack' | 'enemy-turn'
type MapType = 'city' | 'wilderness' | 'dragonland'

// 等距坐标转换工具
const TILE_WIDTH = 96
const TILE_HEIGHT = 48

function isoToScreen(isoX: number, isoY: number, offsetX: number, offsetY: number) {
  return {
    x: (isoX - isoY) * (TILE_WIDTH / 2) + offsetX,
    y: (isoX + isoY) * (TILE_HEIGHT / 2) + offsetY
  }
}

function screenToIso(screenX: number, screenY: number, offsetX: number, offsetY: number) {
  const x = screenX - offsetX
  const y = screenY - offsetY
  return {
    isoX: (x / (TILE_WIDTH / 2) + y / (TILE_HEIGHT / 2)) / 2,
    isoY: (y / (TILE_HEIGHT / 2) - x / (TILE_WIDTH / 2)) / 2
  }
}

// 绘制等距菱形地砖
function drawIsoTile(g: Phaser.GameObjects.Graphics, x: number, y: number, color: number, borderColor?: number) {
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

// ==================== 城内场景 (长安城) - 2.5D ====================
class CityScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private npcs: Phaser.GameObjects.Container[] = []
  private cityGate!: Phaser.GameObjects.Container
  private targetIsoX = 30
  private targetIsoY = 30
  private playerIsoX = 30
  private playerIsoY = 30
  private isTransitioning = false

  public onExitCity?: () => void
  public onTalkToNpc?: (npcName: string, dialogue: string) => void

  private gridWidth = 60
  private gridHeight = 60
  private offsetX = 0
  private offsetY = 0

  constructor() {
    super({ key: 'CityScene' })
  }

  create() {
    this.isTransitioning = false

    const { width, height } = this.scale
    this.offsetX = width / 2
    this.offsetY = 150

    // 天空背景
    const bg = this.add.graphics()
    bg.fillGradientStyle(0x87ceeb, 0x87ceeb, 0xffefd5, 0xffefd5, 1)
    bg.fillRect(0, 0, width * 2, height * 2)
    bg.setScrollFactor(0.3)

    this.createIsoGround()
    this.createBuildings()
    this.createNpcs()
    this.createCityGate()
    this.createPlayer()

    // 点击移动
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
      const iso = screenToIso(worldPoint.x, worldPoint.y, this.offsetX, this.offsetY)
      this.targetIsoX = Phaser.Math.Clamp(iso.isoX, 1, this.gridWidth - 2)
      this.targetIsoY = Phaser.Math.Clamp(iso.isoY, 1, this.gridHeight - 2)
    })

    // 相机设置
    const mapWidth = this.gridWidth * TILE_WIDTH
    const mapHeight = this.gridHeight * TILE_HEIGHT + 400
    this.cameras.main.setBounds(-mapWidth / 2, -100, mapWidth * 2, mapHeight)
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1)

    // 地图名称
    this.add.text(width / 2, 20, '🏯 长安城', {
      fontSize: '18px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1000)
  }

  createIsoGround() {
    const ground = this.add.graphics()

    // 绘制等距地面
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        const pos = isoToScreen(x, y, this.offsetX, this.offsetY)

        // 主街道 - 十字大街
        const isMainRoadV = x >= 28 && x <= 31  // 南北主街
        const isMainRoadH = y >= 28 && y <= 31  // 东西主街
        // 次要街道
        const isSecondRoadV1 = x >= 14 && x <= 16
        const isSecondRoadV2 = x >= 43 && x <= 45
        const isSecondRoadH1 = y >= 14 && y <= 16
        const isSecondRoadH2 = y >= 43 && y <= 45

        let color: number
        if (isMainRoadV || isMainRoadH) {
          color = 0xc9a66b + Phaser.Math.Between(0, 1) * 0x0a0a0a
        } else if (isSecondRoadV1 || isSecondRoadV2 || isSecondRoadH1 || isSecondRoadH2) {
          color = 0xb8956a + Phaser.Math.Between(0, 1) * 0x080808
        } else {
          color = 0x708090 + Phaser.Math.Between(0, 2) * 0x080808
        }

        drawIsoTile(ground, pos.x, pos.y, color, 0x505050)
      }
    }
  }

  createBuildings() {
    // ======== 中央府衙 (北面中央) ========
    this.createMainHall(30, 5)

    // ======== 西北区 - 居民区 ========
    this.createIsoPagoda(5, 5, '客栈')
    this.createIsoShop(8, 4, '药铺', 0xcc4444)
    this.createIsoShop(5, 8, '米店', 0xddaa44)
    this.createIsoHouse(10, 6)
    this.createIsoHouse(8, 10)
    this.createIsoHouse(4, 12)

    // ======== 东北区 - 商业区 ========
    this.createIsoPagoda(50, 5, '钱庄')
    this.createIsoShop(53, 4, '武器店', 0x4444cc)
    this.createIsoShop(48, 8, '盔甲店', 0x666688)
    this.createIsoShop(55, 8, '珠宝店', 0xffaa00)
    this.createIsoHouse(52, 11)
    this.createIsoHouse(47, 6)

    // ======== 西南区 - 文化区 ========
    this.createIsoPagoda(5, 50, '茶馆')
    this.createIsoShop(8, 48, '书院', 0x886644)
    this.createIsoTemple(4, 44, '城隍庙')
    this.createIsoShop(10, 52, '琴行', 0x996633)
    this.createIsoHouse(6, 54)
    this.createIsoHouse(12, 48)

    // ======== 东南区 - 娱乐区 ========
    this.createIsoPagoda(50, 50, '酒楼')
    this.createIsoShop(53, 48, '戏院', 0xcc4488)
    this.createIsoShop(48, 52, '赌坊', 0x44cc44)
    this.createIsoShop(55, 52, '青楼', 0xff6699)
    this.createIsoHouse(52, 55)
    this.createIsoHouse(47, 54)

    // ======== 中西区 ========
    this.createIsoPagoda(8, 25, '铁匠铺')
    this.createIsoShop(5, 22, '木材店', 0x8b4513)
    this.createIsoShop(10, 28, '染坊', 0x9944cc)
    this.createIsoHouse(4, 32)
    this.createIsoHouse(8, 35)
    this.createIsoTower(3, 28, '西望楼')

    // ======== 中东区 ========
    this.createIsoPagoda(52, 25, '当铺')
    this.createIsoShop(55, 22, '布庄', 0xcc44cc)
    this.createIsoShop(50, 28, '香料铺', 0xdd8844)
    this.createIsoHouse(56, 32)
    this.createIsoHouse(52, 35)
    this.createIsoTower(57, 28, '东望楼')

    // ======== 南区 - 市场区 ========
    this.createIsoShop(25, 50, '粮铺', 0xccaa44)
    this.createIsoShop(28, 52, '肉铺', 0xcc6644)
    this.createIsoShop(32, 50, '鱼铺', 0x4488cc)
    this.createIsoShop(35, 52, '菜铺', 0x44cc44)
    this.createIsoPagoda(30, 55, '客来居')

    // ======== 北区 - 官府区 ========
    this.createIsoShop(22, 8, '税务司', 0x666666)
    this.createIsoShop(38, 8, '刑部司', 0x444444)
    this.createIsoTemple(25, 3, '文庙')
    this.createIsoTemple(35, 3, '武庙')

    // ======== 中央广场周围 ========
    this.createIsoShop(22, 25, '茶水铺', 0x885522)
    this.createIsoShop(38, 25, '小吃店', 0xcc8844)
    this.createIsoShop(25, 38, '杂货铺', 0x668844)
    this.createIsoShop(35, 38, '绸缎庄', 0xaa4466)

    // ======== 装饰性建筑 ========
    this.createIsoWell(20, 30)
    this.createIsoWell(40, 30)
    this.createIsoWell(30, 20)
    this.createIsoWell(30, 40)

    // ======== 更多民居 ========
    for (let i = 0; i < 8; i++) {
      this.createIsoHouse(18 + i * 3, 12)
      this.createIsoHouse(18 + i * 3, 47)
    }
    for (let i = 0; i < 6; i++) {
      this.createIsoHouse(12, 18 + i * 4)
      this.createIsoHouse(47, 18 + i * 4)
    }

    // 灯笼
    this.createLanterns()
  }

  createIsoHouse(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const house = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 30, 70, 35, 0x000000, 0.2)
    house.add(shadow)

    const g = this.add.graphics()
    // 墙
    g.fillStyle(0xe8dcc8)
    g.fillRect(-28, -50, 56, 60)
    // 门
    g.fillStyle(0x8b4513)
    g.fillRect(-10, -25, 20, 35)
    // 窗
    g.fillStyle(0x4a3728)
    g.fillRect(-24, -40, 12, 12)
    g.fillRect(12, -40, 12, 12)
    // 屋顶
    g.fillStyle(0x5a5a5a)
    g.fillTriangle(-38, -50, 0, -80, 38, -50)

    house.add(g)
    house.setDepth(pos.y + 50)
  }

  createIsoTemple(isoX: number, isoY: number, name: string) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const temple = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 50, 130, 65, 0x000000, 0.2)
    temple.add(shadow)

    const g = this.add.graphics()
    // 台基
    g.fillStyle(0x808080)
    g.beginPath()
    g.moveTo(0, 20)
    g.lineTo(65, 52)
    g.lineTo(0, 85)
    g.lineTo(-65, 52)
    g.closePath()
    g.fill()
    // 墙
    g.fillStyle(0xf5e6d3)
    g.fillRect(-50, -80, 100, 100)
    // 柱子
    g.fillStyle(0xcc0000)
    g.fillRect(-46, -72, 10, 85)
    g.fillRect(36, -72, 10, 85)
    // 门
    g.fillStyle(0x660000)
    g.fillRect(-20, -40, 40, 52)
    // 屋顶 - 双层
    g.fillStyle(0x8b0000)
    g.fillTriangle(-65, -80, 0, -120, 65, -80)
    g.fillStyle(0xa00000)
    g.fillTriangle(-45, -120, 0, -150, 45, -120)
    // 屋脊装饰
    g.fillStyle(0xffd700)
    g.fillCircle(0, -150, 8)
    g.fillCircle(-55, -80, 5)
    g.fillCircle(55, -80, 5)

    temple.add(g)

    const nameText = this.add.text(0, -165, name, {
      fontSize: '14px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    temple.add(nameText)

    temple.setDepth(pos.y + 120)
  }

  createIsoTower(isoX: number, isoY: number, name: string) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const tower = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 40, 80, 40, 0x000000, 0.2)
    tower.add(shadow)

    const g = this.add.graphics()
    // 基座
    g.fillStyle(0x707070)
    g.fillRect(-30, -20, 60, 60)
    // 一层
    g.fillStyle(0xf5deb3)
    g.fillRect(-28, -70, 56, 55)
    g.fillStyle(0x8b0000)
    g.fillTriangle(-40, -70, 0, -95, 40, -70)
    // 二层
    g.fillStyle(0xf5deb3)
    g.fillRect(-22, -125, 44, 40)
    g.fillStyle(0x8b0000)
    g.fillTriangle(-32, -125, 0, -150, 32, -125)
    // 三层
    g.fillStyle(0xf5deb3)
    g.fillRect(-16, -175, 32, 32)
    g.fillStyle(0x8b0000)
    g.fillTriangle(-24, -175, 0, -200, 24, -175)
    // 塔尖
    g.fillStyle(0xffd700)
    g.fillTriangle(-8, -200, 0, -230, 8, -200)

    tower.add(g)

    const nameText = this.add.text(0, -245, name, {
      fontSize: '12px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    tower.add(nameText)

    tower.setDepth(pos.y + 200)
  }

  createIsoWell(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const well = this.add.container(pos.x, pos.y)

    const g = this.add.graphics()
    // 井台
    g.fillStyle(0x808080)
    g.fillEllipse(0, 0, 50, 30)
    // 井口
    g.fillStyle(0x2a2a2a)
    g.fillEllipse(0, -5, 30, 18)
    // 井架
    g.fillStyle(0x8b4513)
    g.fillRect(-3, -50, 6, 50)
    g.fillRect(-20, -55, 40, 5)
    // 水桶
    g.fillStyle(0x654321)
    g.fillRect(12, -45, 8, 12)

    well.add(g)
    well.setDepth(pos.y + 20)
  }

  createIsoPagoda(isoX: number, isoY: number, name: string) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const building = this.add.container(pos.x, pos.y)

    // 影子
    const shadow = this.add.ellipse(0, 45, 120, 60, 0x000000, 0.2)
    building.add(shadow)

    const g = this.add.graphics()

    // 台基 - 等距
    g.fillStyle(0x808080)
    g.beginPath()
    g.moveTo(0, 15)
    g.lineTo(60, 45)
    g.lineTo(0, 75)
    g.lineTo(-60, 45)
    g.closePath()
    g.fill()

    // 墙壁
    g.fillStyle(0xf5deb3)
    g.fillRect(-45, -90, 90, 105)

    // 柱子
    g.fillStyle(0xcc0000)
    g.fillRect(-42, -82, 12, 90)
    g.fillRect(30, -82, 12, 90)

    // 门
    g.fillStyle(0x8b4513)
    g.fillRect(-18, -45, 36, 52)

    // 屋顶
    g.fillStyle(0x8b0000)
    g.fillTriangle(-75, -90, 0, -150, 75, -90)
    // 翘角
    g.fillStyle(0xa00000)
    g.fillTriangle(-75, -90, -90, -82, -67, -90)
    g.fillTriangle(75, -90, 90, -82, 67, -90)
    // 屋脊
    g.fillStyle(0xffd700)
    g.fillCircle(0, -150, 8)

    building.add(g)

    // 招牌
    const nameText = this.add.text(0, -170, name, {
      fontSize: '14px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    building.add(nameText)

    building.setDepth(pos.y + 100)
  }

  createIsoShop(isoX: number, isoY: number, name: string, color: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const shop = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 38, 90, 45, 0x000000, 0.2)
    shop.add(shadow)

    const g = this.add.graphics()

    // 台基
    g.fillStyle(0x707070)
    g.beginPath()
    g.moveTo(0, 8)
    g.lineTo(45, 30)
    g.lineTo(0, 52)
    g.lineTo(-45, 30)
    g.closePath()
    g.fill()

    // 墙
    g.fillStyle(0xdeb887)
    g.fillRect(-38, -60, 76, 68)

    // 柜台
    g.fillStyle(color)
    g.fillRect(-30, -22, 60, 30)

    // 屋顶
    g.fillStyle(0x4a4a4a)
    g.fillTriangle(-52, -60, 0, -98, 52, -60)

    shop.add(g)

    const nameText = this.add.text(0, -112, name, {
      fontSize: '13px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5)
    shop.add(nameText)

    shop.setDepth(pos.y + 70)
  }

  createMainHall(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const hall = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 75, 210, 105, 0x000000, 0.2)
    hall.add(shadow)

    const g = this.add.graphics()

    // 高台
    g.fillStyle(0x808080)
    g.beginPath()
    g.moveTo(0, 30)
    g.lineTo(105, 82)
    g.lineTo(0, 135)
    g.lineTo(-105, 82)
    g.closePath()
    g.fill()

    // 主殿
    g.fillStyle(0xf5deb3)
    g.fillRect(-82, -120, 165, 150)

    // 柱子
    g.fillStyle(0xcc0000)
    g.fillRect(-75, -112, 15, 135)
    g.fillRect(60, -112, 15, 135)
    g.fillRect(-30, -112, 12, 135)
    g.fillRect(18, -112, 12, 135)

    // 门
    g.fillStyle(0x8b0000)
    g.fillRect(-22, -75, 45, 98)

    // 三层屋顶
    g.fillStyle(0xffd700)
    g.fillTriangle(-105, -120, 0, -180, 105, -120)
    g.fillTriangle(-75, -180, 0, -225, 75, -180)
    g.fillStyle(0xff6600)
    g.fillTriangle(-45, -225, 0, -262, 45, -225)
    // 宝顶
    g.fillStyle(0xffd700)
    g.fillCircle(0, -270, 12)

    hall.add(g)

    // 匾额
    const plaque = this.add.graphics()
    plaque.fillStyle(0x8b0000)
    plaque.fillRoundedRect(-60, -157, 120, 33, 6)
    hall.add(plaque)

    const title = this.add.text(0, -141, '长安府衙', {
      fontSize: '18px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5)
    hall.add(title)

    hall.setDepth(pos.y + 150)
  }

  createLanterns() {
    const lanternPositions = [
      // 主街道灯笼
      { x: 26, y: 15 }, { x: 34, y: 15 },
      { x: 26, y: 25 }, { x: 34, y: 25 },
      { x: 26, y: 35 }, { x: 34, y: 35 },
      { x: 26, y: 45 }, { x: 34, y: 45 },
      { x: 15, y: 26 }, { x: 15, y: 34 },
      { x: 45, y: 26 }, { x: 45, y: 34 },
      // 府衙前
      { x: 25, y: 10 }, { x: 35, y: 10 },
      // 城门口
      { x: 26, y: 56 }, { x: 34, y: 56 },
    ]

    lanternPositions.forEach(p => {
      const pos = isoToScreen(p.x, p.y, this.offsetX, this.offsetY)
      const lantern = this.add.container(pos.x, pos.y)

      const g = this.add.graphics()
      // 杆
      g.fillStyle(0x8b4513)
      g.fillRect(-3, -75, 6, 75)
      // 灯笼
      g.fillStyle(0xff0000)
      g.fillEllipse(0, -98, 24, 30)
      g.fillStyle(0xffd700)
      g.fillRect(-12, -120, 24, 6)
      g.fillRect(-12, -75, 24, 6)
      g.fillRect(-2, -69, 4, 15)
      lantern.add(g)

      lantern.setDepth(pos.y)
    })
  }

  createNpcs() {
    const npcData = [
      // 西北区
      { x: 6, y: 6, name: '老板娘', color: 0xff69b4, dialogue: '欢迎光临客栈！远道而来的少侠，要不要歇歇脚？' },
      { x: 9, y: 5, name: '药师', color: 0x44aa44, dialogue: '本店有上好的金创药，保证药到病除！' },
      // 东北区
      { x: 51, y: 6, name: '掌柜', color: 0xdaa520, dialogue: '本钱庄童叟无欺，汇通天下！' },
      { x: 54, y: 5, name: '铁匠', color: 0x666666, dialogue: '想要好兵器？那得先学好本领！' },
      // 府衙
      { x: 30, y: 10, name: '守卫', color: 0x4169e1, dialogue: '城外妖怪作乱，少侠可要小心！' },
      { x: 28, y: 8, name: '官员', color: 0x8b0000, dialogue: '本官奉命镇守长安，有何贵干？' },
      // 西南区
      { x: 6, y: 51, name: '茶博士', color: 0x228b22, dialogue: '来一壶好茶，听我讲讲城里的趣事？' },
      { x: 9, y: 49, name: '书生', color: 0x4488cc, dialogue: '读书破万卷，下笔如有神！' },
      // 东南区
      { x: 51, y: 51, name: '店小二', color: 0xcc8844, dialogue: '客官里边请！本店好酒好菜管够！' },
      { x: 54, y: 49, name: '艺人', color: 0xcc44aa, dialogue: '今晚有好戏，客官要来看吗？' },
      // 中央区域
      { x: 25, y: 30, name: '商贩', color: 0xaa8844, dialogue: '新鲜的瓜果蔬菜，便宜卖了！' },
      { x: 35, y: 30, name: '货郎', color: 0x886644, dialogue: '针头线脑，应有尽有！' },
      // 南门
      { x: 30, y: 55, name: '门卫', color: 0x4444aa, dialogue: '出城往南，小心山贼野兽！' },
      // 其他区域
      { x: 10, y: 26, name: '铁匠学徒', color: 0x555555, dialogue: '师傅说我还要再练三年...' },
      { x: 50, y: 26, name: '账房先生', color: 0x776655, dialogue: '算盘一响，黄金万两！' },
    ]

    npcData.forEach(data => {
      const npc = this.createNpc(data.x, data.y, data.name, data.color, data.dialogue)
      this.npcs.push(npc)
    })
  }

  createNpc(isoX: number, isoY: number, name: string, color: number, dialogue: string): Phaser.GameObjects.Container {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const npc = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 22, 45, 22, 0x000000, 0.3)
    npc.add(shadow)

    const g = this.add.graphics()
    // 身体
    g.fillStyle(color)
    g.fillRoundedRect(-15, -52, 30, 52, 8)
    // 头
    g.fillStyle(0xffdbac)
    g.fillCircle(0, -72, 18)
    // 发髻
    g.fillStyle(0x333333)
    g.fillCircle(0, -87, 10)
    // 眼睛
    g.fillStyle(0x000000)
    g.fillCircle(-6, -74, 3)
    g.fillCircle(6, -74, 3)
    npc.add(g)

    const nameText = this.add.text(0, -110, name, {
      fontSize: '13px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    npc.add(nameText)

    npc.setData('name', name)
    npc.setData('dialogue', dialogue)
    npc.setData('isoX', isoX)
    npc.setData('isoY', isoY)
    npc.setDepth(pos.y + 50)

    // 动画
    this.tweens.add({
      targets: npc,
      y: pos.y - 5,
      duration: 1500 + Math.random() * 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })

    return npc
  }

  createCityGate() {
    const pos = isoToScreen(30, 58, this.offsetX, this.offsetY)
    this.cityGate = this.add.container(pos.x, pos.y)

    const g = this.add.graphics()

    // 城墙
    g.fillStyle(0x808080)
    g.fillRect(-150, -90, 300, 120)

    // 城墙装饰
    g.fillStyle(0x707070)
    for (let i = -140; i < 140; i += 30) {
      g.fillRect(i, -100, 20, 15)
    }

    // 门洞
    g.fillStyle(0x2d1f1f)
    g.fillRect(-55, -65, 110, 95)

    // 匾额
    g.fillStyle(0x8b0000)
    g.fillRoundedRect(-55, -115, 110, 35, 8)

    this.cityGate.add(g)

    const gateText = this.add.text(0, -98, '南城门', {
      fontSize: '16px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5)
    this.cityGate.add(gateText)

    const hint = this.add.text(0, 55, '[ 出城 ]', {
      fontSize: '14px',
      color: '#00ff00',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setVisible(false)
    this.cityGate.add(hint)
    this.cityGate.setData('hint', hint)
    this.cityGate.setData('isoX', 30)
    this.cityGate.setData('isoY', 58)

    this.cityGate.setDepth(pos.y + 100)
  }

  createPlayer() {
    const pos = isoToScreen(this.playerIsoX, this.playerIsoY, this.offsetX, this.offsetY)
    this.player = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 22, 45, 22, 0x000000, 0.3)
    this.player.add(shadow)

    const g = this.add.graphics()
    this.drawPlayer(g)
    this.player.add(g)

    const name = this.add.text(0, -105, '少侠', {
      fontSize: '14px',
      color: '#00ffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    this.player.add(name)

    this.player.setDepth(10000)
  }

  drawPlayer(g: Phaser.GameObjects.Graphics) {
    g.clear()
    // 身体
    g.fillStyle(0x4488ff)
    g.fillRoundedRect(-15, -52, 30, 52, 8)
    // 腰带
    g.fillStyle(0xffd700)
    g.fillRect(-16, -22, 32, 8)
    // 头
    g.fillStyle(0xffdbac)
    g.fillCircle(0, -72, 20)
    // 发髻
    g.fillStyle(0x333333)
    g.fillCircle(0, -90, 12)
    g.fillRect(-3, -98, 6, 12)
    // 眼睛
    g.fillStyle(0x000000)
    g.fillCircle(-6, -75, 3)
    g.fillCircle(6, -75, 3)
    // 嘴
    g.fillStyle(0xff6b6b)
    g.fillEllipse(0, -66, 6, 3)
  }

  setPlayerPosition(isoX: number, isoY: number) {
    this.playerIsoX = isoX
    this.playerIsoY = isoY
    this.targetIsoX = isoX
    this.targetIsoY = isoY
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    this.player.setPosition(pos.x, pos.y)
  }

  update() {
    if (this.isTransitioning) return

    // 平滑移动到点击位置
    const dx = this.targetIsoX - this.playerIsoX
    const dy = this.targetIsoY - this.playerIsoY
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist > 0.1) {
      const speed = 0.2  // 增加速度适应大地图
      this.playerIsoX += (dx / dist) * speed
      this.playerIsoY += (dy / dist) * speed

      const pos = isoToScreen(this.playerIsoX, this.playerIsoY, this.offsetX, this.offsetY)
      this.player.setPosition(pos.x, pos.y)
      this.player.setDepth(pos.y + 100)
    }

    // 检测 NPC
    this.npcs.forEach(npc => {
      if (this.isTransitioning || !npc) return
      const npcIsoX = npc.getData('isoX') as number
      const npcIsoY = npc.getData('isoY') as number
      const d = Math.sqrt(Math.pow(this.playerIsoX - npcIsoX, 2) + Math.pow(this.playerIsoY - npcIsoY, 2))
      if (d < 2) {
        this.onTalkToNpc?.(npc.getData('name'), npc.getData('dialogue'))
      }
    })

    // 检测城门
    if (!this.cityGate) return
    const gateIsoX = this.cityGate.getData('isoX') as number
    const gateIsoY = this.cityGate.getData('isoY') as number
    const gateDist = Math.sqrt(Math.pow(this.playerIsoX - gateIsoX, 2) + Math.pow(this.playerIsoY - gateIsoY, 2))
    const hint = this.cityGate.getData('hint') as Phaser.GameObjects.Text

    if (gateDist < 3) {
      hint?.setVisible(true)
      if (gateDist < 1.5 && !this.isTransitioning) {
        this.isTransitioning = true
        this.onExitCity?.()
      }
    } else {
      hint?.setVisible(false)
    }
  }
}

// ==================== 野外场景 - 2.5D ====================
class WildernessScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private monsters: Phaser.GameObjects.Container[] = []
  private cityEntrance!: Phaser.GameObjects.Container
  private dragonGate!: Phaser.GameObjects.Container
  private playerIsoX = 15
  private playerIsoY = 2
  private targetIsoX = 15
  private targetIsoY = 2
  private isTransitioning = false  // 防止重复触发场景切换
  private battleCooldown = false   // 战斗后冷却，防止立刻再次进入战斗

  public onBattleStart?: (monsterType: string) => void
  public onEnterCity?: () => void
  public onEnterDragonLand?: () => void

  private gridWidth = 30
  private gridHeight = 25
  private offsetX = 0
  private offsetY = 0

  constructor() {
    super({ key: 'WildernessScene' })
  }

  create() {
    this.isTransitioning = false  // 重置标志
    this.battleCooldown = false

    const { width, height } = this.scale
    this.offsetX = width / 2
    this.offsetY = 100

    // 天空
    const bg = this.add.graphics()
    bg.fillGradientStyle(0x87ceeb, 0x87ceeb, 0x98fb98, 0x98fb98, 1)
    bg.fillRect(0, 0, width * 2, height * 2)
    bg.setScrollFactor(0.3)

    this.createIsoGround()
    this.createDecorations()
    this.createCityEntrance()
    this.createDragonGate()
    this.createMonsters()
    this.createPlayer()

    // 点击移动
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
      const iso = screenToIso(worldPoint.x, worldPoint.y, this.offsetX, this.offsetY)
      this.targetIsoX = Phaser.Math.Clamp(iso.isoX, 1, this.gridWidth - 2)
      this.targetIsoY = Phaser.Math.Clamp(iso.isoY, 1, this.gridHeight - 2)
    })

    const mapWidth = this.gridWidth * TILE_WIDTH
    const mapHeight = this.gridHeight * TILE_HEIGHT + 400
    this.cameras.main.setBounds(-mapWidth / 2, -100, mapWidth * 2, mapHeight)
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1)

    this.add.text(width / 2, 20, '🌲 城外野林', {
      fontSize: '18px',
      color: '#90ee90',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1000)
  }

  createIsoGround() {
    const ground = this.add.graphics()

    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        const pos = isoToScreen(x, y, this.offsetX, this.offsetY)

        // 路径
        const isPath = (x >= 13 && x <= 16 && y <= 8) ||
                       (y >= 6 && y <= 8 && (x <= 16 || x >= 13))

        let color: number
        if (isPath) {
          color = 0xc9a66b + Phaser.Math.Between(0, 1) * 0x0a0a0a
        } else {
          color = 0x4a8a4a + Phaser.Math.Between(0, 3) * 0x080808
        }

        drawIsoTile(ground, pos.x, pos.y, color, isPath ? 0x8a7a5a : 0x3a6a3a)
      }
    }
  }

  createDecorations() {
    // 树木位置
    const treePositions = [
      { x: 2, y: 3 }, { x: 4, y: 2 }, { x: 3, y: 6 }, { x: 1, y: 8 },
      { x: 27, y: 3 }, { x: 25, y: 2 }, { x: 28, y: 6 }, { x: 26, y: 8 },
      { x: 5, y: 12 }, { x: 3, y: 15 }, { x: 6, y: 18 }, { x: 2, y: 20 },
      { x: 24, y: 12 }, { x: 26, y: 15 }, { x: 23, y: 18 }, { x: 27, y: 20 },
      { x: 10, y: 15 }, { x: 12, y: 18 }, { x: 17, y: 15 }, { x: 19, y: 18 },
      { x: 8, y: 22 }, { x: 21, y: 22 }, { x: 15, y: 23 },
    ]

    treePositions.forEach(p => this.createTree(p.x, p.y))

    // 石头
    const rockPositions = [
      { x: 6, y: 4 }, { x: 23, y: 4 },
      { x: 4, y: 10 }, { x: 25, y: 10 },
      { x: 8, y: 16 }, { x: 21, y: 16 },
    ]

    rockPositions.forEach(p => this.createRock(p.x, p.y))
  }

  createTree(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const tree = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(8, 38, 60, 30, 0x000000, 0.2)
    tree.add(shadow)

    const g = this.add.graphics()
    // 树干
    g.fillStyle(0x8b4513)
    g.fillRect(-8, -15, 16, 52)
    // 树冠
    const size = Phaser.Math.Between(38, 52)
    g.fillStyle(0x228b22)
    g.fillCircle(0, -45, size)
    g.fillStyle(0x2e8b2e)
    g.fillCircle(-15, -30, size * 0.6)
    g.fillCircle(15, -30, size * 0.6)
    g.fillStyle(0x32cd32)
    g.fillCircle(0, -68, size * 0.5)
    tree.add(g)

    tree.setDepth(pos.y)
  }

  createRock(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const rock = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(5, 22, 52, 27, 0x000000, 0.2)
    rock.add(shadow)

    const g = this.add.graphics()
    g.fillStyle(0x696969)
    g.fillEllipse(0, 0, 52, 38)
    g.fillStyle(0x808080)
    g.fillEllipse(-8, -12, 38, 27)
    g.fillStyle(0x909090)
    g.fillEllipse(8, -18, 22, 18)
    rock.add(g)

    rock.setDepth(pos.y)
  }

  createCityEntrance() {
    const pos = isoToScreen(15, 1, this.offsetX, this.offsetY)
    this.cityEntrance = this.add.container(pos.x, pos.y)

    const g = this.add.graphics()

    // 城墙
    g.fillStyle(0x808080)
    g.fillRect(-150, -60, 300, 90)

    // 门洞
    g.fillStyle(0x2d1f1f)
    g.fillRect(-52, -45, 105, 75)

    // 匾额
    g.fillStyle(0x8b0000)
    g.fillRoundedRect(-52, -82, 105, 30, 6)

    this.cityEntrance.add(g)

    const text = this.add.text(0, -68, '长安城', {
      fontSize: '14px',
      color: '#ffd700',
    }).setOrigin(0.5)
    this.cityEntrance.add(text)

    const hint = this.add.text(0, 45, '[ 进城 ]', {
      fontSize: '13px',
      color: '#00ff00',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setVisible(false)
    this.cityEntrance.add(hint)
    this.cityEntrance.setData('hint', hint)
    this.cityEntrance.setData('isoX', 15)
    this.cityEntrance.setData('isoY', 1)

    this.cityEntrance.setDepth(pos.y + 50)
  }

  createDragonGate() {
    const pos = isoToScreen(15, 23, this.offsetX, this.offsetY)
    this.dragonGate = this.add.container(pos.x, pos.y)

    const g = this.add.graphics()

    // 山体背景
    g.fillStyle(0x4a4a4a)
    g.fillTriangle(-120, 30, 0, -100, 120, 30)
    g.fillStyle(0x3a3a3a)
    g.fillTriangle(-80, 30, -20, -60, 40, 30)
    g.fillStyle(0x5a5a5a)
    g.fillTriangle(0, 30, 60, -40, 100, 30)

    // 洞口
    g.fillStyle(0x1a0a0a)
    g.fillEllipse(0, 0, 100, 70)

    // 洞口边缘
    g.lineStyle(4, 0x2a2a2a)
    g.strokeEllipse(0, 0, 100, 70)

    // 洞口内的红光
    g.fillStyle(0x330000)
    g.fillEllipse(0, 5, 80, 50)

    // 骷髅装饰
    g.fillStyle(0xcccccc)
    g.fillCircle(-35, 25, 8)
    g.fillCircle(35, 25, 8)
    g.fillStyle(0x1a1a1a)
    g.fillCircle(-37, 23, 2)
    g.fillCircle(-33, 23, 2)
    g.fillCircle(33, 23, 2)
    g.fillCircle(37, 23, 2)

    this.dragonGate.add(g)

    // 警告牌
    const sign = this.add.text(0, -120, '⚠️ 龙穴禁地', {
      fontSize: '14px',
      color: '#ff4444',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    this.dragonGate.add(sign)

    const hint = this.add.text(0, 50, '[ 进入龙穴 ]', {
      fontSize: '13px',
      color: '#ff6600',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setVisible(false)
    this.dragonGate.add(hint)
    this.dragonGate.setData('hint', hint)
    this.dragonGate.setData('isoX', 15)
    this.dragonGate.setData('isoY', 23)

    this.dragonGate.setDepth(pos.y + 50)
  }

  createMonsters() {
    const monsterData = [
      // 近城 - 弱怪
      { x: 8, y: 5, type: 'slime', name: '绿毛虫' },
      { x: 22, y: 5, type: 'slime', name: '小蘑菇' },
      { x: 10, y: 8, type: 'slime', name: '绿毛虫' },
      { x: 20, y: 8, type: 'slime', name: '小蘑菇' },
      // 中部 - 中等怪
      { x: 5, y: 12, type: 'goblin', name: '野狼' },
      { x: 24, y: 12, type: 'goblin', name: '山贼' },
      { x: 12, y: 14, type: 'goblin', name: '野狼' },
      { x: 18, y: 14, type: 'goblin', name: '山贼' },
      // 深处 - Boss
      { x: 3, y: 20, type: 'demon', name: '黑风怪' },
      { x: 26, y: 20, type: 'demon', name: '虎妖' },
      { x: 15, y: 22, type: 'demon', name: '蛇精' },
    ]

    monsterData.forEach(data => {
      const monster = this.createMonster(data.x, data.y, data.type, data.name)
      this.monsters.push(monster)
    })
  }

  createMonster(isoX: number, isoY: number, type: string, name: string): Phaser.GameObjects.Container {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const monster = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 22, 45, 22, 0x000000, 0.3)
    monster.add(shadow)

    const g = this.add.graphics()

    if (type === 'slime') {
      g.fillStyle(0x44cc44)
      g.fillEllipse(0, 0, 42, 33)
      g.fillStyle(0x66ee66)
      g.fillEllipse(-6, -9, 24, 18)
      g.fillStyle(0x000000)
      g.fillCircle(-9, -6, 5)
      g.fillCircle(9, -6, 5)
    } else if (type === 'goblin') {
      g.fillStyle(0x8b6914)
      g.fillEllipse(0, -6, 42, 48)
      g.fillStyle(0xa0522d)
      g.fillEllipse(0, 0, 24, 30)
      g.fillStyle(0xff4500)
      g.fillCircle(-12, -18, 8)
      g.fillCircle(12, -18, 8)
      g.fillStyle(0x000000)
      g.fillCircle(-12, -18, 3)
      g.fillCircle(12, -18, 3)
      g.fillStyle(0x8b6914)
      g.fillTriangle(-24, -24, -33, -9, -18, -12)
      g.fillTriangle(24, -24, 33, -9, 18, -12)
    } else {
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -12, 60, 68)
      g.fillStyle(0xcd5c5c)
      g.fillEllipse(0, 0, 36, 42)
      g.fillStyle(0x2f4f4f)
      g.fillTriangle(-30, -52, -36, -22, -22, -30)
      g.fillTriangle(30, -52, 36, -22, 22, -30)
      g.fillStyle(0xffff00)
      g.fillCircle(-15, -27, 10)
      g.fillCircle(15, -27, 10)
      g.fillStyle(0x000000)
      g.fillCircle(-15, -27, 5)
      g.fillCircle(15, -27, 5)
      g.fillStyle(0x000000)
      g.fillEllipse(0, 0, 24, 12)
      g.fillStyle(0xffffff)
      g.fillTriangle(-9, -6, 0, 9, 9, -6)
    }

    monster.add(g)

    const nameText = this.add.text(0, -60, name, {
      fontSize: '12px',
      color: type === 'demon' ? '#ff6666' : '#ffffff',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5)
    monster.add(nameText)

    const alert = this.add.text(0, -80, '!', {
      fontSize: '24px',
      color: '#ff0000',
      stroke: '#ffffff',
      strokeThickness: 3,
    }).setOrigin(0.5).setVisible(false)
    monster.add(alert)

    monster.setData('alert', alert)
    monster.setData('type', type)
    monster.setData('isoX', isoX)
    monster.setData('isoY', isoY)

    // 动画
    this.tweens.add({
      targets: monster,
      y: pos.y - 6,
      duration: 1000 + Math.random() * 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })

    monster.setDepth(pos.y)
    return monster
  }

  createPlayer() {
    const pos = isoToScreen(this.playerIsoX, this.playerIsoY, this.offsetX, this.offsetY)
    this.player = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 22, 45, 22, 0x000000, 0.3)
    this.player.add(shadow)

    const g = this.add.graphics()
    this.drawPlayer(g)
    this.player.add(g)

    const name = this.add.text(0, -105, '少侠', {
      fontSize: '14px',
      color: '#00ffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    this.player.add(name)

    this.player.setDepth(10000)
  }

  drawPlayer(g: Phaser.GameObjects.Graphics) {
    g.clear()
    g.fillStyle(0x4488ff)
    g.fillRoundedRect(-15, -52, 30, 52, 8)
    g.fillStyle(0xffd700)
    g.fillRect(-16, -22, 32, 8)
    g.fillStyle(0xffdbac)
    g.fillCircle(0, -72, 20)
    g.fillStyle(0x333333)
    g.fillCircle(0, -90, 12)
    g.fillRect(-3, -98, 6, 12)
    g.fillStyle(0x000000)
    g.fillCircle(-6, -75, 3)
    g.fillCircle(6, -75, 3)
    g.fillStyle(0xff6b6b)
    g.fillEllipse(0, -66, 6, 3)
  }

  setPlayerPosition(isoX: number, isoY: number) {
    this.playerIsoX = isoX
    this.playerIsoY = isoY
    this.targetIsoX = isoX
    this.targetIsoY = isoY
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    this.player.setPosition(pos.x, pos.y)
  }

  update() {
    // 平滑移动到点击位置
    const dx = this.targetIsoX - this.playerIsoX
    const dy = this.targetIsoY - this.playerIsoY
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist > 0.1) {
      const speed = 0.1
      this.playerIsoX += (dx / dist) * speed
      this.playerIsoY += (dy / dist) * speed

      const pos = isoToScreen(this.playerIsoX, this.playerIsoY, this.offsetX, this.offsetY)
      this.player.setPosition(pos.x, pos.y)
      this.player.setDepth(pos.y + 100)
    }

    // 如果正在切换场景，不处理任何检测
    if (this.isTransitioning) return

    // 检测怪物
    this.monsters.forEach(monster => {
      if (!monster?.visible || this.isTransitioning || this.battleCooldown) return
      const mIsoX = monster.getData('isoX') as number
      const mIsoY = monster.getData('isoY') as number
      const d = Math.sqrt(Math.pow(this.playerIsoX - mIsoX, 2) + Math.pow(this.playerIsoY - mIsoY, 2))
      const alert = monster.getData('alert') as Phaser.GameObjects.Text

      if (d < 2) {
        alert?.setVisible(true)
        if (d < 1.2 && !this.isTransitioning && !this.battleCooldown) {
          this.isTransitioning = true
          monster.setVisible(false)
          this.onBattleStart?.(monster.getData('type'))
        }
      } else {
        alert?.setVisible(false)
      }
    })

    // 检测城门
    if (!this.cityEntrance) return
    const gateIsoX = this.cityEntrance.getData('isoX') as number
    const gateIsoY = this.cityEntrance.getData('isoY') as number
    const gateDist = Math.sqrt(Math.pow(this.playerIsoX - gateIsoX, 2) + Math.pow(this.playerIsoY - gateIsoY, 2))
    const hint = this.cityEntrance.getData('hint') as Phaser.GameObjects.Text

    if (gateDist < 2) {
      hint?.setVisible(true)
      if (gateDist < 1.2 && !this.isTransitioning) {
        this.isTransitioning = true
        this.onEnterCity?.()
      }
    } else {
      hint?.setVisible(false)
    }

    // 检测龙穴入口
    if (!this.dragonGate) return
    const dragonIsoX = this.dragonGate.getData('isoX') as number
    const dragonIsoY = this.dragonGate.getData('isoY') as number
    const dragonDist = Math.sqrt(Math.pow(this.playerIsoX - dragonIsoX, 2) + Math.pow(this.playerIsoY - dragonIsoY, 2))
    const dragonHint = this.dragonGate.getData('hint') as Phaser.GameObjects.Text

    if (dragonDist < 2) {
      dragonHint?.setVisible(true)
      if (dragonDist < 1.2 && !this.isTransitioning) {
        this.isTransitioning = true
        this.onEnterDragonLand?.()
      }
    } else {
      dragonHint?.setVisible(false)
    }
  }

  // 设置战斗冷却，防止立刻再次进入战斗
  setBattleCooldown() {
    this.battleCooldown = true
    this.isTransitioning = false
    this.time.delayedCall(2000, () => {
      this.battleCooldown = false
    })
  }

  respawnMonster() {
    this.setBattleCooldown()

    const hiddenMonsters = this.monsters.filter(m => !m.visible)
    if (hiddenMonsters.length > 0) {
      const monster = Phaser.Math.RND.pick(hiddenMonsters)
      this.time.delayedCall(5000, () => {
        monster.setVisible(true)
      })
    }
  }
}

// ==================== 龙域场景 - 2.5D ====================
class DragonLandScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private monsters: Phaser.GameObjects.Container[] = []
  private exitGate!: Phaser.GameObjects.Container
  private dragonCave!: Phaser.GameObjects.Container
  private playerIsoX = 30
  private playerIsoY = 5
  private targetIsoX = 30
  private targetIsoY = 5
  private isTransitioning = false
  private battleCooldown = false

  public onBattleStart?: (monsterType: string) => void
  public onExitToWilderness?: () => void

  private gridWidth = 60
  private gridHeight = 50
  private offsetX = 0
  private offsetY = 0

  constructor() {
    super({ key: 'DragonLandScene' })
  }

  create() {
    this.isTransitioning = false
    this.battleCooldown = false

    const { width, height } = this.scale
    this.offsetX = width / 2
    this.offsetY = 100

    // 暗红色天空
    const bg = this.add.graphics()
    bg.fillGradientStyle(0x2a1a1a, 0x2a1a1a, 0x1a0a0a, 0x1a0a0a, 1)
    bg.fillRect(0, 0, width * 3, height * 3)
    bg.setScrollFactor(0.3)

    this.createIsoGround()
    this.createDecorations()
    this.createExitGate()
    this.createDragonCave()
    this.createMonsters()
    this.createPlayer()

    // 点击移动
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y)
      const iso = screenToIso(worldPoint.x, worldPoint.y, this.offsetX, this.offsetY)
      this.targetIsoX = Phaser.Math.Clamp(iso.isoX, 1, this.gridWidth - 2)
      this.targetIsoY = Phaser.Math.Clamp(iso.isoY, 1, this.gridHeight - 2)
    })

    const mapWidth = this.gridWidth * TILE_WIDTH
    const mapHeight = this.gridHeight * TILE_HEIGHT + 400
    this.cameras.main.setBounds(-mapWidth / 2, -100, mapWidth * 2, mapHeight)
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1)

    this.add.text(width / 2, 20, '🐲 龙域秘境', {
      fontSize: '18px',
      color: '#ff6600',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(1000)
  }

  createIsoGround() {
    const ground = this.add.graphics()

    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        const pos = isoToScreen(x, y, this.offsetX, this.offsetY)

        // 熔岩河
        const isLava = (x >= 28 && x <= 32 && y >= 20 && y <= 45) ||
                       (y >= 25 && y <= 28 && x >= 10 && x <= 50)

        // 石头路
        const isPath = (x >= 28 && x <= 32 && y <= 20) ||
                       (y >= 42 && y <= 45 && x >= 28 && x <= 50)

        let color: number
        if (isLava) {
          color = 0x8b2500 + Phaser.Math.Between(0, 2) * 0x110000
        } else if (isPath) {
          color = 0x4a4a4a + Phaser.Math.Between(0, 2) * 0x080808
        } else {
          color = 0x2a2a2a + Phaser.Math.Between(0, 3) * 0x050505
        }

        drawIsoTile(ground, pos.x, pos.y, color, isLava ? 0x661100 : 0x1a1a1a)
      }
    }
  }

  createDecorations() {
    // 火山岩石
    const rockPositions = [
      { x: 5, y: 8 }, { x: 10, y: 5 }, { x: 8, y: 15 },
      { x: 50, y: 8 }, { x: 55, y: 12 }, { x: 52, y: 18 },
      { x: 15, y: 35 }, { x: 8, y: 40 }, { x: 12, y: 45 },
      { x: 48, y: 35 }, { x: 55, y: 38 }, { x: 50, y: 42 },
      { x: 20, y: 20 }, { x: 40, y: 22 },
    ]
    rockPositions.forEach(p => this.createVolcanicRock(p.x, p.y))

    // 骨头堆
    const bonePositions = [
      { x: 6, y: 12 }, { x: 54, y: 15 },
      { x: 10, y: 38 }, { x: 52, y: 40 },
      { x: 25, y: 32 }, { x: 35, y: 30 },
    ]
    bonePositions.forEach(p => this.createBonePile(p.x, p.y))

    // 熔岩喷泉
    this.createLavaFountain(30, 35)
    this.createLavaFountain(20, 27)
    this.createLavaFountain(40, 27)
  }

  createVolcanicRock(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const rock = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(5, 25, 60, 30, 0x000000, 0.3)
    rock.add(shadow)

    const g = this.add.graphics()
    g.fillStyle(0x3a3a3a)
    g.fillEllipse(0, 0, 55, 40)
    g.fillStyle(0x4a4a4a)
    g.fillEllipse(-8, -12, 40, 28)
    g.fillStyle(0x2a2a2a)
    g.fillEllipse(10, -5, 25, 18)
    // 熔岩裂缝
    g.lineStyle(2, 0xff4400)
    g.beginPath()
    g.moveTo(-15, 5)
    g.lineTo(-5, -10)
    g.lineTo(10, 0)
    g.strokePath()
    rock.add(g)

    rock.setDepth(pos.y)
  }

  createBonePile(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const bones = this.add.container(pos.x, pos.y)

    const g = this.add.graphics()
    g.fillStyle(0xccccbb)
    // 骨头
    g.fillEllipse(-10, 5, 25, 8)
    g.fillEllipse(8, 0, 20, 6)
    g.fillEllipse(0, -8, 18, 5)
    // 头骨
    g.fillCircle(5, -5, 12)
    g.fillStyle(0x1a1a1a)
    g.fillCircle(2, -7, 3)
    g.fillCircle(8, -7, 3)
    bones.add(g)

    bones.setDepth(pos.y)
  }

  createLavaFountain(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const fountain = this.add.container(pos.x, pos.y)

    const g = this.add.graphics()
    // 基座
    g.fillStyle(0x3a3a3a)
    g.fillEllipse(0, 10, 50, 30)
    // 熔岩池
    g.fillStyle(0xcc3300)
    g.fillEllipse(0, 5, 35, 20)
    g.fillStyle(0xff6600)
    g.fillEllipse(0, 2, 25, 12)
    fountain.add(g)

    // 喷发动画
    const particles = this.add.graphics()
    fountain.add(particles)

    this.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => {
        particles.clear()
        for (let i = 0; i < 5; i++) {
          const px = Phaser.Math.Between(-15, 15)
          const py = Phaser.Math.Between(-40, -10)
          particles.fillStyle(0xff4400 + Phaser.Math.Between(0, 0x002200))
          particles.fillCircle(px, py, Phaser.Math.Between(2, 5))
        }
      }
    })

    fountain.setDepth(pos.y)
  }

  createExitGate() {
    const pos = isoToScreen(30, 2, this.offsetX, this.offsetY)
    this.exitGate = this.add.container(pos.x, pos.y)

    const g = this.add.graphics()

    // 岩石拱门
    g.fillStyle(0x4a4a4a)
    g.fillRect(-80, -60, 160, 90)
    g.fillStyle(0x3a3a3a)
    g.fillTriangle(-90, -60, 0, -100, 90, -60)

    // 门洞
    g.fillStyle(0x1a3a1a)
    g.fillRect(-40, -45, 80, 75)

    this.exitGate.add(g)

    const text = this.add.text(0, -80, '← 野外', {
      fontSize: '14px',
      color: '#88ff88',
    }).setOrigin(0.5)
    this.exitGate.add(text)

    const hint = this.add.text(0, 45, '[ 返回野外 ]', {
      fontSize: '13px',
      color: '#00ff00',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setVisible(false)
    this.exitGate.add(hint)
    this.exitGate.setData('hint', hint)
    this.exitGate.setData('isoX', 30)
    this.exitGate.setData('isoY', 2)

    this.exitGate.setDepth(pos.y + 50)
  }

  createDragonCave() {
    const pos = isoToScreen(30, 47, this.offsetX, this.offsetY)
    this.dragonCave = this.add.container(pos.x, pos.y)

    const g = this.add.graphics()

    // 巨大山体
    g.fillStyle(0x2a2a2a)
    g.fillTriangle(-200, 50, 0, -150, 200, 50)
    g.fillStyle(0x3a3a3a)
    g.fillTriangle(-150, 50, -50, -100, 50, 50)
    g.fillStyle(0x1a1a1a)
    g.fillTriangle(50, 50, 100, -80, 180, 50)

    // 巨大洞口
    g.fillStyle(0x0a0000)
    g.fillEllipse(0, 0, 150, 100)

    // 洞口边缘 - 岩石纹理
    g.lineStyle(6, 0x1a1a1a)
    g.strokeEllipse(0, 0, 150, 100)

    // 洞内火光
    g.fillStyle(0x220000)
    g.fillEllipse(0, 10, 120, 70)
    g.fillStyle(0x330500)
    g.fillEllipse(0, 15, 80, 45)

    // 龙眼 (在洞内闪烁)
    g.fillStyle(0xff0000)
    g.fillCircle(-25, -10, 8)
    g.fillCircle(25, -10, 8)
    g.fillStyle(0xffff00)
    g.fillCircle(-25, -10, 4)
    g.fillCircle(25, -10, 4)

    // 金银珠宝散落
    g.fillStyle(0xffd700)
    g.fillCircle(-50, 30, 5)
    g.fillCircle(-40, 35, 4)
    g.fillCircle(-55, 38, 3)
    g.fillCircle(45, 32, 5)
    g.fillCircle(55, 28, 4)
    g.fillStyle(0x44ffff)
    g.fillCircle(-60, 25, 4)
    g.fillCircle(60, 35, 4)
    g.fillStyle(0xff44ff)
    g.fillCircle(-35, 40, 3)
    g.fillCircle(50, 40, 3)

    this.dragonCave.add(g)

    // 警告文字
    const warning = this.add.text(0, -170, '🐲 远古巨龙巢穴', {
      fontSize: '16px',
      color: '#ff4400',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5)
    this.dragonCave.add(warning)

    // 闪烁动画
    this.tweens.add({
      targets: warning,
      alpha: 0.5,
      duration: 800,
      yoyo: true,
      repeat: -1,
    })

    this.dragonCave.setData('isoX', 30)
    this.dragonCave.setData('isoY', 47)
    this.dragonCave.setDepth(pos.y + 100)
  }

  createMonsters() {
    const monsterData = [
      // 外围 - 火焰精灵
      { x: 10, y: 10, type: 'fire_spirit', name: '火焰精灵' },
      { x: 50, y: 10, type: 'fire_spirit', name: '火焰精灵' },
      { x: 8, y: 20, type: 'fire_spirit', name: '火焰精灵' },
      { x: 52, y: 20, type: 'fire_spirit', name: '火焰精灵' },
      // 中层 - 熔岩巨人
      { x: 15, y: 30, type: 'lava_giant', name: '熔岩巨人' },
      { x: 45, y: 30, type: 'lava_giant', name: '熔岩巨人' },
      { x: 20, y: 38, type: 'lava_giant', name: '熔岩巨人' },
      { x: 40, y: 38, type: 'lava_giant', name: '熔岩巨人' },
      // 龙穴守卫
      { x: 25, y: 44, type: 'dragon_guard', name: '龙穴守卫' },
      { x: 35, y: 44, type: 'dragon_guard', name: '龙穴守卫' },
      // 远古巨龙 BOSS
      { x: 30, y: 46, type: 'dragon', name: '远古巨龙' },
    ]

    monsterData.forEach(data => {
      const monster = this.createMonster(data.x, data.y, data.type, data.name)
      this.monsters.push(monster)
    })
  }

  createMonster(isoX: number, isoY: number, type: string, name: string): Phaser.GameObjects.Container {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const monster = this.add.container(pos.x, pos.y)

    const g = this.add.graphics()

    if (type === 'fire_spirit') {
      const shadow = this.add.ellipse(0, 20, 40, 20, 0x000000, 0.3)
      monster.add(shadow)
      // 火焰身体
      g.fillStyle(0xff6600)
      g.fillEllipse(0, 0, 35, 40)
      g.fillStyle(0xffaa00)
      g.fillEllipse(0, -5, 25, 30)
      g.fillStyle(0xffdd00)
      g.fillEllipse(0, -10, 15, 18)
      // 眼睛
      g.fillStyle(0x000000)
      g.fillCircle(-8, -5, 4)
      g.fillCircle(8, -5, 4)
    } else if (type === 'lava_giant') {
      const shadow = this.add.ellipse(0, 25, 55, 28, 0x000000, 0.3)
      monster.add(shadow)
      // 岩石身体
      g.fillStyle(0x4a4a4a)
      g.fillEllipse(0, -10, 50, 60)
      g.fillStyle(0x3a3a3a)
      g.fillEllipse(0, 0, 40, 45)
      // 熔岩裂缝
      g.lineStyle(3, 0xff4400)
      g.beginPath()
      g.moveTo(-15, -20)
      g.lineTo(-5, 5)
      g.lineTo(10, -10)
      g.lineTo(15, 10)
      g.strokePath()
      // 眼睛
      g.fillStyle(0xff6600)
      g.fillCircle(-12, -18, 6)
      g.fillCircle(12, -18, 6)
    } else if (type === 'dragon_guard') {
      const shadow = this.add.ellipse(0, 30, 60, 30, 0x000000, 0.3)
      monster.add(shadow)
      // 龙人身体
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -15, 45, 60)
      g.fillStyle(0x660000)
      g.fillEllipse(0, 0, 35, 40)
      // 角
      g.fillStyle(0x2a2a2a)
      g.fillTriangle(-20, -45, -15, -30, -25, -30)
      g.fillTriangle(20, -45, 15, -30, 25, -30)
      // 眼睛
      g.fillStyle(0xffff00)
      g.fillCircle(-10, -25, 5)
      g.fillCircle(10, -25, 5)
      g.fillStyle(0x000000)
      g.fillCircle(-10, -25, 2)
      g.fillCircle(10, -25, 2)
    } else if (type === 'dragon') {
      const shadow = this.add.ellipse(0, 50, 120, 60, 0x000000, 0.4)
      monster.add(shadow)
      // 巨龙身体
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -20, 100, 120)
      g.fillStyle(0xaa2222)
      g.fillEllipse(0, 0, 70, 80)
      // 翅膀
      g.fillStyle(0x660000)
      g.fillTriangle(-50, -40, -120, -80, -40, 20)
      g.fillTriangle(50, -40, 120, -80, 40, 20)
      // 头
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -70, 50, 40)
      // 角
      g.fillStyle(0x2a2a2a)
      g.fillTriangle(-25, -100, -20, -75, -30, -75)
      g.fillTriangle(25, -100, 20, -75, 30, -75)
      // 眼睛
      g.fillStyle(0xffff00)
      g.fillCircle(-15, -75, 10)
      g.fillCircle(15, -75, 10)
      g.fillStyle(0xff0000)
      g.fillCircle(-15, -75, 5)
      g.fillCircle(15, -75, 5)
      // 嘴
      g.fillStyle(0x330000)
      g.fillEllipse(0, -55, 30, 15)
      g.fillStyle(0xffffff)
      g.fillTriangle(-12, -58, -8, -48, -4, -58)
      g.fillTriangle(4, -58, 8, -48, 12, -58)
      // 火焰呼吸效果
      g.fillStyle(0xff6600)
      g.fillEllipse(0, -40, 20, 10)
    }

    monster.add(g)

    const nameText = this.add.text(0, type === 'dragon' ? -120 : -60, name, {
      fontSize: type === 'dragon' ? '16px' : '12px',
      color: type === 'dragon' ? '#ff0000' : '#ff8800',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    monster.add(nameText)

    const alert = this.add.text(0, type === 'dragon' ? -140 : -75, '!', {
      fontSize: type === 'dragon' ? '28px' : '20px',
      color: '#ff0000',
      stroke: '#ffffff',
      strokeThickness: 3,
    }).setOrigin(0.5).setVisible(false)
    monster.add(alert)

    monster.setData('alert', alert)
    monster.setData('type', type)
    monster.setData('isoX', isoX)
    monster.setData('isoY', isoY)

    // 动画
    this.tweens.add({
      targets: monster,
      y: pos.y - (type === 'dragon' ? 10 : 6),
      duration: type === 'dragon' ? 1500 : 1000 + Math.random() * 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    })

    monster.setDepth(pos.y)
    return monster
  }

  createPlayer() {
    const pos = isoToScreen(this.playerIsoX, this.playerIsoY, this.offsetX, this.offsetY)
    this.player = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 22, 45, 22, 0x000000, 0.3)
    this.player.add(shadow)

    const g = this.add.graphics()
    g.fillStyle(0x4488ff)
    g.fillRoundedRect(-15, -52, 30, 52, 8)
    g.fillStyle(0xffd700)
    g.fillRect(-16, -22, 32, 8)
    g.fillStyle(0xffdbac)
    g.fillCircle(0, -72, 20)
    g.fillStyle(0x333333)
    g.fillCircle(0, -90, 12)
    g.fillRect(-3, -98, 6, 12)
    g.fillStyle(0x000000)
    g.fillCircle(-6, -75, 3)
    g.fillCircle(6, -75, 3)
    g.fillStyle(0xff6b6b)
    g.fillEllipse(0, -66, 6, 3)
    this.player.add(g)

    const name = this.add.text(0, -105, '少侠', {
      fontSize: '14px',
      color: '#00ffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    this.player.add(name)

    this.player.setDepth(10000)
  }

  setPlayerPosition(isoX: number, isoY: number) {
    this.playerIsoX = isoX
    this.playerIsoY = isoY
    this.targetIsoX = isoX
    this.targetIsoY = isoY
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    this.player.setPosition(pos.x, pos.y)
  }

  update() {
    if (this.isTransitioning) return

    // 平滑移动到点击位置
    const dx = this.targetIsoX - this.playerIsoX
    const dy = this.targetIsoY - this.playerIsoY
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist > 0.1) {
      const speed = 0.15
      this.playerIsoX += (dx / dist) * speed
      this.playerIsoY += (dy / dist) * speed

      const pos = isoToScreen(this.playerIsoX, this.playerIsoY, this.offsetX, this.offsetY)
      this.player.setPosition(pos.x, pos.y)
      this.player.setDepth(pos.y + 100)
    }

    // 检测怪物
    this.monsters.forEach(monster => {
      if (!monster?.visible || this.isTransitioning || this.battleCooldown) return
      const mIsoX = monster.getData('isoX') as number
      const mIsoY = monster.getData('isoY') as number
      const mType = monster.getData('type') as string
      const detectRange = mType === 'dragon' ? 4 : 2
      const battleRange = mType === 'dragon' ? 3 : 1.2

      const d = Math.sqrt(Math.pow(this.playerIsoX - mIsoX, 2) + Math.pow(this.playerIsoY - mIsoY, 2))
      const alert = monster.getData('alert') as Phaser.GameObjects.Text

      if (d < detectRange) {
        alert?.setVisible(true)
        if (d < battleRange && !this.isTransitioning && !this.battleCooldown) {
          this.isTransitioning = true
          monster.setVisible(false)
          this.onBattleStart?.(mType)
        }
      } else {
        alert?.setVisible(false)
      }
    })

    // 检测出口
    if (!this.exitGate) return
    const exitIsoX = this.exitGate.getData('isoX') as number
    const exitIsoY = this.exitGate.getData('isoY') as number
    const exitDist = Math.sqrt(Math.pow(this.playerIsoX - exitIsoX, 2) + Math.pow(this.playerIsoY - exitIsoY, 2))
    const exitHint = this.exitGate.getData('hint') as Phaser.GameObjects.Text

    if (exitDist < 2) {
      exitHint?.setVisible(true)
      if (exitDist < 1.2 && !this.isTransitioning) {
        this.isTransitioning = true
        this.onExitToWilderness?.()
      }
    } else {
      exitHint?.setVisible(false)
    }
  }

  // 设置战斗冷却，防止立刻再次进入战斗
  setBattleCooldown() {
    this.battleCooldown = true
    this.isTransitioning = false
    this.time.delayedCall(2000, () => {
      this.battleCooldown = false
    })
  }

  respawnMonster() {
    this.setBattleCooldown()

    const hiddenMonsters = this.monsters.filter(m => !m.visible)
    if (hiddenMonsters.length > 0) {
      const monster = Phaser.Math.RND.pick(hiddenMonsters)
      this.time.delayedCall(8000, () => {
        monster.setVisible(true)
      })
    }
  }
}

// ==================== 战斗场景 - 2.5D ====================
class BattleScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private enemy!: Phaser.GameObjects.Container
  private enemyType: string = 'slime'

  public onVictory?: () => void
  public onDefeat?: () => void
  public onHealthChange?: (playerHp: number, enemyHp: number) => void
  public onPhaseChange?: (phase: BattlePhase) => void

  private playerHp = 100
  private enemyHp = 60
  private maxEnemyHp = 60

  constructor() {
    super({ key: 'BattleScene' })
  }

  init(data: { enemyType?: string }) {
    this.enemyType = data.enemyType || 'slime'
    if (this.enemyType === 'slime') {
      this.maxEnemyHp = 40
    } else if (this.enemyType === 'goblin') {
      this.maxEnemyHp = 60
    } else if (this.enemyType === 'demon') {
      this.maxEnemyHp = 100
    } else if (this.enemyType === 'fire_spirit') {
      this.maxEnemyHp = 50
    } else if (this.enemyType === 'lava_giant') {
      this.maxEnemyHp = 80
    } else if (this.enemyType === 'dragon_guard') {
      this.maxEnemyHp = 120
    } else if (this.enemyType === 'dragon') {
      this.maxEnemyHp = 300  // 远古巨龙 BOSS
    } else {
      this.maxEnemyHp = 100
    }
    this.enemyHp = this.maxEnemyHp
    this.playerHp = 100
  }

  create() {
    const { width, height } = this.scale

    // 背景
    const bg = this.add.graphics()
    bg.fillGradientStyle(0x2d1f1f, 0x2d1f1f, 0x1a0f0f, 0x1a0f0f, 1)
    bg.fillRect(0, 0, width, height)

    this.createBattleGround()
    this.createBattlePlayer()
    this.createBattleEnemy()
    this.playEntranceAnimation()
  }

  createBattleGround() {
    const { width, height } = this.scale
    const ground = this.add.graphics()
    const offsetX = width / 2
    const offsetY = height / 2

    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const pos = isoToScreen(x, y, offsetX, offsetY - 50)
        const color = (x + y) % 2 === 0 ? 0x4a3728 : 0x5a4738
        drawIsoTile(ground, pos.x, pos.y, color, 0x3a2718)
      }
    }
  }

  createBattlePlayer() {
    const { width, height } = this.scale
    this.player = this.add.container(width / 2 - 80, height / 2 + 20)

    const shadow = this.add.ellipse(0, 25, 40, 20, 0x000000, 0.4)
    this.player.add(shadow)

    const g = this.add.graphics()
    g.fillStyle(0x4488ff)
    g.fillRoundedRect(-15, -55, 30, 55, 8)
    g.fillStyle(0xffd700)
    g.fillRect(-17, -20, 34, 7)
    g.fillStyle(0xffdbac)
    g.fillCircle(0, -70, 18)
    g.fillStyle(0x333333)
    g.fillCircle(0, -85, 12)
    g.fillRect(-3, -92, 6, 10)
    g.fillStyle(0x000000)
    g.fillCircle(-6, -72, 3)
    g.fillCircle(6, -72, 3)
    g.fillStyle(0xff6b6b)
    g.fillEllipse(0, -64, 6, 3)
    // 剑
    g.fillStyle(0xc0c0c0)
    g.fillRect(18, -55, 6, 45)
    g.fillStyle(0xffd700)
    g.fillRect(14, -15, 14, 10)

    this.player.add(g)

    const name = this.add.text(0, -105, '少侠', {
      fontSize: '12px',
      color: '#00ffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    this.player.add(name)

    this.player.setAlpha(0).setScale(0.5)
  }

  createBattleEnemy() {
    const { width, height } = this.scale
    const isDragon = this.enemyType === 'dragon'
    this.enemy = this.add.container(width / 2 + (isDragon ? 100 : 80), height / 2 - (isDragon ? 30 : 0))

    const shadowSize = isDragon ? 100 : 50
    const shadow = this.add.ellipse(0, isDragon ? 60 : 35, shadowSize, shadowSize / 2, 0x000000, 0.4)
    this.enemy.add(shadow)

    const g = this.add.graphics()

    if (this.enemyType === 'slime') {
      g.fillStyle(0x44cc44)
      g.fillEllipse(0, 0, 45, 40)
      g.fillStyle(0x66ee66)
      g.fillEllipse(-6, -10, 28, 20)
      g.fillStyle(0x000000)
      g.fillCircle(-10, -6, 5)
      g.fillCircle(10, -6, 5)
    } else if (this.enemyType === 'goblin') {
      g.fillStyle(0x8b6914)
      g.fillEllipse(0, -8, 42, 52)
      g.fillStyle(0xa0522d)
      g.fillEllipse(0, 0, 26, 35)
      g.fillStyle(0xff4500)
      g.fillCircle(-12, -22, 8)
      g.fillCircle(12, -22, 8)
      g.fillStyle(0x000000)
      g.fillCircle(-12, -22, 4)
      g.fillCircle(12, -22, 4)
      g.fillStyle(0x8b6914)
      g.fillTriangle(-25, -30, -32, -12, -18, -15)
      g.fillTriangle(25, -30, 32, -12, 18, -15)
    } else if (this.enemyType === 'fire_spirit') {
      g.fillStyle(0xff6600)
      g.fillEllipse(0, 0, 50, 55)
      g.fillStyle(0xffaa00)
      g.fillEllipse(0, -8, 35, 40)
      g.fillStyle(0xffdd00)
      g.fillEllipse(0, -15, 20, 25)
      g.fillStyle(0x000000)
      g.fillCircle(-10, -8, 5)
      g.fillCircle(10, -8, 5)
    } else if (this.enemyType === 'lava_giant') {
      g.fillStyle(0x4a4a4a)
      g.fillEllipse(0, -15, 60, 75)
      g.fillStyle(0x3a3a3a)
      g.fillEllipse(0, 0, 48, 55)
      g.lineStyle(4, 0xff4400)
      g.beginPath()
      g.moveTo(-18, -25)
      g.lineTo(-8, 8)
      g.lineTo(12, -15)
      g.lineTo(18, 12)
      g.strokePath()
      g.fillStyle(0xff6600)
      g.fillCircle(-15, -25, 8)
      g.fillCircle(15, -25, 8)
    } else if (this.enemyType === 'dragon_guard') {
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -20, 55, 70)
      g.fillStyle(0x660000)
      g.fillEllipse(0, 0, 42, 50)
      g.fillStyle(0x2a2a2a)
      g.fillTriangle(-25, -60, -20, -40, -30, -40)
      g.fillTriangle(25, -60, 20, -40, 30, -40)
      g.fillStyle(0xffff00)
      g.fillCircle(-12, -35, 7)
      g.fillCircle(12, -35, 7)
      g.fillStyle(0x000000)
      g.fillCircle(-12, -35, 3)
      g.fillCircle(12, -35, 3)
    } else if (this.enemyType === 'dragon') {
      // 远古巨龙 - 超大 BOSS
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -30, 130, 150)
      g.fillStyle(0xaa2222)
      g.fillEllipse(0, 0, 90, 100)
      // 翅膀
      g.fillStyle(0x660000)
      g.fillTriangle(-65, -50, -150, -100, -50, 30)
      g.fillTriangle(65, -50, 150, -100, 50, 30)
      // 头
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -90, 65, 50)
      // 角
      g.fillStyle(0x2a2a2a)
      g.fillTriangle(-30, -130, -25, -100, -35, -100)
      g.fillTriangle(30, -130, 25, -100, 35, -100)
      // 眼睛
      g.fillStyle(0xffff00)
      g.fillCircle(-20, -95, 12)
      g.fillCircle(20, -95, 12)
      g.fillStyle(0xff0000)
      g.fillCircle(-20, -95, 6)
      g.fillCircle(20, -95, 6)
      // 嘴
      g.fillStyle(0x330000)
      g.fillEllipse(0, -70, 40, 20)
      g.fillStyle(0xffffff)
      g.fillTriangle(-15, -75, -10, -62, -5, -75)
      g.fillTriangle(5, -75, 10, -62, 15, -75)
      // 火焰
      g.fillStyle(0xff6600)
      g.fillEllipse(0, -55, 25, 12)
    } else {
      // demon 和其他
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -12, 58, 68)
      g.fillStyle(0xcd5c5c)
      g.fillEllipse(0, 0, 38, 45)
      g.fillStyle(0x2f4f4f)
      g.fillTriangle(-28, -58, -35, -25, -20, -32)
      g.fillTriangle(28, -58, 35, -25, 20, -32)
      g.fillStyle(0xffff00)
      g.fillCircle(-15, -28, 10)
      g.fillCircle(15, -28, 10)
      g.fillStyle(0x000000)
      g.fillCircle(-15, -28, 5)
      g.fillCircle(15, -28, 5)
      g.fillStyle(0x000000)
      g.fillEllipse(0, 4, 25, 12)
      g.fillStyle(0xffffff)
      g.fillTriangle(-10, -2, 0, 12, 10, -2)
    }

    this.enemy.add(g)

    const enemyNames: Record<string, string> = {
      'slime': '妖怪',
      'goblin': '山贼',
      'demon': '魔王',
      'fire_spirit': '火焰精灵',
      'lava_giant': '熔岩巨人',
      'dragon_guard': '龙穴守卫',
      'dragon': '🐲 远古巨龙',
    }
    const enemyName = enemyNames[this.enemyType] || '怪物'
    const name = this.add.text(0, isDragon ? -150 : -85, enemyName, {
      fontSize: isDragon ? '18px' : '12px',
      color: isDragon ? '#ff0000' : (this.enemyType === 'demon' ? '#ff6666' : '#ff4444'),
      stroke: '#000000',
      strokeThickness: isDragon ? 4 : 3,
    }).setOrigin(0.5)
    this.enemy.add(name)

    this.enemy.setAlpha(0).setScale(0.5)
  }

  playEntranceAnimation() {
    this.tweens.add({
      targets: this.player,
      alpha: 1,
      scale: 1,
      duration: 500,
      ease: 'Back.easeOut',
    })

    this.tweens.add({
      targets: this.enemy,
      alpha: 1,
      scale: 1,
      duration: 500,
      delay: 300,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.enemy,
          y: this.enemy.y - 25,
          duration: 200,
          yoyo: true,
          repeat: 2,
          onComplete: () => {
            this.onPhaseChange?.('question')
            this.onHealthChange?.(this.playerHp, this.enemyHp)
          }
        })
      }
    })

    this.cameras.main.shake(300, 0.01)
  }

  public onAttackComplete?: () => void

  playerAttack(damage: number) {
    if (!this.player || !this.enemy) return

    const originalX = this.player.x

    this.tweens.add({
      targets: this.player,
      x: this.enemy.x - 50,
      duration: 200,
      ease: 'Power2',
      onComplete: () => {
        this.enemyHp = Math.max(0, this.enemyHp - damage)
        this.onHealthChange?.(this.playerHp, this.enemyHp)

        this.tweens.add({
          targets: this.enemy,
          x: this.enemy.x + 15,
          alpha: 0.5,
          duration: 100,
          yoyo: true,
        })

        this.showDamage(this.enemy.x, this.enemy.y - 70, damage)
        this.createSlash(this.enemy.x - 20, this.enemy.y - 20)
        this.cameras.main.shake(100, 0.01)

        this.tweens.add({
          targets: this.player,
          x: originalX,
          duration: 300,
          delay: 200,
          onComplete: () => {
            this.onAttackComplete?.()
          }
        })
      }
    })
  }

  enemyAttack(damage: number) {
    const originalX = this.enemy.x

    this.tweens.add({
      targets: this.enemy,
      x: this.player.x + 50,
      duration: 300,
      ease: 'Power2',
      onComplete: () => {
        this.playerHp = Math.max(0, this.playerHp - damage)
        this.onHealthChange?.(this.playerHp, this.enemyHp)

        this.tweens.add({
          targets: this.player,
          x: this.player.x - 15,
          alpha: 0.5,
          duration: 100,
          yoyo: true,
        })

        this.showDamage(this.player.x, this.player.y - 90, damage)
        this.cameras.main.shake(150, 0.015)

        this.tweens.add({
          targets: this.enemy,
          x: originalX,
          duration: 400,
          delay: 200,
          onComplete: () => {
            this.onAttackComplete?.()
          }
        })
      }
    })
  }

  showDamage(x: number, y: number, damage: number) {
    const text = this.add.text(x, y, `-${damage}`, {
      fontSize: '28px',
      color: '#ff0000',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5)

    this.tweens.add({
      targets: text,
      y: y - 40,
      alpha: 0,
      scale: 1.5,
      duration: 1000,
      onComplete: () => text.destroy()
    })
  }

  createSlash(x: number, y: number) {
    const slash = this.add.graphics()
    slash.lineStyle(4, 0xffd700)
    slash.beginPath()
    slash.moveTo(x - 25, y - 25)
    slash.lineTo(x + 25, y + 25)
    slash.moveTo(x + 25, y - 25)
    slash.lineTo(x - 25, y + 25)
    slash.strokePath()

    this.tweens.add({
      targets: slash,
      alpha: 0,
      scale: 1.5,
      duration: 300,
      onComplete: () => slash.destroy()
    })
  }

  victory() {
    for (let i = 0; i < 10; i++) {
      this.time.delayedCall(i * 60, () => {
        const coin = this.add.circle(
          this.enemy.x + Phaser.Math.Between(-25, 25),
          this.enemy.y,
          7, 0xffd700
        )
        this.tweens.add({
          targets: coin,
          y: coin.y - 80,
          alpha: 0,
          duration: 800,
          onComplete: () => coin.destroy()
        })
      })
    }

    this.tweens.add({
      targets: this.enemy,
      alpha: 0,
      scale: 0,
      rotation: Math.PI,
      duration: 600,
      onComplete: () => this.onVictory?.()
    })
  }

  defeat() {
    this.tweens.add({
      targets: this.player,
      rotation: Math.PI / 2,
      alpha: 0.3,
      duration: 500,
      onComplete: () => this.onDefeat?.()
    })
  }

  reset() {
    this.playerHp = 100
    this.enemyHp = this.maxEnemyHp
  }

  getMaxEnemyHp() { return this.maxEnemyHp }
  getEnemyHp() { return this.enemyHp }
  getPlayerHp() { return this.playerHp }
}

// ==================== React 组件 ====================
export function GamePage() {
  const gameRef = useRef<HTMLDivElement>(null)
  const phaserGame = useRef<Phaser.Game | null>(null)
  const citySceneRef = useRef<CityScene | null>(null)
  const wildernessSceneRef = useRef<WildernessScene | null>(null)
  const dragonLandSceneRef = useRef<DragonLandScene | null>(null)
  const battleSceneRef = useRef<BattleScene | null>(null)
  const currentMapRef = useRef<MapType>('city')

  const [gameState, setGameState] = useState<GameState>('city')
  const [currentMap, setCurrentMap] = useState<MapType>('city')
  const [battlePhase, setBattlePhase] = useState<BattlePhase>('question')
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [playerHp, setPlayerHp] = useState(100)
  const [enemyHp, setEnemyHp] = useState(60)
  const [maxEnemyHp, setMaxEnemyHp] = useState(60)
  const [gold, setGold] = useState(100)
  const [exp, setExp] = useState(0)
  const [gems, setGems] = useState(0)  // 宝石
  const [message, setMessage] = useState('')
  const [combo, setCombo] = useState(0)
  const [npcDialogue, setNpcDialogue] = useState<{ name: string; text: string } | null>(null)
  const [currentEnemyType, setCurrentEnemyType] = useState('slime')

  useEffect(() => {
    if (!gameRef.current || phaserGame.current) return

    const cityScene = new CityScene()
    const wildernessScene = new WildernessScene()
    const dragonLandScene = new DragonLandScene()
    const battleScene = new BattleScene()

    citySceneRef.current = cityScene
    wildernessSceneRef.current = wildernessScene
    dragonLandSceneRef.current = dragonLandScene
    battleSceneRef.current = battleScene

    cityScene.onExitCity = () => {
      currentMapRef.current = 'wilderness'
      setCurrentMap('wilderness')
      setGameState('wilderness')
      setNpcDialogue(null)
      phaserGame.current?.scene.stop('CityScene')
      phaserGame.current?.scene.start('WildernessScene')
      wildernessSceneRef.current?.setPlayerPosition(15, 3)
    }

    cityScene.onTalkToNpc = (name, dialogue) => {
      setNpcDialogue({ name, text: dialogue })
      setGameState('talking')
    }

    wildernessScene.onEnterCity = () => {
      currentMapRef.current = 'city'
      setCurrentMap('city')
      setGameState('city')
      phaserGame.current?.scene.stop('WildernessScene')
      phaserGame.current?.scene.start('CityScene')
      citySceneRef.current?.setPlayerPosition(30, 55)
    }

    wildernessScene.onEnterDragonLand = () => {
      currentMapRef.current = 'dragonland'
      setCurrentMap('dragonland')
      setGameState('dragonland')
      phaserGame.current?.scene.stop('WildernessScene')
      phaserGame.current?.scene.start('DragonLandScene')
      dragonLandSceneRef.current?.setPlayerPosition(30, 5)
    }

    wildernessScene.onBattleStart = (monsterType) => {
      setCurrentEnemyType(monsterType)
      setGameState('battle')
      setCurrentQuestion(Math.floor(Math.random() * questions.length))
      setCombo(0)
      phaserGame.current?.scene.stop('WildernessScene')
      phaserGame.current?.scene.start('BattleScene', { enemyType: monsterType })
    }

    dragonLandScene.onExitToWilderness = () => {
      currentMapRef.current = 'wilderness'
      setCurrentMap('wilderness')
      setGameState('wilderness')
      phaserGame.current?.scene.stop('DragonLandScene')
      phaserGame.current?.scene.start('WildernessScene')
      wildernessSceneRef.current?.setPlayerPosition(15, 21)
    }

    dragonLandScene.onBattleStart = (monsterType) => {
      setCurrentEnemyType(monsterType)
      setGameState('battle')
      setCurrentQuestion(Math.floor(Math.random() * questions.length))
      setCombo(0)
      phaserGame.current?.scene.stop('DragonLandScene')
      phaserGame.current?.scene.start('BattleScene', { enemyType: monsterType })
    }

    battleScene.onHealthChange = (pHp, eHp) => {
      setPlayerHp(pHp)
      setEnemyHp(eHp)
      setMaxEnemyHp(battleSceneRef.current?.getMaxEnemyHp() || 60)
    }

    battleScene.onPhaseChange = setBattlePhase
    // 胜利后自动返回地图，怪物不重生
    battleScene.onVictory = () => {
      setTimeout(() => {
        phaserGame.current?.scene.stop('BattleScene')
        // 根据当前地图返回
        if (currentMapRef.current === 'dragonland') {
          setGameState('dragonland')
          phaserGame.current?.scene.start('DragonLandScene')
          dragonLandSceneRef.current?.setBattleCooldown()  // 设置冷却防止立刻再战
        } else {
          setGameState('wilderness')
          phaserGame.current?.scene.start('WildernessScene')
          wildernessSceneRef.current?.setBattleCooldown()  // 设置冷却防止立刻再战
        }
        setCombo(0)
        setPlayerHp(100)
        battleSceneRef.current?.reset()
      }, 1500)  // 1.5秒后返回，让玩家看到胜利动画
    }
    // 失败后自动返回长安城，怪物重生（玩家可以再挑战）
    battleScene.onDefeat = () => {
      setTimeout(() => {
        phaserGame.current?.scene.stop('BattleScene')
        currentMapRef.current = 'city'
        setCurrentMap('city')
        setGameState('city')
        phaserGame.current?.scene.start('CityScene')
        citySceneRef.current?.setPlayerPosition(30, 30)
        setCombo(0)
        setPlayerHp(100)
        battleSceneRef.current?.reset()
        // 失败后怪物重生，玩家可以再挑战
        wildernessSceneRef.current?.respawnMonster()
        dragonLandSceneRef.current?.respawnMonster()
      }, 1500)  // 1.5秒后返回
    }

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: gameRef.current,
      width: gameRef.current.clientWidth,
      height: gameRef.current.clientHeight - 64,
      backgroundColor: '#1a1a2e',
      scene: [cityScene, wildernessScene, dragonLandScene, battleScene],
      physics: {
        default: 'arcade',
        arcade: { debug: false }
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
    }

    phaserGame.current = new Phaser.Game(config)

    return () => {
      phaserGame.current?.destroy(true)
      phaserGame.current = null
    }
  }, [])

  const handleAnswer = (optionIndex: number) => {
    const question = questions[currentQuestion]
    const isCorrect = optionIndex === question.answer

    // 根据敌人类型计算伤害
    const damageTable: Record<string, { base: number; enemy: number }> = {
      'slime': { base: 20, enemy: 12 },
      'goblin': { base: 20, enemy: 18 },
      'demon': { base: 25, enemy: 25 },
      'fire_spirit': { base: 22, enemy: 15 },
      'lava_giant': { base: 25, enemy: 22 },
      'dragon_guard': { base: 28, enemy: 28 },
      'dragon': { base: 35, enemy: 40 },  // 龙的攻击很高
    }
    const damages = damageTable[currentEnemyType] || { base: 20, enemy: 15 }

    if (isCorrect) {
      const newCombo = combo + 1
      setCombo(newCombo)
      const damage = damages.base + (newCombo > 1 ? newCombo * 5 : 0)
      setMessage(`正确！${newCombo > 1 ? `连击x${newCombo}！` : ''} -${damage}`)
      setBattlePhase('attack')

      // 设置攻击完成回调
      if (battleSceneRef.current) {
        battleSceneRef.current.onAttackComplete = () => {
          const currentEnemyHp = battleSceneRef.current?.getEnemyHp() ?? 0
          if (currentEnemyHp <= 0) {
            battleSceneRef.current?.victory()
            // 根据敌人类型计算奖励
            const rewardTable: Record<string, { gold: number; exp: number; gems: number }> = {
              'slime': { gold: 10, exp: 20, gems: 0 },
              'goblin': { gold: 20, exp: 40, gems: 0 },
              'demon': { gold: 50, exp: 100, gems: 0 },
              'fire_spirit': { gold: 30, exp: 50, gems: 1 },
              'lava_giant': { gold: 50, exp: 80, gems: 2 },
              'dragon_guard': { gold: 80, exp: 120, gems: 5 },
              'dragon': { gold: 500, exp: 1000, gems: 50 },
            }
            const rewards = rewardTable[currentEnemyType] || { gold: 10, exp: 20, gems: 0 }
            const totalGold = rewards.gold + newCombo * 2
            const totalExp = rewards.exp + newCombo * 5
            const totalGems = rewards.gems + (currentEnemyType === 'dragon' ? newCombo * 2 : 0)

            setGold(g => g + totalGold)
            setExp(e => e + totalExp)
            if (totalGems > 0) {
              setGems(ge => ge + totalGems)
            }

            if (currentEnemyType === 'dragon') {
              setMessage(`🎉 史诗胜利！击败远古巨龙！+${totalGold}💰 +${totalExp}⭐ +${totalGems}💎`)
            } else if (totalGems > 0) {
              setMessage(`胜利！+${totalGold}💰 +${totalExp}⭐ +${totalGems}💎`)
            } else {
              setMessage(`胜利！+${totalGold}金币 +${totalExp}经验`)
            }
          } else {
            setBattlePhase('question')
            setCurrentQuestion(Math.floor(Math.random() * questions.length))
            setMessage('')
          }
        }
      }

      setTimeout(() => {
        battleSceneRef.current?.playerAttack(damage)
      }, 300)
    } else {
      setCombo(0)
      setMessage(`答错了！敌人反击！-${damages.enemy}`)
      setBattlePhase('enemy-turn')

      // 设置攻击完成回调
      if (battleSceneRef.current) {
        battleSceneRef.current.onAttackComplete = () => {
          const currentPlayerHp = battleSceneRef.current?.getPlayerHp() ?? 0
          if (currentPlayerHp <= 0) {
            battleSceneRef.current?.defeat()
            setMessage('战斗失败...')
          } else {
            setBattlePhase('question')
            setCurrentQuestion(Math.floor(Math.random() * questions.length))
            setMessage('')
          }
        }
      }

      setTimeout(() => {
        battleSceneRef.current?.enemyAttack(damages.enemy)
      }, 300)
    }
  }

  // 胜利后继续探索当前地图
  const handleVictoryContinue = () => {
    phaserGame.current?.scene.stop('BattleScene')
    if (currentMap === 'dragonland') {
      setGameState('dragonland')
      phaserGame.current?.scene.start('DragonLandScene')
      dragonLandSceneRef.current?.respawnMonster()
    } else {
      setGameState('wilderness')
      phaserGame.current?.scene.start('WildernessScene')
      wildernessSceneRef.current?.respawnMonster()
    }
    setMessage('')
    setCombo(0)
    setPlayerHp(100)
    battleSceneRef.current?.reset()
  }

  // 失败后回到长安城
  const handleDefeatContinue = () => {
    phaserGame.current?.scene.stop('BattleScene')
    setCurrentMap('city')
    setGameState('city')
    phaserGame.current?.scene.start('CityScene')
    citySceneRef.current?.setPlayerPosition(30, 30)  // 回到城中心
    setMessage('')
    setCombo(0)
    setPlayerHp(100)
    battleSceneRef.current?.reset()
    // 怪物会自动重生
    wildernessSceneRef.current?.respawnMonster()
    dragonLandSceneRef.current?.respawnMonster()
  }

  const handleCloseDialogue = () => {
    setNpcDialogue(null)
    setGameState('city')
  }

  const question = questions[currentQuestion]

  return (
    <div className="h-full relative overflow-hidden">
      {/* 全屏游戏画面 */}
      <div ref={gameRef} className="absolute inset-0 pb-16" />

      {/* 顶部状态栏 */}
      <div className="absolute top-0 left-0 right-0 z-10 p-2 flex justify-between items-center">
        <div className="flex gap-2">
          <div className="bg-yellow-600/90 backdrop-blur rounded-lg px-3 py-1 text-white font-bold text-sm flex items-center gap-1 shadow-lg">
            💰 {gold}
          </div>
          <div className="bg-purple-600/90 backdrop-blur rounded-lg px-3 py-1 text-white font-bold text-sm flex items-center gap-1 shadow-lg">
            ⭐ {exp}
          </div>
          {gems > 0 && (
            <div className="bg-cyan-600/90 backdrop-blur rounded-lg px-3 py-1 text-white font-bold text-sm flex items-center gap-1 shadow-lg">
              💎 {gems}
            </div>
          )}
        </div>
        <div className="bg-black/60 backdrop-blur rounded-lg px-3 py-1 text-white text-sm shadow-lg">
          {currentMap === 'city' ? '🏯 长安城' : currentMap === 'wilderness' ? '🌲 城外野林' : '🐲 龙域秘境'}
        </div>
      </div>

      {/* NPC 对话 */}
      {gameState === 'talking' && npcDialogue && (
        <div className="absolute bottom-20 left-2 right-2 z-20">
          <div className="bg-amber-900/95 backdrop-blur rounded-xl p-3 border-2 border-amber-600 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="text-3xl">👤</div>
              <div className="flex-1">
                <div className="text-amber-400 font-bold text-sm mb-1">{npcDialogue.name}</div>
                <div className="text-white text-sm">{npcDialogue.text}</div>
              </div>
            </div>
            <button
              onClick={handleCloseDialogue}
              className="mt-3 w-full py-2 bg-amber-700 hover:bg-amber-600 text-white rounded-lg text-sm font-bold"
            >
              离开
            </button>
          </div>
        </div>
      )}

      {/* 战斗 UI */}
      {gameState === 'battle' && (
        <div className="absolute inset-0 z-20 pointer-events-none pb-16">
          {/* 血量条 */}
          <div className="absolute top-12 left-2 right-2 pointer-events-auto">
            <div className="bg-black/70 backdrop-blur rounded-xl p-2 flex gap-4">
              <div className="flex-1">
                <div className="flex justify-between text-xs text-white/80 mb-1">
                  <span>少侠</span>
                  <span>{playerHp}/100</span>
                </div>
                <div className="h-3 bg-black/50 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-green-500 to-green-400 transition-all" style={{ width: `${playerHp}%` }} />
                </div>
              </div>
              <div className="flex-1">
                <div className="flex justify-between text-xs text-white/80 mb-1">
                  <span>{
                    {
                      'slime': '妖怪',
                      'goblin': '山贼',
                      'demon': '魔王',
                      'fire_spirit': '火焰精灵',
                      'lava_giant': '熔岩巨人',
                      'dragon_guard': '龙穴守卫',
                      'dragon': '🐲远古巨龙',
                    }[currentEnemyType] || '怪物'
                  }</span>
                  <span>{enemyHp}/{maxEnemyHp}</span>
                </div>
                <div className="h-3 bg-black/50 rounded-full overflow-hidden">
                  <div className={`h-full transition-all ${currentEnemyType === 'dragon' ? 'bg-gradient-to-r from-red-600 to-orange-500' : 'bg-gradient-to-r from-red-500 to-red-400'}`} style={{ width: `${(enemyHp / maxEnemyHp) * 100}%` }} />
                </div>
              </div>
            </div>
          </div>

          {combo > 1 && (
            <div className="absolute top-28 left-1/2 -translate-x-1/2">
              <span className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-4 py-1 rounded-full text-sm font-bold animate-pulse shadow-lg">
                🔥 连击 x{combo}
              </span>
            </div>
          )}

          {message && (
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2">
              <div className="text-yellow-400 font-bold text-lg drop-shadow-lg animate-bounce">{message}</div>
            </div>
          )}

          {battlePhase === 'question' && (
            <div className="absolute bottom-20 left-2 right-2 pointer-events-auto">
              <div className="bg-black/80 backdrop-blur-md rounded-2xl p-4 border border-amber-500/50 shadow-2xl">
                <div className="text-center mb-3">
                  <div className="text-white/60 text-xs mb-2">认识这个字吗？</div>
                  <div className="text-5xl font-bold text-white bg-gradient-to-br from-amber-500 to-red-600 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto shadow-xl border-2 border-amber-400">
                    {question.character}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {question.options.map((option, i) => (
                    <button
                      key={i}
                      onClick={() => handleAnswer(i)}
                      className="py-3 bg-gradient-to-br from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white rounded-xl font-bold text-base shadow-lg active:scale-95 transition-all border border-amber-400/50"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {(battlePhase === 'attack' || battlePhase === 'enemy-turn') && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="text-6xl animate-bounce drop-shadow-2xl">⚔️</div>
            </div>
          )}
        </div>
      )}

      {/* 胜利 */}
      {gameState === 'victory' && (
        <div className="absolute inset-0 z-30 bg-black/50 backdrop-blur-sm flex items-center justify-center pb-16">
          <div className={`backdrop-blur rounded-2xl p-6 border-2 text-center shadow-2xl mx-4 ${
            currentEnemyType === 'dragon'
              ? 'bg-gradient-to-b from-red-900/95 to-amber-900/95 border-yellow-400'
              : 'bg-amber-900/95 border-amber-500'
          }`}>
            <div className="text-5xl mb-2">{currentEnemyType === 'dragon' ? '🐲🎉🐲' : '🎉'}</div>
            <div className={`font-bold text-xl mb-2 ${currentEnemyType === 'dragon' ? 'text-yellow-300' : 'text-amber-300'}`}>
              {currentEnemyType === 'dragon' ? '史诗胜利！屠龙成功！' : '战斗胜利！'}
            </div>
            <div className="text-yellow-400 font-bold mb-4">{message}</div>
            {currentEnemyType === 'dragon' && (
              <div className="text-cyan-300 text-sm mb-4">
                💎 获得大量珍贵宝石！
              </div>
            )}
            <button
              onClick={handleVictoryContinue}
              className={`px-8 py-3 text-white font-bold rounded-full shadow-lg hover:scale-105 transition-transform text-lg ${
                currentEnemyType === 'dragon'
                  ? 'bg-gradient-to-r from-yellow-600 to-orange-500'
                  : 'bg-gradient-to-r from-green-600 to-green-500'
              }`}
            >
              继续探索 →
            </button>
          </div>
        </div>
      )}

      {/* 失败 */}
      {gameState === 'defeat' && (
        <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex items-center justify-center pb-16">
          <div className="bg-slate-900/95 backdrop-blur rounded-2xl p-6 border border-red-500 text-center shadow-2xl mx-4">
            <div className="text-5xl mb-2">😢</div>
            <div className="text-white font-bold text-xl mb-2">战斗失败</div>
            <div className="text-slate-400 mb-4">没关系，回城休息一下再来！</div>
            <button
              onClick={handleDefeatContinue}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold rounded-full shadow-lg hover:scale-105 transition-transform text-lg"
            >
              🏯 返回长安城
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
