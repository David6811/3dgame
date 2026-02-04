import Phaser from 'phaser'
import { isoToScreen, TILE_HEIGHT } from '../utils/isometric'
import type { BattlePhase } from '../types'

export class BattleScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container
  private pet!: Phaser.GameObjects.Container
  private enemies: Phaser.GameObjects.Container[] = []
  private enemyType: string = 'slime'

  public onVictory?: () => void
  public onDefeat?: () => void
  public onHealthChange?: (playerHp: number, enemyHp: number) => void
  public onPhaseChange?: (phase: BattlePhase) => void
  public onAttackComplete?: () => void

  private playerHp = 100
  private enemyHps: number[] = []
  private maxEnemyHp = 60

  private offsetX = 0
  private offsetY = 0

  constructor() {
    super({ key: 'BattleScene' })
  }

  preload() {
    this.load.image('battle_stone', '/assets/tiles/extracted/stone_2.png')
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
      this.maxEnemyHp = 300
    } else {
      this.maxEnemyHp = 100
    }
    // 3个怪物的HP
    this.enemyHps = [this.maxEnemyHp, this.maxEnemyHp, this.maxEnemyHp]
    this.playerHp = 100
    this.enemies = []
  }

  create() {
    const { width, height } = this.scale

    this.offsetX = width / 2
    this.offsetY = height / 2 - 50

    // 天空/远景背景
    const bg = this.add.graphics()
    bg.fillGradientStyle(0x87ceeb, 0x87ceeb, 0xc9a66b, 0xc9a66b, 1)
    bg.fillRect(0, 0, width, height)

    this.createBattleGround()
    this.createBattlePlayer()
    this.createBattlePet()
    this.createBattleEnemies()
    this.playEntranceAnimation()
  }

  createBattleGround() {
    const { width, height } = this.scale

    // 先用纯色填充整个背景，防止看到空白
    const groundBg = this.add.graphics()
    groundBg.fillStyle(0x8b7355)  // 石头地面颜色
    groundBg.fillRect(-width, -height, width * 3, height * 3)
    groundBg.setDepth(-1)

    // 大地图铺砖
    const gridSize = 35
    const startOffset = -15

    for (let y = startOffset; y < gridSize; y++) {
      for (let x = startOffset; x < gridSize; x++) {
        const pos = isoToScreen(x, y, this.offsetX, this.offsetY)
        const tile = this.add.image(pos.x, pos.y, 'battle_stone')
        tile.setDepth(0)
      }
    }
  }

  createBattlePlayer() {
    // 玩家在右下方
    const playerIsoX = 8
    const playerIsoY = 0
    const pos = isoToScreen(playerIsoX, playerIsoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2

    this.player = this.add.container(pos.x, groundY)
    const shadow = this.add.ellipse(0, 5, 50, 25, 0x000000, 0.4)
    this.player.add(shadow)

    const g = this.add.graphics()
    // 身体 - 粉色连衣裙 (面向左前方的敌人)
    g.fillStyle(0xff69b4)  // 粉色裙子
    g.fillRoundedRect(-20, -65, 40, 70, 12)
    // 裙摆
    g.fillStyle(0xff85c1)
    g.fillTriangle(-25, -5, 25, -5, 0, 15)
    // 腰带
    g.fillStyle(0xffffff)
    g.fillRect(-22, -30, 44, 6)
    // 头
    g.fillStyle(0xffdbac)
    g.fillCircle(0, -85, 24)
    // 长发 - 棕色双马尾
    g.fillStyle(0x8b4513)
    g.fillCircle(0, -95, 20)  // 头顶
    // 左边马尾
    g.fillEllipse(-28, -70, 12, 35)
    g.fillEllipse(-30, -45, 10, 25)
    // 右边马尾
    g.fillEllipse(28, -70, 12, 35)
    g.fillEllipse(30, -45, 10, 25)
    // 刘海
    g.fillStyle(0x8b4513)
    g.fillRect(-18, -108, 36, 12)
    // 蝴蝶结发饰
    g.fillStyle(0xff1493)
    g.fillTriangle(-8, -115, 0, -108, -16, -108)
    g.fillTriangle(8, -115, 0, -108, 16, -108)
    g.fillCircle(0, -110, 4)
    // 眼睛 - 大而可爱
    g.fillStyle(0x000000)
    g.fillCircle(-8, -88, 5)
    g.fillCircle(8, -88, 5)
    // 眼睛高光
    g.fillStyle(0xffffff)
    g.fillCircle(-6, -90, 2)
    g.fillCircle(10, -90, 2)
    // 腮红
    g.fillStyle(0xffb6c1, 0.5)
    g.fillCircle(-15, -82, 5)
    g.fillCircle(15, -82, 5)
    // 嘴 - 微笑
    g.fillStyle(0xff6b6b)
    g.fillEllipse(0, -76, 6, 3)
    // 魔法杖 (左手持杖面向敌人)
    g.fillStyle(0x9932cc)  // 紫色杖身
    g.fillRect(-32, -75, 6, 65)
    // 杖顶星星装饰
    g.fillStyle(0xffd700)
    g.fillCircle(-29, -82, 8)
    g.fillStyle(0xffff00)
    g.fillCircle(-29, -82, 5)

    this.player.add(g)
    const name = this.add.text(0, -135, 'Livia', {
      fontSize: '14px',
      color: '#00ffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5)
    this.player.add(name)
    this.player.setDepth(pos.y + 100)
    this.player.setAlpha(0).setScale(0.5)
  }

  createBattlePet() {
    // 宠物在玩家前面（左上方）
    const petIsoX = 4
    const petIsoY = -1
    const pos = isoToScreen(petIsoX, petIsoY, this.offsetX, this.offsetY)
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

    this.pet.setDepth(pos.y + 100)
    this.pet.setAlpha(0).setScale(0.5)
  }

  createBattleEnemies() {
    // 3个怪物的位置 - 斜线排列（参考大话西游2：左上到右下）
    const positions = [
      { isoX: -6, isoY: -3 },   // 左上 (怪物1)
      { isoX: -4, isoY: 1 },    // 中间 (怪物2)
      { isoX: -2, isoY: 5 },    // 右下 (怪物3)
    ]

    positions.forEach((p, index) => {
      const enemy = this.createSingleEnemy(p.isoX, p.isoY, index)
      this.enemies.push(enemy)
    })
  }

  createSingleEnemy(isoX: number, isoY: number, index: number) {
    const isDragon = this.enemyType === 'dragon'
    const pos = isoToScreen(isoX, isoY, this.offsetX, this.offsetY)
    const groundY = pos.y + TILE_HEIGHT / 2 - (isDragon ? 30 : 0)

    const enemy = this.add.container(pos.x, groundY)
    const shadowSize = isDragon ? 120 : 60
    const shadow = this.add.ellipse(0, isDragon ? 50 : 8, shadowSize, shadowSize / 2, 0x000000, 0.4)
    enemy.add(shadow)
    const g = this.add.graphics()

    if (this.enemyType === 'slime') {
      // 史莱姆 - 放大
      g.fillStyle(0x44cc44)
      g.fillEllipse(0, -10, 60, 55)
      g.fillStyle(0x66ee66)
      g.fillEllipse(-8, -25, 38, 28)
      g.fillStyle(0x000000)
      g.fillCircle(-14, -18, 7)
      g.fillCircle(14, -18, 7)
      g.fillStyle(0xffffff)
      g.fillCircle(-12, -20, 3)
      g.fillCircle(16, -20, 3)
    } else if (this.enemyType === 'goblin') {
      // 山贼 - 放大
      g.fillStyle(0x8b6914)
      g.fillEllipse(0, -15, 55, 70)
      g.fillStyle(0xa0522d)
      g.fillEllipse(0, 0, 35, 48)
      g.fillStyle(0xff4500)
      g.fillCircle(-16, -35, 10)
      g.fillCircle(16, -35, 10)
      g.fillStyle(0x000000)
      g.fillCircle(-16, -35, 5)
      g.fillCircle(16, -35, 5)
      g.fillStyle(0x8b6914)
      g.fillTriangle(-32, -45, -42, -20, -24, -25)
      g.fillTriangle(32, -45, 42, -20, 24, -25)
    } else if (this.enemyType === 'fire_spirit') {
      // 火焰精灵 - 放大
      g.fillStyle(0xff6600)
      g.fillEllipse(0, -5, 65, 72)
      g.fillStyle(0xffaa00)
      g.fillEllipse(0, -18, 48, 55)
      g.fillStyle(0xffdd00)
      g.fillEllipse(0, -28, 28, 35)
      g.fillStyle(0x000000)
      g.fillCircle(-14, -18, 7)
      g.fillCircle(14, -18, 7)
    } else if (this.enemyType === 'lava_giant') {
      // 熔岩巨人 - 放大
      g.fillStyle(0x4a4a4a)
      g.fillEllipse(0, -25, 80, 100)
      g.fillStyle(0x3a3a3a)
      g.fillEllipse(0, 0, 65, 75)
      g.lineStyle(5, 0xff4400)
      g.beginPath()
      g.moveTo(-25, -40)
      g.lineTo(-12, 15)
      g.lineTo(18, -25)
      g.lineTo(25, 18)
      g.strokePath()
      g.fillStyle(0xff6600)
      g.fillCircle(-20, -40, 12)
      g.fillCircle(20, -40, 12)
    } else if (this.enemyType === 'dragon_guard') {
      // 龙穴守卫 - 放大
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -30, 72, 92)
      g.fillStyle(0x660000)
      g.fillEllipse(0, 0, 55, 68)
      g.fillStyle(0x2a2a2a)
      g.fillTriangle(-32, -80, -26, -55, -40, -55)
      g.fillTriangle(32, -80, 26, -55, 40, -55)
      g.fillStyle(0xffff00)
      g.fillCircle(-16, -50, 10)
      g.fillCircle(16, -50, 10)
      g.fillStyle(0x000000)
      g.fillCircle(-16, -50, 5)
      g.fillCircle(16, -50, 5)
    } else if (this.enemyType === 'dragon') {
      // 远古巨龙 - 保持大尺寸
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -35, 150, 170)
      g.fillStyle(0xaa2222)
      g.fillEllipse(0, 5, 105, 115)
      // 翅膀
      g.fillStyle(0x660000)
      g.fillTriangle(-75, -55, -170, -115, -58, 35)
      g.fillTriangle(75, -55, 170, -115, 58, 35)
      // 头
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -105, 75, 58)
      // 角
      g.fillStyle(0x2a2a2a)
      g.fillTriangle(-35, -150, -28, -115, -42, -115)
      g.fillTriangle(35, -150, 28, -115, 42, -115)
      // 眼睛
      g.fillStyle(0xffff00)
      g.fillCircle(-24, -110, 14)
      g.fillCircle(24, -110, 14)
      g.fillStyle(0xff0000)
      g.fillCircle(-24, -110, 7)
      g.fillCircle(24, -110, 7)
      // 嘴
      g.fillStyle(0x330000)
      g.fillEllipse(0, -82, 48, 24)
      // 牙齿
      g.fillStyle(0xffffff)
      g.fillTriangle(-18, -88, -12, -72, -6, -88)
      g.fillTriangle(6, -88, 12, -72, 18, -88)
      // 火焰鼻息
      g.fillStyle(0xff6600)
      g.fillEllipse(0, -62, 30, 15)
    } else {
      // 魔王 - 放大
      g.fillStyle(0x8b0000)
      g.fillEllipse(0, -20, 75, 88)
      g.fillStyle(0xcd5c5c)
      g.fillEllipse(0, 5, 50, 60)
      // 角
      g.fillStyle(0x2f4f4f)
      g.fillTriangle(-36, -78, -45, -38, -26, -45)
      g.fillTriangle(36, -78, 45, -38, 26, -45)
      // 眼睛
      g.fillStyle(0xffff00)
      g.fillCircle(-20, -42, 13)
      g.fillCircle(20, -42, 13)
      g.fillStyle(0x000000)
      g.fillCircle(-20, -42, 6)
      g.fillCircle(20, -42, 6)
      // 嘴
      g.fillStyle(0x000000)
      g.fillEllipse(0, -8, 32, 16)
      g.fillStyle(0xffffff)
      g.fillTriangle(-14, -14, 0, 6, 14, -14)
    }

    enemy.add(g)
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
    const name = this.add.text(0, isDragon ? -160 : -95, `${enemyName}${index + 1}`, {
      fontSize: isDragon ? '18px' : '12px',
      color: isDragon ? '#ff0000' : (this.enemyType === 'demon' ? '#ff6666' : '#ff4444'),
      stroke: '#000000',
      strokeThickness: isDragon ? 4 : 3,
    }).setOrigin(0.5)
    enemy.add(name)
    enemy.setDepth(pos.y + 100)
    enemy.setAlpha(0).setScale(0.5)
    enemy.setData('index', index)
    return enemy
  }

  playEntranceAnimation() {
    // 玩家出场
    this.tweens.add({
      targets: this.player,
      alpha: 1,
      scale: 1,
      duration: 500,
      ease: 'Back.easeOut',
    })

    // 宠物出场（稍微延迟，跳跃进场）
    this.tweens.add({
      targets: this.pet,
      alpha: 1,
      scale: 1,
      duration: 400,
      delay: 200,
      ease: 'Back.easeOut',
      onComplete: () => {
        // 宠物持续小跳动画
        this.tweens.add({
          targets: this.pet,
          y: this.pet.y - 8,
          duration: 600,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      }
    })

    // 所有敌人依次出场
    this.enemies.forEach((enemy, i) => {
      this.tweens.add({
        targets: enemy,
        alpha: 1,
        scale: 1,
        duration: 500,
        delay: 300 + i * 150,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (i === this.enemies.length - 1) {
            // 最后一个敌人出场后，所有敌人跳跃
            this.enemies.forEach(e => {
              this.tweens.add({
                targets: e,
                y: e.y - 20,
                duration: 200,
                yoyo: true,
                repeat: 1,
              })
            })
            this.time.delayedCall(500, () => {
              this.onPhaseChange?.('question')
              this.onHealthChange?.(this.playerHp, this.getTotalEnemyHp())
            })
          }
        }
      })
    })
    this.cameras.main.shake(300, 0.01)
  }

  getTotalEnemyHp(): number {
    return this.enemyHps.reduce((sum, hp) => sum + hp, 0)
  }

  getMaxTotalEnemyHp(): number {
    return this.maxEnemyHp * 3
  }

  playerAttack(damage: number) {
    // 找到第一个还活着的敌人
    const aliveIndex = this.enemyHps.findIndex(hp => hp > 0)
    if (aliveIndex === -1 || !this.player || this.enemies.length === 0) return

    const targetEnemy = this.enemies[aliveIndex]
    if (!targetEnemy) return

    const originalX = this.player.x
    const originalY = this.player.y
    const petOriginalX = this.pet.x
    const petOriginalY = this.pet.y

    // 玩家冲向敌人
    this.tweens.add({
      targets: this.player,
      x: targetEnemy.x + 60,
      y: targetEnemy.y,
      duration: 200,
      ease: 'Power2',
      onComplete: () => {
        this.enemyHps[aliveIndex] = Math.max(0, this.enemyHps[aliveIndex] - damage)
        this.onHealthChange?.(this.playerHp, this.getTotalEnemyHp())

        this.tweens.add({
          targets: targetEnemy,
          x: targetEnemy.x - 20,
          alpha: 0.5,
          duration: 100,
          yoyo: true,
        })
        this.showDamage(targetEnemy.x, targetEnemy.y - 100, damage)
        this.createSlash(targetEnemy.x, targetEnemy.y - 40)
        this.cameras.main.shake(100, 0.01)

        // 如果这个敌人死了，播放死亡动画
        if (this.enemyHps[aliveIndex] <= 0) {
          this.tweens.add({
            targets: targetEnemy,
            alpha: 0,
            scale: 0,
            rotation: Math.PI,
            duration: 400,
          })
        }

        // 玩家返回
        this.tweens.add({
          targets: this.player,
          x: originalX,
          y: originalY,
          duration: 300,
          delay: 200,
          onComplete: () => {
            this.onAttackComplete?.()
          }
        })

        // 宠物返回
        this.tweens.add({
          targets: this.pet,
          x: petOriginalX,
          y: petOriginalY,
          duration: 300,
          delay: 200,
        })
      }
    })

    // 宠物跟随玩家（稍微落后一点）
    this.tweens.add({
      targets: this.pet,
      x: targetEnemy.x + 90,
      y: targetEnemy.y + 20,
      duration: 250,
      ease: 'Power2',
    })
  }

  enemyAttack(damage: number) {
    // 随机选一个活着的敌人攻击
    const aliveIndices = this.enemyHps.map((hp, i) => hp > 0 ? i : -1).filter(i => i >= 0)
    if (aliveIndices.length === 0) return

    const attackerIndex = aliveIndices[Math.floor(Math.random() * aliveIndices.length)]
    const attacker = this.enemies[attackerIndex]
    if (!attacker) return

    const originalX = attacker.x
    const originalY = attacker.y

    this.tweens.add({
      targets: attacker,
      x: this.player.x - 60,
      y: this.player.y,
      duration: 250,
      ease: 'Power2',
      onComplete: () => {
        this.playerHp = Math.max(0, this.playerHp - damage)
        this.onHealthChange?.(this.playerHp, this.getTotalEnemyHp())
        this.tweens.add({
          targets: this.player,
          x: this.player.x + 20,
          alpha: 0.5,
          duration: 100,
          yoyo: true,
        })
        this.showDamage(this.player.x, this.player.y - 120, damage)
        this.cameras.main.shake(150, 0.015)
        this.tweens.add({
          targets: attacker,
          x: originalX,
          y: originalY,
          duration: 350,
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
    // 所有敌人掉金币
    this.enemies.forEach(enemy => {
      for (let i = 0; i < 5; i++) {
        this.time.delayedCall(i * 60, () => {
          const coin = this.add.circle(
            enemy.x + Phaser.Math.Between(-25, 25),
            enemy.y,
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
        targets: enemy,
        alpha: 0,
        scale: 0,
        rotation: Math.PI,
        duration: 600,
      })
    })
    this.time.delayedCall(600, () => this.onVictory?.())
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
    this.enemyHps = [this.maxEnemyHp, this.maxEnemyHp, this.maxEnemyHp]
    this.enemies = []
  }

  getMaxEnemyHp() { return this.maxEnemyHp * 3 }
  getEnemyHp() { return this.getTotalEnemyHp() }
  getPlayerHp() { return this.playerHp }
}
