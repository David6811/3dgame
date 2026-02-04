import Phaser from 'phaser'
import {
  TILE_WIDTH,
  TILE_HEIGHT,
  isoToScreen,
  screenToIso,
  drawIsoTile,
} from '../utils/isometric'

export class DragonLandScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private pet!: Phaser.GameObjects.Container
  private monsters: Phaser.GameObjects.Container[] = []
  private exitGate!: Phaser.GameObjects.Container
  private dragonCave!: Phaser.GameObjects.Container
  private playerIsoX = 30
  private playerIsoY = 5
  private targetIsoX = 30
  private targetIsoY = 5
  private petIsoX = 29
  private petIsoY = 6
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

    this.add.text(width / 2, 20, '龙域秘境', {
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

    const text = this.add.text(0, -80, '<- 野外', {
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
    const warning = this.add.text(0, -170, '远古巨龙巢穴', {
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

    // 宠物跟随玩家
    const petTargetX = this.playerIsoX - 1
    const petTargetY = this.playerIsoY + 1
    const petDx = petTargetX - this.petIsoX
    const petDy = petTargetY - this.petIsoY
    const petDist = Math.sqrt(petDx * petDx + petDy * petDy)

    if (petDist > 0.1) {
      const petSpeed = 0.14
      this.petIsoX += (petDx / petDist) * petSpeed
      this.petIsoY += (petDy / petDist) * petSpeed
      const petPos = isoToScreen(this.petIsoX, this.petIsoY, this.offsetX, this.offsetY)
      this.pet.setPosition(petPos.x, petPos.y)
      this.pet.setDepth(petPos.y + 99)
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
