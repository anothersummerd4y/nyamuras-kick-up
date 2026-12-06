import { CONFIG } from './config.js'

export class Nyamuras {
    constructor(x, y, width, height) {
        this.x = x
        this.y = y
        this.width = width
        this.height = height
        this.vx = 0
        this.vy = 0
        this.angle = 0
        this.vAngle = 0
        this.aspectSynced = false
    }

    reset(x, y) {
        this.x = x
        this.y = y
        this.vx = 0
        this.vy = 0
        this.angle = 0
        this.vAngle = 0
    }

    syncSizeWithSprite(sprite) {
        if (sprite && !this.aspectSynced && sprite.naturalWidth > 0) {
            const ratio = sprite.naturalHeight / sprite.naturalWidth
            this.width = CONFIG.nyamurasWidth
            this.height = CONFIG.nyamurasWidth * ratio
            this.aspectSynced = true
        }
    }

    update(canvasWidth) {
        this.vy += CONFIG.gravity
        this.vx *= CONFIG.airFriction
        this.vAngle *= CONFIG.airFriction

        this.x += this.vx
        this.y += this.vy
        this.angle += this.vAngle

        const halfW = this.width / 2

        if (this.x - halfW < 0) {
            this.x = halfW
            this.vx = -this.vx * CONFIG.wallBounce
            this.vAngle = this.vx * 0.03
        } else if (this.x + halfW > canvasWidth) {
            this.x = canvasWidth - halfW
            this.vx = -this.vx * CONFIG.wallBounce
            this.vAngle = this.vx * 0.03
        }
    }

    kick(clickX, clickY) {
        const halfHitW = this.width / 2 + CONFIG.hitboxPadding
        const offsetX = (this.x - clickX) / halfHitW

        this.vy = CONFIG.kickVelocityY
        this.vx = offsetX * CONFIG.kickSpreadX
        this.vAngle = offsetX * 0.15
    }

    isClicked(clickX, clickY) {
        const dx = clickX - this.x
        const dy = clickY - this.y

        const cos = Math.cos(-this.angle)
        const sin = Math.sin(-this.angle)
        const localX = dx * cos - dy * sin
        const localY = dx * sin + dy * cos

        const halfW = this.width / 2 + CONFIG.hitboxPadding
        const halfH = this.height / 2 + CONFIG.hitboxPadding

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
            ctx.fillStyle = '#ffbe0b'
            ctx.fillRect(-halfW, -halfH, this.width, this.height)

            ctx.lineWidth = 4
            ctx.strokeStyle = '#ffffff'
            ctx.strokeRect(-halfW, -halfH, this.width, this.height)

            ctx.beginPath()
            ctx.moveTo(0, -halfH + 6)
            ctx.lineTo(0, 0)
            ctx.strokeStyle = '#1a1d24'
            ctx.lineWidth = 4
            ctx.lineCap = 'round'
            ctx.stroke()
        }

        ctx.restore()
    }
}
