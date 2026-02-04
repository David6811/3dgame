import Phaser from 'phaser'
import { isoToScreen, screenToIso, TILE_WIDTH, TILE_HEIGHT } from '../utils/isometric'

export class CityScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private pet!: Phaser.GameObjects.Container
  private npcs: Phaser.GameObjects.Container[] = []
  private cityGate!: Phaser.GameObjects.Container
  private targetIsoX = 75
  private targetIsoY = 140
  private playerIsoX = 75
  private playerIsoY = 140
  private petIsoX = 74
  private petIsoY = 141
  private isTransitioning = false

  public onExitCity?: () => void
  public onTalkToNpc?: (npcName: string, dialogue: string) => void
  public onEnterBuilding?: (buildingName: string) => void

  private gridWidth = 150
  private gridHeight = 150
  private offsetX = 0
  private offsetY = 0

  constructor() {
    super({ key: 'CityScene' })
  }

  preload() {
    // Load floor tiles (just 2 types)
    this.load.image('stone', '/assets/tiles/extracted/stone_0.png')
    this.load.image('road', '/assets/tiles/extracted/road_3.png')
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

    this.createMoat()
    this.createIsoGround()
    this.createCityWalls()
    this.createBuildings()
    this.createNpcs()
    this.createCityGate()
    this.createPlayer()
    this.createPet()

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
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        const pos = isoToScreen(x, y, this.offsetX, this.offsetY)

        // 主干道 (中央十字)
        const isMainRoadV = x >= 73 && x <= 77
        const isMainRoadH = y >= 73 && y <= 77

        // 次干道 (棋盘格布局)
        const isSecondRoadV1 = x >= 35 && x <= 38
        const isSecondRoadV2 = x >= 110 && x <= 113
        const isSecondRoadH1 = y >= 35 && y <= 38
        const isSecondRoadH2 = y >= 95 && y <= 98
        const isSecondRoadH3 = y >= 135 && y <= 138

        // 小巷 (更多分支)
        const isAlleyV1 = x >= 18 && x <= 20
        const isAlleyV2 = x >= 52 && x <= 54
        const isAlleyV3 = x >= 95 && x <= 97
        const isAlleyV4 = x >= 130 && x <= 132
        const isAlleyH1 = y >= 18 && y <= 20
        const isAlleyH2 = y >= 55 && y <= 57
        const isAlleyH3 = y >= 115 && y <= 117

        const isRoad = isMainRoadV || isMainRoadH ||
                      isSecondRoadV1 || isSecondRoadV2 ||
                      isSecondRoadH1 || isSecondRoadH2 || isSecondRoadH3 ||
                      isAlleyV1 || isAlleyV2 || isAlleyV3 || isAlleyV4 ||
                      isAlleyH1 || isAlleyH2 || isAlleyH3

        const tile = this.add.image(pos.x, pos.y, isRoad ? 'road' : 'stone')
        tile.setDepth(0)
      }
    }
  }

  createMoat() {
    const moat = this.add.graphics()
    const wallThickness = 3 // 城墙厚度
    const moatWidth = 6 // 护城河宽度
    const moatStart = wallThickness + 1 // 护城河起始位置（城墙外）

    // 护城河颜色
    const waterColors = [0x2e7b9a, 0x2a6b8a, 0x26607a, 0x225570]

    // 绘制护城河（城墙外围）
    for (let i = -moatStart - moatWidth; i < this.gridWidth + moatStart + moatWidth; i++) {
      for (let j = -moatStart - moatWidth; j < this.gridHeight + moatStart + moatWidth; j++) {
        // 判断是否在护城河区域
        const distFromWest = i + moatStart
        const distFromEast = this.gridWidth + moatStart - 1 - i
        const distFromNorth = j + moatStart
        const distFromSouth = this.gridHeight + moatStart - 1 - j

        const minDist = Math.min(distFromWest, distFromEast, distFromNorth, distFromSouth)

        // 只在护城河范围内绘制（城墙外 moatWidth 格）
        if (minDist < 0 && minDist >= -moatWidth) {
          const pos = isoToScreen(i, j, this.offsetX, this.offsetY)
          const colorIndex = Math.abs((i + j) % 4)

          moat.fillStyle(waterColors[colorIndex], 0.9)
          moat.beginPath()
          moat.moveTo(pos.x, pos.y - TILE_HEIGHT / 2)
          moat.lineTo(pos.x + TILE_WIDTH / 2, pos.y)
          moat.lineTo(pos.x, pos.y + TILE_HEIGHT / 2)
          moat.lineTo(pos.x - TILE_WIDTH / 2, pos.y)
          moat.closePath()
          moat.fill()
        }
      }
    }
    moat.setDepth(-1)
  }

  createCityWalls() {
    const wallHeight = 100
    const wallThickness = 3 // 城墙厚度（格子数）

    // 北墙 (y = -1, x 从 -1 到 gridWidth)
    for (let x = -1; x <= this.gridWidth; x++) {
      if (x >= 72 && x <= 78) continue // 北门
      for (let t = 0; t < wallThickness; t++) {
        this.drawWallTile(x, -1 - t, wallHeight, 'north')
      }
    }

    // 南墙 (y = gridHeight, x 从 -1 到 gridWidth)
    for (let x = -1; x <= this.gridWidth; x++) {
      if (x >= 72 && x <= 78) continue // 南门
      for (let t = 0; t < wallThickness; t++) {
        this.drawWallTile(x, this.gridHeight + t, wallHeight, 'south')
      }
    }

    // 西墙 (x = -1, y 从 0 到 gridHeight-1)
    for (let y = 0; y < this.gridHeight; y++) {
      if (y >= 72 && y <= 78) continue // 西门
      for (let t = 0; t < wallThickness; t++) {
        this.drawWallTile(-1 - t, y, wallHeight, 'west')
      }
    }

    // 东墙 (x = gridWidth, y 从 0 到 gridHeight-1)
    for (let y = 0; y < this.gridHeight; y++) {
      if (y >= 72 && y <= 78) continue // 东门
      for (let t = 0; t < wallThickness; t++) {
        this.drawWallTile(this.gridWidth + t, y, wallHeight, 'east')
      }
    }

    // 四角城楼
    this.drawCornerTower(-2, -2, '西北角楼')
    this.drawCornerTower(this.gridWidth + 1, -2, '东北角楼')
    this.drawCornerTower(-2, this.gridHeight + 1, '西南角楼')
    this.drawCornerTower(this.gridWidth + 1, this.gridHeight + 1, '东南角楼')
  }

  drawWallTile(x: number, y: number, height: number, side: string) {
    const pos = isoToScreen(x, y, this.offsetX, this.offsetY)
    const wall = this.add.graphics()

    // 根据墙的位置决定颜色（朝向玩家的面更亮）
    const rightColor = (side === 'north' || side === 'east') ? 0x808080 : 0x606060
    const leftColor = (side === 'north' || side === 'west') ? 0x707070 : 0x505050
    const topColor = 0x909090

    // 右面
    wall.fillStyle(rightColor)
    wall.beginPath()
    wall.moveTo(0, 0)
    wall.lineTo(TILE_WIDTH / 2, TILE_HEIGHT / 4)
    wall.lineTo(TILE_WIDTH / 2, TILE_HEIGHT / 4 - height)
    wall.lineTo(0, -height)
    wall.closePath()
    wall.fill()

    // 左面
    wall.fillStyle(leftColor)
    wall.beginPath()
    wall.moveTo(0, 0)
    wall.lineTo(-TILE_WIDTH / 2, TILE_HEIGHT / 4)
    wall.lineTo(-TILE_WIDTH / 2, TILE_HEIGHT / 4 - height)
    wall.lineTo(0, -height)
    wall.closePath()
    wall.fill()

    // 顶面
    wall.fillStyle(topColor)
    wall.beginPath()
    wall.moveTo(0, -height)
    wall.lineTo(TILE_WIDTH / 2, TILE_HEIGHT / 4 - height)
    wall.lineTo(0, TILE_HEIGHT / 2 - height)
    wall.lineTo(-TILE_WIDTH / 2, TILE_HEIGHT / 4 - height)
    wall.closePath()
    wall.fill()

    // 城垛
    if ((x + y) % 3 === 0) {
      wall.fillStyle(0xa0a0a0)
      wall.fillRect(-6, -height - 15, 12, 15)
    }

    wall.setPosition(pos.x, pos.y)
    wall.setDepth(pos.y + height)
  }

  drawCornerTower(x: number, y: number, name: string) {
    const pos = isoToScreen(x, y, this.offsetX, this.offsetY)
    const tower = this.add.container(pos.x, pos.y)

    const g = this.add.graphics()

    // 塔基
    this.drawIsoBox(g, 120, 120, 40, 0x707070, 0x505050, 0x606060, 0)

    // 塔身
    this.drawIsoBox(g, 100, 100, 120, 0x808080, 0x606060, 0x707070, -40)

    // 塔顶
    this.drawIsoRoof(g, 130, 130, 50, 0x8b0000, -160)

    tower.add(g)

    const nameText = this.add.text(0, -230, name, {
      fontSize: '12px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    tower.add(nameText)

    tower.setDepth(pos.y + 200)
  }

  createBuildings() {
    // 地图 150x150，建筑放在 15-135 范围内确保在地面上
    // 道路: x=18-20,35-38,52-54,73-77,95-97,110-113,130-132
    //       y=18-20,35-38,55-57,73-77,95-98,115-117,135-138

    // ============ 中央皇城区 (y=22-50) ============
    this.createMainHall(75, 22)  // 长安府衙
    this.createIsoTemple(58, 25, '文庙')
    this.createIsoTemple(92, 25, '武庙')
    this.createIsoShop(48, 42, '税务司', 0x666666)
    this.createIsoShop(102, 42, '刑部司', 0x444444)
    this.createIsoTower(42, 48, '西阙楼')
    this.createIsoTower(106, 48, '东阙楼')

    // ============ 西城商业区 (x=22-48, y=22-68) ============
    this.createIsoPagoda(25, 25, '悦来客栈')
    this.createIsoShop(25, 42, '药铺', 0xcc4444)
    this.createIsoShop(25, 60, '米店', 0xddaa44)

    this.createIsoPagoda(42, 25, '钱庄')
    this.createIsoShop(42, 42, '当铺', 0x886644)
    this.createIsoShop(42, 60, '茶馆', 0x885522)

    // ============ 东城商业区 (x=100-128, y=22-68) ============
    this.createIsoPagoda(105, 25, '聚贤楼')
    this.createIsoShop(105, 42, '绸缎庄', 0xaa4466)
    this.createIsoShop(105, 60, '染坊', 0x9944cc)

    this.createIsoPagoda(122, 25, '百货商行')
    this.createIsoShop(122, 42, '杂货铺', 0x668844)
    this.createIsoShop(122, 60, '粮铺', 0xccaa44)

    // ============ 南城区 (y=82-125) ============
    this.createIsoPagoda(48, 82, '望月楼')
    this.createIsoShop(48, 100, '茶水铺', 0x885522)
    this.createIsoShop(48, 120, '小吃店', 0xcc8844)

    this.createIsoPagoda(65, 82, '醉仙居')
    this.createIsoShop(65, 100, '酒肆', 0xaa6644)
    this.createIsoShop(65, 120, '面馆', 0xddaa66)

    this.createIsoPagoda(85, 82, '赌坊')
    this.createIsoShop(85, 100, '彩票铺', 0x44cc44)
    this.createIsoShop(85, 120, '马厩', 0x8b4513)

    this.createIsoPagoda(102, 82, '群芳阁')
    this.createIsoShop(102, 100, '胭脂铺', 0xff6699)
    this.createIsoShop(102, 120, '兵器库', 0x555555)

    // ============ 庙宇 ============
    this.createIsoTemple(25, 82, '城隍庙')
    this.createIsoTemple(122, 82, '关帝庙')

    // ============ 水井 ============
    const wellPositions = [
      { x: 32, y: 32 }, { x: 65, y: 32 }, { x: 85, y: 32 },
      { x: 32, y: 65 }, { x: 65, y: 65 }, { x: 85, y: 65 },
      { x: 32, y: 100 }, { x: 65, y: 100 }, { x: 85, y: 100 },
    ]
    wellPositions.forEach(p => this.createIsoWell(p.x, p.y))

    // ============ 民居分布 ============
    // 西侧民居
    for (let i = 0; i < 4; i++) {
      this.createIsoHouse(15, 25 + i * 25)
    }
    // 东侧民居
    for (let i = 0; i < 4; i++) {
      this.createIsoHouse(135, 25 + i * 25)
    }
    // 南侧民居
    for (let i = 0; i < 4; i++) {
      this.createIsoHouse(40 + i * 25, 130)
    }

    this.createLanterns()
  }

  // 绘制等角立方体的三个可见面 (平底，无尖角)
  drawIsoBox(g: Phaser.GameObjects.Graphics, w: number, d: number, h: number,
             topColor: number, leftColor: number, rightColor: number, baseY = 0) {
    // w = 宽度(向右), d = 深度(向左后), h = 高度
    const rx = w / 2, ry = w / 4
    const lx = -d / 2, ly = d / 4

    // 底部用平底 (不再有V形尖角)
    const rightBottom = { x: rx, y: baseY }
    const leftBottom = { x: lx, y: baseY }
    const frontTop = { x: 0, y: baseY - h }
    const rightTop = { x: rx, y: baseY - h + ry }
    const leftTop = { x: lx, y: baseY - h + ly }
    const backTop = { x: rx + lx, y: baseY - h + ry + ly }

    // 右面 (平底矩形)
    g.fillStyle(rightColor)
    g.beginPath()
    g.moveTo(0, baseY)
    g.lineTo(rightBottom.x, rightBottom.y)
    g.lineTo(rightTop.x, rightTop.y)
    g.lineTo(frontTop.x, frontTop.y)
    g.closePath()
    g.fill()

    // 左面 (平底矩形)
    g.fillStyle(leftColor)
    g.beginPath()
    g.moveTo(0, baseY)
    g.lineTo(leftBottom.x, leftBottom.y)
    g.lineTo(leftTop.x, leftTop.y)
    g.lineTo(frontTop.x, frontTop.y)
    g.closePath()
    g.fill()

    // 顶面
    g.fillStyle(topColor)
    g.beginPath()
    g.moveTo(frontTop.x, frontTop.y)
    g.lineTo(rightTop.x, rightTop.y)
    g.lineTo(backTop.x, backTop.y)
    g.lineTo(leftTop.x, leftTop.y)
    g.closePath()
    g.fill()

    // 边线增强立体感
    g.lineStyle(1, 0x000000, 0.3)
    g.lineBetween(0, baseY, frontTop.x, frontTop.y)
    g.lineBetween(rightBottom.x, rightBottom.y, rightTop.x, rightTop.y)
    g.lineBetween(leftBottom.x, leftBottom.y, leftTop.x, leftTop.y)
    g.lineBetween(frontTop.x, frontTop.y, rightTop.x, rightTop.y)
    g.lineBetween(frontTop.x, frontTop.y, leftTop.x, leftTop.y)
    g.lineBetween(rightTop.x, rightTop.y, backTop.x, backTop.y)
    g.lineBetween(leftTop.x, leftTop.y, backTop.x, backTop.y)
  }

  // 绘制等角屋顶 (四面坡顶)
  drawIsoRoof(g: Phaser.GameObjects.Graphics, w: number, d: number, h: number,
              color: number, baseY: number) {
    const rx = w / 2, ry = w / 4
    const lx = -d / 2, ly = d / 4

    const front = { x: 0, y: baseY }
    const right = { x: rx, y: baseY + ry }
    const left = { x: lx, y: baseY + ly }
    const back = { x: rx + lx, y: baseY + ry + ly }
    const peak = { x: (rx + lx) / 2, y: baseY - h + (ry + ly) / 2 }

    // 前面
    g.fillStyle(color)
    g.beginPath()
    g.moveTo(front.x, front.y)
    g.lineTo(right.x, right.y)
    g.lineTo(peak.x, peak.y)
    g.closePath()
    g.fill()

    // 右面
    g.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(15).color)
    g.beginPath()
    g.moveTo(right.x, right.y)
    g.lineTo(back.x, back.y)
    g.lineTo(peak.x, peak.y)
    g.closePath()
    g.fill()

    // 左面
    g.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(25).color)
    g.beginPath()
    g.moveTo(front.x, front.y)
    g.lineTo(left.x, left.y)
    g.lineTo(peak.x, peak.y)
    g.closePath()
    g.fill()

    // 后面
    g.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(35).color)
    g.beginPath()
    g.moveTo(left.x, left.y)
    g.lineTo(back.x, back.y)
    g.lineTo(peak.x, peak.y)
    g.closePath()
    g.fill()
  }

  createIsoHouse(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2  // 地面位置
    const house = this.add.container(pos.x, groundY)

    const shadow = this.add.ellipse(0, 10, 180, 90, 0x000000, 0.2)
    house.add(shadow)

    const g = this.add.graphics()

    // 墙体 (大房子)
    this.drawIsoBox(g, 200, 200, 180, 0xf5e6d3, 0xd4c4a8, 0xe8dcc8, 0)

    // 门 (在前面中央)
    g.fillStyle(0x654321)
    g.beginPath()
    g.moveTo(-15, 0)
    g.lineTo(15, 0)
    g.lineTo(15, -100)
    g.lineTo(-15, -100)
    g.closePath()
    g.fill()

    // 窗户 (右面)
    g.fillStyle(0x4a3728)
    g.beginPath()
    g.moveTo(45, -10)
    g.lineTo(80, 8)
    g.lineTo(80, -70)
    g.lineTo(45, -88)
    g.closePath()
    g.fill()

    // 窗户 (左面)
    g.fillStyle(0x3a2718)
    g.beginPath()
    g.moveTo(-70, -20)
    g.lineTo(-100, -5)
    g.lineTo(-100, -85)
    g.lineTo(-70, -100)
    g.closePath()
    g.fill()

    // 屋顶
    this.drawIsoRoof(g, 230, 230, 100, 0x5a5a5a, -180)

    house.add(g)
    house.setDepth(pos.y + 150)

    // 点击进入
    house.setSize(200, 280)
    house.setInteractive({ useHandCursor: true })
    house.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation()
      this.onEnterBuilding?.('民居')
    })
  }

  createIsoTemple(isoX: number, isoY: number, name: string) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const temple = this.add.container(pos.x, groundY)

    const shadow = this.add.ellipse(0, 15, 320, 160, 0x000000, 0.2)
    temple.add(shadow)

    const g = this.add.graphics()

    // 台基 (大庙宇)
    this.drawIsoBox(g, 380, 330, 45, 0x808080, 0x606060, 0x707070, 0)

    // 主殿
    this.drawIsoBox(g, 330, 280, 220, 0xf5e6d3, 0xc9a66b, 0xe8dcc8, -45)

    // 红柱 (前角)
    this.drawIsoBox(g, 35, 35, 210, 0xcc0000, 0x880000, 0xaa0000, -45)

    // 红柱 (右侧)
    g.fillStyle(0xaa0000)
    g.beginPath()
    g.moveTo(130, -25)
    g.lineTo(150, -15)
    g.lineTo(150, -245)
    g.lineTo(130, -255)
    g.closePath()
    g.fill()

    // 大门
    g.fillStyle(0x660000)
    g.beginPath()
    g.moveTo(-25, -45)
    g.lineTo(70, 2)
    g.lineTo(70, -165)
    g.lineTo(-25, -212)
    g.closePath()
    g.fill()

    // 门钉装饰
    g.fillStyle(0xffd700)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 4; col++) {
        const dotX = col * 20 + 5
        const dotY = -75 - row * 25 + col * 10
        g.fillCircle(dotX, dotY, 5)
      }
    }

    // 主屋顶
    this.drawIsoRoof(g, 400, 350, 110, 0x8b0000, -265)

    // 二层小殿
    this.drawIsoBox(g, 200, 170, 95, 0xf5e6d3, 0xc9a66b, 0xe8dcc8, -375)

    // 二层屋顶
    this.drawIsoRoof(g, 245, 215, 85, 0xa00000, -470)

    // 宝顶
    g.fillStyle(0xffd700)
    g.fillCircle(0, -570, 18)

    temple.add(g)

    const nameText = this.add.text(0, -610, name, {
      fontSize: '20px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5)
    temple.add(nameText)
    temple.setDepth(pos.y + 400)

    // 点击进入
    temple.setSize(330, 600)
    temple.setInteractive({ useHandCursor: true })
    temple.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation()
      this.onEnterBuilding?.(name)
    })
  }

  createIsoTower(isoX: number, isoY: number, name: string) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const tower = this.add.container(pos.x, groundY)

    const shadow = this.add.ellipse(0, 15, 200, 100, 0x000000, 0.2)
    tower.add(shadow)

    const g = this.add.graphics()

    // 塔基 (石头) - 大塔楼
    this.drawIsoBox(g, 220, 200, 120, 0x808080, 0x505050, 0x606060, 0)

    // 一层
    this.drawIsoBox(g, 190, 170, 160, 0xf5e6d3, 0xc9a66b, 0xe8dcc8, -120)
    this.drawIsoRoof(g, 230, 205, 55, 0x8b0000, -280)

    // 二层
    this.drawIsoBox(g, 150, 135, 140, 0xf5e6d3, 0xc9a66b, 0xe8dcc8, -335)
    this.drawIsoRoof(g, 190, 168, 50, 0x8b0000, -475)

    // 三层
    this.drawIsoBox(g, 110, 100, 115, 0xf5e6d3, 0xc9a66b, 0xe8dcc8, -525)
    this.drawIsoRoof(g, 150, 135, 48, 0x8b0000, -640)

    // 塔尖
    g.fillStyle(0xffd700)
    g.beginPath()
    g.moveTo(-20, -688)
    g.lineTo(20, -688)
    g.lineTo(0, -780)
    g.closePath()
    g.fill()

    tower.add(g)

    const nameText = this.add.text(0, -810, name, {
      fontSize: '18px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5)
    tower.add(nameText)
    tower.setDepth(pos.y + 600)

    // 点击进入
    tower.setSize(220, 800)
    tower.setInteractive({ useHandCursor: true })
    tower.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation()
      this.onEnterBuilding?.(name)
    })
  }

  createIsoWell(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const well = this.add.container(pos.x, groundY)

    const g = this.add.graphics()

    // 井台 (大井)
    this.drawIsoBox(g, 140, 140, 35, 0x909090, 0x606060, 0x707070, 15)

    // 井口 (黑色)
    g.fillStyle(0x1a1a1a)
    g.beginPath()
    g.moveTo(0, -20)
    g.lineTo(35, -2)
    g.lineTo(0, 16)
    g.lineTo(-35, -2)
    g.closePath()
    g.fill()

    // 井架支柱
    this.drawIsoBox(g, 16, 16, 140, 0x8b4513, 0x5a3010, 0x6b3515, -20)

    // 横梁
    g.fillStyle(0x6b3515)
    g.beginPath()
    g.moveTo(-55, -160)
    g.lineTo(55, -160)
    g.lineTo(55, -148)
    g.lineTo(-55, -148)
    g.closePath()
    g.fill()

    // 水桶
    g.fillStyle(0x654321)
    g.beginPath()
    g.moveTo(30, -140)
    g.lineTo(55, -140)
    g.lineTo(50, -105)
    g.lineTo(35, -105)
    g.closePath()
    g.fill()

    well.add(g)
    well.setDepth(pos.y + 60)
  }

  createIsoPagoda(isoX: number, isoY: number, name: string) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const building = this.add.container(pos.x, groundY)

    const shadow = this.add.ellipse(0, 15, 280, 140, 0x000000, 0.2)
    building.add(shadow)

    const g = this.add.graphics()

    // 基座 (大楼阁)
    this.drawIsoBox(g, 320, 285, 50, 0x707070, 0x505050, 0x606060, 0)

    // 一层主体
    this.drawIsoBox(g, 285, 250, 200, 0xf5e6d3, 0xc9a66b, 0xe8dcc8, -50)

    // 红色柱子 (前角)
    this.drawIsoBox(g, 28, 28, 190, 0xcc0000, 0x990000, 0xaa0000, -50)

    // 红色柱子 (右侧)
    g.fillStyle(0xaa0000)
    g.beginPath()
    g.moveTo(115, -50 + 58)
    g.lineTo(130, -50 + 65)
    g.lineTo(130, -240 + 65)
    g.lineTo(115, -240 + 58)
    g.closePath()
    g.fill()

    // 门
    g.fillStyle(0x4a2010)
    g.beginPath()
    g.moveTo(-18, -50)
    g.lineTo(45, -18)
    g.lineTo(45, -155)
    g.lineTo(-18, -187)
    g.closePath()
    g.fill()

    // 一层屋檐
    this.drawIsoRoof(g, 350, 320, 80, 0x8b0000, -250)

    // 二层
    this.drawIsoBox(g, 175, 158, 110, 0xf5e6d3, 0xc9a66b, 0xe8dcc8, -330)

    // 二层屋顶
    this.drawIsoRoof(g, 230, 210, 70, 0xa00000, -440)

    // 顶部装饰
    g.fillStyle(0xffd700)
    g.fillCircle(0, -525, 18)

    building.add(g)

    const nameText = this.add.text(0, -565, name, {
      fontSize: '20px',
      color: '#ffd700',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5)
    building.add(nameText)
    building.setDepth(pos.y + 350)

    // 点击进入
    building.setSize(285, 550)
    building.setInteractive({ useHandCursor: true })
    building.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation()
      this.onEnterBuilding?.(name)
    })
  }

  createIsoShop(isoX: number, isoY: number, name: string, color: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const shop = this.add.container(pos.x, groundY)

    const shadow = this.add.ellipse(0, 12, 220, 110, 0x000000, 0.2)
    shop.add(shadow)

    const g = this.add.graphics()

    // 店铺主体 (大店铺)
    this.drawIsoBox(g, 250, 220, 200, 0xf5deb3, 0xc9a66b, 0xdeb887, 0)

    // 店面门帘/招牌区 (前面)
    g.fillStyle(color)
    g.beginPath()
    g.moveTo(-30, 0)
    g.lineTo(90, 60)
    g.lineTo(90, -100)
    g.lineTo(-30, -160)
    g.closePath()
    g.fill()

    // 门
    g.fillStyle(0x4a3020)
    g.beginPath()
    g.moveTo(5, 18)
    g.lineTo(70, 50)
    g.lineTo(70, -50)
    g.lineTo(5, -82)
    g.closePath()
    g.fill()

    // 屋顶
    this.drawIsoRoof(g, 290, 250, 90, 0x4a4a4a, -200)

    shop.add(g)

    const nameText = this.add.text(0, -310, name, {
      fontSize: '18px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5)
    shop.add(nameText)
    shop.setDepth(pos.y + 200)

    // 点击进入
    shop.setSize(250, 310)
    shop.setInteractive({ useHandCursor: true })
    shop.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation()
      this.onEnterBuilding?.(name)
    })
  }

  createMainHall(isoX: number, isoY: number) {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const hall = this.add.container(pos.x, groundY)

    const shadow = this.add.ellipse(0, 20, 480, 240, 0x000000, 0.2)
    hall.add(shadow)

    const g = this.add.graphics()

    // 大台基 (宏伟府衙)
    this.drawIsoBox(g, 550, 490, 70, 0x909090, 0x606060, 0x707070, 0)

    // 主殿
    this.drawIsoBox(g, 490, 430, 280, 0xf5e6d3, 0xc9a66b, 0xe8dcc8, -70)

    // 红柱阵列 (前面)
    const pillarPositions = [
      { x: 0, y: -70 },
      { x: 100, y: -20 },
      { x: 200, y: 30 },
    ]
    pillarPositions.forEach(p => {
      g.fillStyle(0xcc0000)
      g.beginPath()
      g.moveTo(p.x - 18, p.y)
      g.lineTo(p.x + 18, p.y + 18)
      g.lineTo(p.x + 18, p.y - 260)
      g.lineTo(p.x - 18, p.y - 278)
      g.closePath()
      g.fill()
    })

    // 大门
    g.fillStyle(0x8b0000)
    g.beginPath()
    g.moveTo(-35, -70)
    g.lineTo(85, 0)
    g.lineTo(85, -200)
    g.lineTo(-35, -270)
    g.closePath()
    g.fill()

    // 门上金钉
    g.fillStyle(0xffd700)
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 5; col++) {
        const dx = col * 22 + 5
        const dy = -100 - row * 25 + col * 11
        g.fillCircle(dx, dy, 5)
      }
    }

    // 主屋顶 (金色琉璃瓦)
    this.drawIsoRoof(g, 580, 520, 140, 0xdaa520, -350)

    // 二层
    this.drawIsoBox(g, 300, 270, 155, 0xf5e6d3, 0xc9a66b, 0xe8dcc8, -490)
    this.drawIsoRoof(g, 365, 330, 110, 0xffc125, -645)

    // 三层 (宝塔顶)
    this.drawIsoBox(g, 170, 155, 110, 0xf5e6d3, 0xc9a66b, 0xe8dcc8, -755)
    this.drawIsoRoof(g, 220, 200, 95, 0xff8c00, -865)

    // 宝顶
    g.fillStyle(0xffd700)
    g.fillCircle(0, -980, 28)

    hall.add(g)

    // 匾额
    const plaque = this.add.graphics()
    plaque.fillStyle(0x8b0000)
    plaque.fillRoundedRect(-120, -580, 240, 70, 10)
    hall.add(plaque)

    const title = this.add.text(0, -545, '长安府衙', {
      fontSize: '32px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5)
    hall.add(title)

    hall.setDepth(pos.y + 550)

    // 点击进入
    hall.setSize(490, 1000)
    hall.setInteractive({ useHandCursor: true })
    hall.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation()
      this.onEnterBuilding?.('长安府衙')
    })
  }

  createLanterns() {
    const lanternPositions = [
      // 中央主街灯笼
      { x: 70, y: 40 }, { x: 80, y: 40 },
      { x: 70, y: 60 }, { x: 80, y: 60 },
      { x: 70, y: 90 }, { x: 80, y: 90 },
      { x: 70, y: 110 }, { x: 80, y: 110 },
      // 横街灯笼
      { x: 40, y: 70 }, { x: 40, y: 80 },
      { x: 60, y: 70 }, { x: 60, y: 80 },
      { x: 90, y: 70 }, { x: 90, y: 80 },
      { x: 110, y: 70 }, { x: 110, y: 80 },
      // 府衙前
      { x: 68, y: 20 }, { x: 82, y: 20 },
      // 南城门前
      { x: 70, y: 145 }, { x: 80, y: 145 },
      // 四角
      { x: 15, y: 15 }, { x: 135, y: 15 },
      { x: 15, y: 135 }, { x: 135, y: 135 },
    ]
    lanternPositions.forEach(p => {
      const pos = isoToScreen(p.x, p.y, this.offsetX, this.offsetY)
      const groundY = pos.y + TILE_HEIGHT / 2
      const lantern = this.add.container(pos.x, groundY)
      const g = this.add.graphics()
      g.fillStyle(0x8b4513)
      g.fillRect(-3, -75, 6, 75)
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
      // 皇城区
      { x: 75, y: 25, name: '守卫队长', color: 0x4169e1, dialogue: '城外妖怪作乱，小姑娘可要小心！' },
      { x: 70, y: 20, name: '官员', color: 0x8b0000, dialogue: '本官奉命镇守长安，有何贵干？' },
      { x: 80, y: 20, name: '文官', color: 0x8b4513, dialogue: '诗书礼乐，君子六艺也！' },
      // 西城区
      { x: 18, y: 18, name: '老板娘', color: 0xff69b4, dialogue: '欢迎光临客栈！远道而来的小姑娘，要不要歇歇脚？' },
      { x: 22, y: 15, name: '药师', color: 0x44aa44, dialogue: '本店有上好的金创药，保证药到病除！' },
      { x: 38, y: 18, name: '钱庄掌柜', color: 0xdaa520, dialogue: '本钱庄童叟无欺，汇通天下！' },
      { x: 18, y: 42, name: '铁匠', color: 0x666666, dialogue: '想要好兵器？那得先学好本领！' },
      { x: 25, y: 45, name: '铁匠学徒', color: 0x555555, dialogue: '师傅说我还要再练三年...' },
      { x: 38, y: 42, name: '茶博士', color: 0x228b22, dialogue: '来一壶好茶，听我讲讲城里的趣事？' },
      { x: 42, y: 48, name: '书生', color: 0x4488cc, dialogue: '读书破万卷，下笔如有神！' },
      // 东城区
      { x: 118, y: 18, name: '绸缎商', color: 0xaa4466, dialogue: '上好的蜀锦，苏绣，应有尽有！' },
      { x: 125, y: 15, name: '货郎', color: 0x886644, dialogue: '针头线脑，应有尽有！' },
      { x: 138, y: 18, name: '账房先生', color: 0x776655, dialogue: '算盘一响，黄金万两！' },
      { x: 118, y: 42, name: '店小二', color: 0xcc8844, dialogue: '客官里边请！本店好酒好菜管够！' },
      { x: 125, y: 45, name: '厨师', color: 0xeeeeee, dialogue: '今日特色：东坡肉、西湖醋鱼！' },
      { x: 138, y: 42, name: '艺人', color: 0xcc44aa, dialogue: '今晚有好戏，客官要来看吗？' },
      // 南城区
      { x: 58, y: 108, name: '茶水妹', color: 0x88ccaa, dialogue: '喝杯茶解解渴吧！' },
      { x: 78, y: 108, name: '跑堂', color: 0xccaa88, dialogue: '醉仙居的酒，一喝就上头！' },
      { x: 98, y: 108, name: '花魁', color: 0xff6699, dialogue: '公子，进来坐坐？' },
      { x: 58, y: 128, name: '赌徒', color: 0x44cc44, dialogue: '今天手气不错，要不要来两把？' },
      { x: 78, y: 128, name: '马夫', color: 0x8b4513, dialogue: '好马识途，日行千里！' },
      { x: 98, y: 128, name: '镖师', color: 0x555588, dialogue: '走镖二十年，从未失手！' },
      // 中央区域
      { x: 55, y: 75, name: '商贩', color: 0xaa8844, dialogue: '新鲜的瓜果蔬菜，便宜卖了！' },
      { x: 95, y: 75, name: '货商', color: 0x88aa44, dialogue: '西域香料，南洋珠宝！' },
      { x: 75, y: 95, name: '行脚僧', color: 0xffaa00, dialogue: '阿弥陀佛，施主有礼了。' },
      // 城门
      { x: 75, y: 145, name: '门卫', color: 0x4444aa, dialogue: '出城往南，小心山贼野兽！' },
    ]
    npcData.forEach(data => {
      const npc = this.createNpc(data.x, data.y, data.name, data.color, data.dialogue)
      this.npcs.push(npc)
    })
  }

  createNpc(isoX: number, isoY: number, name: string, color: number, dialogue: string): Phaser.GameObjects.Container {
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    const npc = this.add.container(pos.x, groundY)
    const shadow = this.add.ellipse(0, 5, 40, 20, 0x000000, 0.3)
    npc.add(shadow)
    const g = this.add.graphics()
    g.fillStyle(color)
    g.fillRoundedRect(-15, -52, 30, 52, 8)
    g.fillStyle(0xffdbac)
    g.fillCircle(0, -72, 18)
    g.fillStyle(0x333333)
    g.fillCircle(0, -87, 10)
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

    // 点击交互
    npc.setSize(60, 120)
    npc.setInteractive({ useHandCursor: true })
    npc.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation()
      this.onTalkToNpc?.(name, dialogue)
    })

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
    const pos = isoToScreen(75, 148, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    this.cityGate = this.add.container(pos.x, groundY)
    const g = this.add.graphics()
    // 城墙 (更大更宏伟)
    g.fillStyle(0x808080)
    g.fillRect(-200, -120, 400, 160)
    // 城垛
    g.fillStyle(0x707070)
    for (let i = -190; i < 190; i += 35) {
      g.fillRect(i, -135, 25, 20)
    }
    // 城门洞
    g.fillStyle(0x2d1f1f)
    g.fillRect(-70, -90, 140, 130)
    // 城门匾额
    g.fillStyle(0x8b0000)
    g.fillRoundedRect(-70, -150, 140, 45, 10)
    this.cityGate.add(g)
    const gateText = this.add.text(0, -128, '南城门', {
      fontSize: '22px',
      color: '#ffd700',
      fontStyle: 'bold',
    }).setOrigin(0.5)
    this.cityGate.add(gateText)
    const hint = this.add.text(0, 70, '[ 出城 ]', {
      fontSize: '16px',
      color: '#00ff00',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setVisible(false)
    this.cityGate.add(hint)
    this.cityGate.setData('hint', hint)
    this.cityGate.setData('isoX', 75)
    this.cityGate.setData('isoY', 148)
    this.cityGate.setDepth(pos.y + 150)
  }

  createPlayer() {
    const pos = isoToScreen(this.playerIsoX, this.playerIsoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    this.player = this.add.container(pos.x, groundY)
    const shadow = this.add.ellipse(0, 5, 40, 20, 0x000000, 0.3)
    this.player.add(shadow)
    const g = this.add.graphics()
    this.drawPlayer(g)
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

  drawPlayer(g: Phaser.GameObjects.Graphics) {
    g.clear()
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
  }

  createPet() {
    const pos = isoToScreen(this.petIsoX, this.petIsoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    this.pet = this.add.container(pos.x, groundY)

    // 影子
    const shadow = this.add.ellipse(0, 5, 35, 18, 0x000000, 0.3)
    this.pet.add(shadow)

    const g = this.add.graphics()

    // 可爱的小狐狸宠物
    // 身体 - 圆润的橙色身体
    g.fillStyle(0xff8c00)
    g.fillEllipse(0, -15, 40, 35)

    // 白色肚皮
    g.fillStyle(0xffffff)
    g.fillEllipse(0, -8, 25, 20)

    // 头
    g.fillStyle(0xff8c00)
    g.fillCircle(0, -42, 22)

    // 耳朵
    g.fillStyle(0xff8c00)
    g.fillTriangle(-18, -58, -8, -42, -22, -42)
    g.fillTriangle(18, -58, 8, -42, 22, -42)
    // 耳朵内部
    g.fillStyle(0xffb366)
    g.fillTriangle(-16, -54, -10, -44, -19, -44)
    g.fillTriangle(16, -54, 10, -44, 19, -44)

    // 眼睛 - 大大的可爱眼睛
    g.fillStyle(0x000000)
    g.fillCircle(-8, -45, 6)
    g.fillCircle(8, -45, 6)
    // 眼睛高光
    g.fillStyle(0xffffff)
    g.fillCircle(-6, -47, 2)
    g.fillCircle(10, -47, 2)

    // 鼻子
    g.fillStyle(0x333333)
    g.fillCircle(0, -38, 3)

    // 嘴巴
    g.fillStyle(0xff6b6b)
    g.fillEllipse(0, -34, 4, 2)

    // 尾巴 - 蓬松的大尾巴
    g.fillStyle(0xff8c00)
    g.fillEllipse(22, -5, 20, 28)
    // 尾巴尖白色
    g.fillStyle(0xffffff)
    g.fillEllipse(28, 8, 10, 12)

    // 小爪子
    g.fillStyle(0xff8c00)
    g.fillEllipse(-12, 8, 10, 8)
    g.fillEllipse(12, 8, 10, 8)

    this.pet.add(g)

    // 宠物名字
    const name = this.add.text(0, -72, '小狐', {
      fontSize: '11px',
      color: '#ffcc00',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5)
    this.pet.add(name)

    this.pet.setDepth(9999)
  }

  setPlayerPosition(isoX: number, isoY: number) {
    this.playerIsoX = isoX
    this.playerIsoY = isoY
    this.targetIsoX = isoX
    this.targetIsoY = isoY
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2
    this.player.setPosition(pos.x, groundY)

    // 宠物也跟随传送
    this.petIsoX = isoX - 1
    this.petIsoY = isoY + 1
    const petPos = isoToScreen(this.petIsoX, this.petIsoY, this.offsetX, this.offsetY)
    const petGroundY = petPos.y + TILE_HEIGHT / 2
    this.pet?.setPosition(petPos.x, petGroundY)
  }

  update() {
    if (this.isTransitioning) return

    const dx = this.targetIsoX - this.playerIsoX
    const dy = this.targetIsoY - this.playerIsoY
    const dist = Math.sqrt(dx * dx + dy * dy)

    if (dist > 0.1) {
      const speed = 0.2
      this.playerIsoX += (dx / dist) * speed
      this.playerIsoY += (dy / dist) * speed
      const pos = isoToScreen(this.playerIsoX, this.playerIsoY, this.offsetX, this.offsetY)
      const groundY = pos.y + TILE_HEIGHT / 2
      this.player.setPosition(pos.x, groundY)
      this.player.setDepth(pos.y + 100)
    }

    // 宠物跟随玩家（保持一定距离）
    const petTargetX = this.playerIsoX - 1
    const petTargetY = this.playerIsoY + 1
    const petDx = petTargetX - this.petIsoX
    const petDy = petTargetY - this.petIsoY
    const petDist = Math.sqrt(petDx * petDx + petDy * petDy)

    if (petDist > 0.1) {
      const petSpeed = 0.18  // 稍慢于玩家
      this.petIsoX += (petDx / petDist) * petSpeed
      this.petIsoY += (petDy / petDist) * petSpeed
      const petPos = isoToScreen(this.petIsoX, this.petIsoY, this.offsetX, this.offsetY)
      const petGroundY = petPos.y + TILE_HEIGHT / 2
      this.pet.setPosition(petPos.x, petGroundY)
      this.pet.setDepth(petPos.y + 99)
    }

    // NPC 对话改为点击触发，不再自动触发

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
