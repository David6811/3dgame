import Phaser from 'phaser'
import { TILE_WIDTH, TILE_HEIGHT, isoToScreen, screenToIso, drawIsoTile } from '../utils/isometric'

export class WildernessScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private pet!: Phaser.GameObjects.Container
  private monsters: Phaser.GameObjects.Container[] = []
  private cityEntrance!: Phaser.GameObjects.Container
  private dragonGate!: Phaser.GameObjects.Container
  private playerIsoX = 15
  private playerIsoY = 2
  private targetIsoX = 15
  private targetIsoY = 2
  private petIsoX = 14
  private petIsoY = 3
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
    this.createPet()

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
    this.pet = this.add.container(pos.x, pos.y)

    const shadow = this.add.ellipse(0, 5, 35, 18, 0x000000, 0.3)
    this.pet.add(shadow)

    const g = this.add.graphics()

    // 小狐狸宠物
    g.fillStyle(0xff8c00)
    g.fillEllipse(0, -15, 40, 35)
    g.fillStyle(0xffffff)
    g.fillEllipse(0, -8, 25, 20)
    g.fillStyle(0xff8c00)
    g.fillCircle(0, -42, 22)
    g.fillStyle(0xff8c00)
    g.fillTriangle(-18, -58, -8, -42, -22, -42)
    g.fillTriangle(18, -58, 8, -42, 22, -42)
    g.fillStyle(0xffb366)
    g.fillTriangle(-16, -54, -10, -44, -19, -44)
    g.fillTriangle(16, -54, 10, -44, 19, -44)
    g.fillStyle(0x000000)
    g.fillCircle(-8, -45, 6)
    g.fillCircle(8, -45, 6)
    g.fillStyle(0xffffff)
    g.fillCircle(-6, -47, 2)
    g.fillCircle(10, -47, 2)
    g.fillStyle(0x333333)
    g.fillCircle(0, -38, 3)
    g.fillStyle(0xff6b6b)
    g.fillEllipse(0, -34, 4, 2)
    g.fillStyle(0xff8c00)
    g.fillEllipse(22, -5, 20, 28)
    g.fillStyle(0xffffff)
    g.fillEllipse(28, 8, 10, 12)
    g.fillStyle(0xff8c00)
    g.fillEllipse(-12, 8, 10, 8)
    g.fillEllipse(12, 8, 10, 8)

    this.pet.add(g)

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
    this.player.setPosition(pos.x, pos.y)

    // 宠物跟随
    this.petIsoX = isoX - 1
    this.petIsoY = isoY + 1
    const petPos = isoToScreen(this.petIsoX, this.petIsoY, this.offsetX, this.offsetY)
    this.pet?.setPosition(petPos.x, petPos.y)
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

    // 宠物跟随玩家
    const petTargetX = this.playerIsoX - 1
    const petTargetY = this.playerIsoY + 1
    const petDx = petTargetX - this.petIsoX
    const petDy = petTargetY - this.petIsoY
    const petDist = Math.sqrt(petDx * petDx + petDy * petDy)

    if (petDist > 0.1) {
      const petSpeed = 0.09
      this.petIsoX += (petDx / petDist) * petSpeed
      this.petIsoY += (petDy / petDist) * petSpeed
      const petPos = isoToScreen(this.petIsoX, this.petIsoY, this.offsetX, this.offsetY)
      this.pet.setPosition(petPos.x, petPos.y)
      this.pet.setDepth(petPos.y + 99)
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
