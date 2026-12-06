import { CONFIG } from './config.js'

export class FallingBonus {
    constructor(x, y, typeConfig) {
        this.x = x
        this.y = y
        this.type = typeConfig
        this.width = typeConfig.width
        this.height = typeConfig.width * CONFIG.bonusDefaultAspect
        this.vy =
            CONFIG.bonusMinSpeedY +
            Math.random() * (CONFIG.bonusMaxSpeedY - CONFIG.bonusMinSpeedY)
        this.angle = (Math.random() - 0.5) * 0.4
        this.vAngle = (Math.random() - 0.5) * 0.05
        this.aspectSynced = false
    }

    syncSizeWithSprite(sprite) {
        if (sprite && !this.aspectSynced && sprite.naturalWidth > 0) {
            const ratio = sprite.naturalHeight / sprite.naturalWidth
            this.width = this.type.width
            this.height = this.type.width * ratio
            this.aspectSynced = true
        }
    }

    update() {
        this.y += this.vy
        this.angle += this.vAngle
    }

    isClicked(clickX, clickY) {
        const dx = clickX - this.x
        const dy = clickY - this.y

        const cos = Math.cos(-this.angle)
        const sin = Math.sin(-this.angle)
        const localX = dx * cos - dy * sin
        const localY = dx * sin + dy * cos

        const halfW = this.width / 2 + CONFIG.bonusHitboxPadding
        const halfH = this.height / 2 + CONFIG.bonusHitboxPadding

        return Math.abs(localX) <= halfW && Math.abs(localY) <= halfH
    }

    draw(ctx, sprite) {
        this.syncSizeWithSprite(sprite)

        ctx.save()
        ctx.translate(this.x, this.y)
        ctx.rotate(this.angle)

        const halfW = this.width / 2
        const halfH = this.height / 2

        if (sprite) {
            ctx.drawImage(sprite, -halfW, -halfH, this.width, this.height)
        } else {
            ctx.fillStyle = this.type.color
            ctx.beginPath()
            ctx.roundRect(-halfW, -halfH, this.width, this.height, 10)
            ctx.fill()

            ctx.lineWidth = 3
            ctx.strokeStyle = '#ffffff'
            ctx.stroke()

            ctx.fillStyle = '#ffffff'
            ctx.font = '12px "Press Start 2P", monospace'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText(this.type.label, 0, 1)
        }

        ctx.restore()
    }
}
