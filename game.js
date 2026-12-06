import { CONFIG, ASSETS, BONUS_TYPES } from './config.js'
import { Nyamuras } from './nyamuras.js'
import { FallingBonus } from './bonus.js'

class AssetManager {
    constructor(assetPaths) {
        this.images = {}
        this.loadAll(assetPaths)
    }

    loadAll(paths) {
        for (const [key, src] of Object.entries(paths)) {
            if (!src) continue
            const img = new Image()
            img.src = src
            img.onload = () => {
                this.images[key] = img
            }
        }
    }

    get(key) {
        return this.images[key] || null
    }
}

export class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas')
        this.ctx = this.canvas.getContext('2d')
        this.assets = new AssetManager(ASSETS)

        this.ui = {
            hud: document.getElementById('hud'),
            startMenu: document.getElementById('start-menu'),
            gameOverMenu: document.getElementById('game-over-menu'),
            currentScore: document.getElementById('current-score'),
            bestScore: document.getElementById('best-score'),
            menuBestScore: document.getElementById('menu-best-score'),
            finalScore: document.getElementById('final-score'),
            gameOverBestScore: document.getElementById('gameover-best-score'),
            startBtn: document.getElementById('start-btn'),
            restartBtn: document.getElementById('restart-btn'),
        }

        this.state = 'MENU'
        this.score = 0
        this.bestScore = Number(localStorage.getItem(CONFIG.storageKey)) || 0
        this.particles = []
        this.floatingTexts = []
        this.bonuses = []
        this.lastBonusSpawn = 0

        this.resize()
        this.nyamuras = new Nyamuras(
            this.width / 2,
            this.height * 0.4,
            CONFIG.nyamurasWidth,
            CONFIG.nyamurasWidth * CONFIG.defaultAspect
        )

        this.bindEvents()
        this.updateScoreUI()
        requestAnimationFrame((t) => this.loop(t))
    }

    resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect()
        this.width = this.canvas.width = rect.width
        this.height = this.canvas.height = rect.height
    }

    bindEvents() {
        window.addEventListener('resize', () => this.resize())

        this.ui.startBtn.addEventListener('click', () => this.startGame())
        this.ui.restartBtn.addEventListener('click', () => this.startGame())

        const handleInput = (e) => {
            if (this.state !== 'PLAYING') return
            e.preventDefault()

            const rect = this.canvas.getBoundingClientRect()
            const clientX = e.touches ? e.touches[0].clientX : e.clientX
            const clientY = e.touches ? e.touches[0].clientY : e.clientY

            const x = clientX - rect.left
            const y = clientY - rect.top

            for (let i = this.bonuses.length - 1; i >= 0; i--) {
                const bonus = this.bonuses[i]
                if (bonus.isClicked(x, y)) {
                    this.collectBonus(bonus, i)
                    return
                }
            }

            if (this.nyamuras.isClicked(x, y)) {
                this.nyamuras.kick(x, y)
                this.addScore(1)
            }
        }

        this.canvas.addEventListener('mousedown', handleInput)
        this.canvas.addEventListener('touchstart', handleInput, {
            passive: false,
        })
    }

    startGame() {
        this.score = 0
        this.state = 'PLAYING'
        this.particles = []
        this.floatingTexts = []
        this.bonuses = []
        this.lastBonusSpawn = performance.now()

        this.nyamuras.reset(this.width / 2, this.height * 0.45)
        this.nyamuras.vy = CONFIG.kickVelocityY * 0.85

        this.updateScoreUI()
        this.ui.startMenu.classList.add('hidden')
        this.ui.gameOverMenu.classList.add('hidden')
        this.ui.hud.classList.remove('hidden')
    }

    gameOver() {
        this.state = 'GAMEOVER'
        this.ui.hud.classList.add('hidden')
        this.ui.gameOverMenu.classList.remove('hidden')
        this.ui.finalScore.textContent = this.score
        this.ui.gameOverBestScore.textContent = this.bestScore
    }

    addScore(points = 1) {
        this.score += points
        if (this.score > this.bestScore) {
            this.bestScore = this.score
            localStorage.setItem(CONFIG.storageKey, this.bestScore)
        }
        this.updateScoreUI()
    }

    updateScoreUI() {
        this.ui.currentScore.textContent = this.score
        this.ui.bestScore.textContent = this.bestScore
        this.ui.menuBestScore.textContent = this.bestScore
    }

    pickRandomBonusType() {
        const totalWeight = BONUS_TYPES.reduce((sum, t) => sum + t.weight, 0)
        let rnd = Math.random() * totalWeight
        for (const type of BONUS_TYPES) {
            if (rnd < type.weight) return type
            rnd -= type.weight
        }
        return BONUS_TYPES[0]
    }

    spawnBonus() {
        const type = this.pickRandomBonusType()
        const margin = type.width
        const x = margin + Math.random() * Math.max(10, this.width - margin * 2)
        const y = -type.width
        this.bonuses.push(new FallingBonus(x, y, type))
    }

    collectBonus(bonus, index) {
        this.addScore(bonus.type.points)
        this.spawnFloatingText(
            bonus.x,
            bonus.y,
            `+${bonus.type.points}`,
            bonus.type.color
        )
        this.bonuses.splice(index, 1)
    }

    spawnFloatingText(x, y, text, color = '#ffbe0b') {
        this.floatingTexts.push({
            x,
            y,
            text,
            color,
            vy: -1.8,
            alpha: 1,
        })
    }

    spawnHitParticles(x, y, color = '#ffffff') {
        for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2
            const speed = 2 + Math.random() * 3.5
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                alpha: 1,
                color,
                radius: 3 + Math.random() * 3,
            })
        }
    }

    update(timestamp) {
        if (this.state === 'PLAYING') {
            this.nyamuras.update(this.width)

            if (this.nyamuras.y - this.nyamuras.height / 2 > this.height) {
                this.gameOver()
                return
            }

            if (timestamp - this.lastBonusSpawn >= CONFIG.bonusSpawnInterval) {
                this.spawnBonus()
                this.lastBonusSpawn = timestamp
            }

            for (let i = this.bonuses.length - 1; i >= 0; i--) {
                const bonus = this.bonuses[i]
                bonus.update()

                if (bonus.y - bonus.height / 2 > this.height) {
                    this.bonuses.splice(i, 1)
                }
            }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i]
            p.x += p.vx
            p.y += p.vy
            p.alpha -= 0.04
            if (p.alpha <= 0) {
                this.particles.splice(i, 1)
            }
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i]
            ft.y += ft.vy
            ft.alpha -= 0.025
            if (ft.alpha <= 0) {
                this.floatingTexts.splice(i, 1)
            }
        }
    }

    draw() {
        const bgSprite = this.assets.get('background')
        if (bgSprite) {
            this.ctx.drawImage(bgSprite, 0, 0, this.width, this.height)
        } else {
            this.ctx.fillStyle = '#262b36'
            this.ctx.fillRect(0, 0, this.width, this.height)

            this.ctx.fillStyle = 'rgba(255, 89, 94, 0.25)'
            this.ctx.fillRect(0, this.height - 6, this.width, 6)
        }

        for (const bonus of this.bonuses) {
            bonus.draw(this.ctx, this.assets.get(bonus.type.assetKey))
        }

        for (const p of this.particles) {
            this.ctx.save()
            this.ctx.globalAlpha = p.alpha
            this.ctx.fillStyle = p.color
            this.ctx.beginPath()
            this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
            this.ctx.fill()
            this.ctx.restore()
        }

        if (this.state === 'PLAYING' || this.state === 'MENU') {
            this.nyamuras.draw(this.ctx, this.assets.get('nyamuras'))
        }

        for (const ft of this.floatingTexts) {
            this.ctx.save()
            this.ctx.globalAlpha = ft.alpha
            this.ctx.fillStyle = ft.color
            this.ctx.font = '16px "Press Start 2P", monospace'
            this.ctx.textAlign = 'center'
            this.ctx.strokeStyle = '#1a1d24'
            this.ctx.lineWidth = 4
            this.ctx.strokeText(ft.text, ft.x, ft.y)
            this.ctx.fillText(ft.text, ft.x, ft.y)
            this.ctx.restore()
        }
    }

    loop(timestamp) {
        this.update(timestamp)
        this.draw()
        requestAnimationFrame((t) => this.loop(t))
    }
}
