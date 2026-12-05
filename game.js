const CONFIG = {
    gravity: 0.45,              // Сила притяжения
    kickVelocityY: -13.5,       // Сила подброса вверх при клике
    kickSpreadX: 6.5,           // Максимальный разброс по горизонтали при ударе с краю
    airFriction: 0.995,         // Сопротивление воздуха
    wallBounce: 0.75,           // Упругость отскока от боковых стен
    nyamurasWidth: 320,         // Ширина основного предмета (высота подстроится под ассет)
    defaultAspect: 1.0,         // Пропорция (высота / ширина) для заглушки основного предмета
    hitboxPadding: 14,          // Дополнительный запас хитбокса для комфортного клика

    bonusSpawnInterval: 2200,   // Интервал появления падающих предметов (в мс)
    bonusMinSpeedY: 2.2,        // Минимальная скорость падения бонуса
    bonusMaxSpeedY: 4.5,        // Максимальная скорость падения бонуса
    bonusWidth: 120,            // Ширина бонусного предмета (высота подстроится под ассет)
    megaBonusWidth: 28,
    bonusDefaultAspect: 1.0,    // Пропорция заглушки бонуса
    bonusHitboxPadding: 14,     // Запас хитбокса бонуса для клика

    storageKey: 'kickup_best_score'
};

const ASSETS = {
    nyamuras: 'assets/nyamuras_rock.png',
    background: 'assets/background.jpg',
    bonusGuitar: 'assets/guitar.png',
    bonusStar: 'assets/star.png'
};

const BONUS_TYPES = [
    {
        id: 'coin',
        assetKey: 'bonusGuitar',
        points: 5,
        weight: 75,
        color: '#38bdf8',
        label: '+5',
        width: CONFIG.bonusWidth
    },
    {
        id: 'gem',
        assetKey: 'bonusStar',
        points: 20,
        weight: 25,
        color: '#a855f7',
        label: '+20',
        width: CONFIG.megaBonusWidth
    }
];

class AssetManager {
    constructor(assetPaths) {
        this.images = {};
        this.loadAll(assetPaths);
    }

    loadAll(paths) {
        for (const [key, src] of Object.entries(paths)) {
            if (!src) continue;
            const img = new Image();
            img.src = src;
            img.onload = () => {
                this.images[key] = img;
            };
        }
    }

    get(key) {
        return this.images[key] || null;
    }
}

class Nyamuras {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.vx = 0;
        this.vy = 0;
        this.angle = 0;
        this.vAngle = 0;
        this.aspectSynced = false;
    }

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.angle = 0;
        this.vAngle = 0;
    }

    syncSizeWithSprite(sprite) {
        if (sprite && !this.aspectSynced && sprite.naturalWidth > 0) {
            const ratio = sprite.naturalHeight / sprite.naturalWidth;
            this.width = CONFIG.nyamurasWidth;
            this.height = CONFIG.nyamurasWidth * ratio;
            this.aspectSynced = true;
        }
    }

    update(canvasWidth) {
        this.vy += CONFIG.gravity;
        this.vx *= CONFIG.airFriction;
        this.vAngle *= CONFIG.airFriction;

        this.x += this.vx;
        this.y += this.vy;
        this.angle += this.vAngle;

        const halfW = this.width / 2;

        if (this.x - halfW < 0) {
            this.x = halfW;
            this.vx = -this.vx * CONFIG.wallBounce;
            this.vAngle = this.vx * 0.03;
        } else if (this.x + halfW > canvasWidth) {
            this.x = canvasWidth - halfW;
            this.vx = -this.vx * CONFIG.wallBounce;
            this.vAngle = this.vx * 0.03;
        }
    }

    kick(clickX, clickY) {
        const halfHitW = (this.width / 2) + CONFIG.hitboxPadding;
        const offsetX = (this.x - clickX) / halfHitW;

        this.vy = CONFIG.kickVelocityY;
        this.vx = offsetX * CONFIG.kickSpreadX;
        this.vAngle = offsetX * 0.15;
    }

    isClicked(clickX, clickY) {
        const dx = clickX - this.x;
        const dy = clickY - this.y;

        const cos = Math.cos(-this.angle);
        const sin = Math.sin(-this.angle);
        const localX = dx * cos - dy * sin;
        const localY = dx * sin + dy * cos;

        const halfW = (this.width / 2) + CONFIG.hitboxPadding;
        const halfH = (this.height / 2) + CONFIG.hitboxPadding;

        return Math.abs(localX) <= halfW && Math.abs(localY) <= halfH;
    }

    draw(ctx, sprite) {
        this.syncSizeWithSprite(sprite);

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        const halfW = this.width / 2;
        const halfH = this.height / 2;

        if (sprite) {
            ctx.drawImage(sprite, -halfW, -halfH, this.width, this.height);
        } else {
            ctx.fillStyle = '#ffbe0b';
            ctx.fillRect(-halfW, -halfH, this.width, this.height);

            ctx.lineWidth = 4;
            ctx.strokeStyle = '#ffffff';
            ctx.strokeRect(-halfW, -halfH, this.width, this.height);

            ctx.beginPath();
            ctx.moveTo(0, -halfH + 6);
            ctx.lineTo(0, 0);
            ctx.strokeStyle = '#1a1d24';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.stroke();
        }

        ctx.restore();
    }
}

class FallingBonus {
    constructor(x, y, typeConfig) {
        this.x = x;
        this.y = y;
        this.type = typeConfig;
        this.width = typeConfig.width;
        this.height = typeConfig.width * CONFIG.bonusDefaultAspect;
        this.vy = CONFIG.bonusMinSpeedY + Math.random() * (CONFIG.bonusMaxSpeedY - CONFIG.bonusMinSpeedY);
        this.angle = (Math.random() - 0.5) * 0.4;
        this.vAngle = (Math.random() - 0.5) * 0.05;
        this.aspectSynced = false;
    }

    syncSizeWithSprite(sprite) {
        if (sprite && !this.aspectSynced && sprite.naturalWidth > 0) {
            const ratio = sprite.naturalHeight / sprite.naturalWidth;
            this.width = this.type.width;
            this.height = this.type.width * ratio;
            this.aspectSynced = true;
        }
    }

    update() {
        this.y += this.vy;
        this.angle += this.vAngle;
    }

    isClicked(clickX, clickY) {
        const dx = clickX - this.x;
        const dy = clickY - this.y;

        const cos = Math.cos(-this.angle);
        const sin = Math.sin(-this.angle);
        const localX = dx * cos - dy * sin;
        const localY = dx * sin + dy * cos;

        const halfW = (this.width / 2) + CONFIG.bonusHitboxPadding;
        const halfH = (this.height / 2) + CONFIG.bonusHitboxPadding;

        return Math.abs(localX) <= halfW && Math.abs(localY) <= halfH;
    }

    draw(ctx, sprite) {
        this.syncSizeWithSprite(sprite);

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        const halfW = this.width / 2;
        const halfH = this.height / 2;

        if (sprite) {
            ctx.drawImage(sprite, -halfW, -halfH, this.width, this.height);
        } else {
            ctx.fillStyle = this.type.color;
            ctx.beginPath();
            ctx.roundRect(-halfW, -halfH, this.width, this.height, 10);
            ctx.fill();

            ctx.lineWidth = 3;
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = '12px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.type.label, 0, 1);
        }

        ctx.restore();
    }
}

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.assets = new AssetManager(ASSETS);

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
            restartBtn: document.getElementById('restart-btn')
        };

        this.state = 'MENU';
        this.score = 0;
        this.bestScore = Number(localStorage.getItem(CONFIG.storageKey)) || 0;
        this.particles = [];
        this.floatingTexts = [];
        this.bonuses = [];
        this.lastBonusSpawn = 0;

        this.resize();
        this.nyamuras = new Nyamuras(
            this.width / 2,
            this.height * 0.4,
            CONFIG.nyamurasWidth,
            CONFIG.nyamurasWidth * CONFIG.defaultAspect
        );

        this.bindEvents();
        this.updateScoreUI();
        requestAnimationFrame((t) => this.loop(t));
    }

    resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.width = this.canvas.width = rect.width;
        this.height = this.canvas.height = rect.height;
    }

    bindEvents() {
        window.addEventListener('resize', () => this.resize());

        this.ui.startBtn.addEventListener('click', () => this.startGame());
        this.ui.restartBtn.addEventListener('click', () => this.startGame());

        const handleInput = (e) => {
            if (this.state !== 'PLAYING') return;
            e.preventDefault();

            const rect = this.canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;

            const x = clientX - rect.left;
            const y = clientY - rect.top;

            for (let i = this.bonuses.length - 1; i >= 0; i--) {
                const bonus = this.bonuses[i];
                if (bonus.isClicked(x, y)) {
                    this.collectBonus(bonus, i);
                    return;
                }
            }

            if (this.nyamuras.isClicked(x, y)) {
                this.nyamuras.kick(x, y);
                this.addScore(1);
            }
        };

        this.canvas.addEventListener('mousedown', handleInput);
        this.canvas.addEventListener('touchstart', handleInput, { passive: false });
    }

    startGame() {
        this.score = 0;
        this.state = 'PLAYING';
        this.particles = [];
        this.floatingTexts = [];
        this.bonuses = [];
        this.lastBonusSpawn = performance.now();

        this.nyamuras.reset(this.width / 2, this.height * 0.45);
        this.nyamuras.vy = CONFIG.kickVelocityY * 0.85;

        this.updateScoreUI();
        this.ui.startMenu.classList.add('hidden');
        this.ui.gameOverMenu.classList.add('hidden');
        this.ui.hud.classList.remove('hidden');
    }

    gameOver() {
        this.state = 'GAMEOVER';
        this.ui.hud.classList.add('hidden');
        this.ui.gameOverMenu.classList.remove('hidden');
        this.ui.finalScore.textContent = this.score;
        this.ui.gameOverBestScore.textContent = this.bestScore;
    }

    addScore(points = 1) {
        this.score += points;
        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem(CONFIG.storageKey, this.bestScore);
        }
        this.updateScoreUI();
    }

    updateScoreUI() {
        this.ui.currentScore.textContent = this.score;
        this.ui.bestScore.textContent = this.bestScore;
        this.ui.menuBestScore.textContent = this.bestScore;
    }

    pickRandomBonusType() {
        const totalWeight = BONUS_TYPES.reduce((sum, t) => sum + t.weight, 0);
        let rnd = Math.random() * totalWeight;
        for (const type of BONUS_TYPES) {
            if (rnd < type.weight) return type;
            rnd -= type.weight;
        }
        return BONUS_TYPES[0];
    }

    spawnBonus() {
        const type = this.pickRandomBonusType();
        const margin = type.width;
        const x = margin + Math.random() * Math.max(10, this.width - margin * 2);
        const y = -type.width;
        this.bonuses.push(new FallingBonus(x, y, type));
    }

    collectBonus(bonus, index) {
        this.addScore(bonus.type.points);
        this.spawnFloatingText(bonus.x, bonus.y, `+${bonus.type.points}`, bonus.type.color);
        this.bonuses.splice(index, 1);
    }

    spawnFloatingText(x, y, text, color = '#ffbe0b') {
        this.floatingTexts.push({
            x,
            y,
            text,
            color,
            vy: -1.8,
            alpha: 1
        });
    }

    spawnHitParticles(x, y, color = '#ffffff') {
        for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 3.5;
            this.particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                alpha: 1,
                color,
                radius: 3 + Math.random() * 3
            });
        }
    }

    update(timestamp) {
        if (this.state === 'PLAYING') {
            this.nyamuras.update(this.width);

            if (this.nyamuras.y - (this.nyamuras.height / 2) > this.height) {
                this.gameOver();
                return;
            }

            if (timestamp - this.lastBonusSpawn >= CONFIG.bonusSpawnInterval) {
                this.spawnBonus();
                this.lastBonusSpawn = timestamp;
            }

            for (let i = this.bonuses.length - 1; i >= 0; i--) {
                const bonus = this.bonuses[i];
                bonus.update();

                if (bonus.y - (bonus.height / 2) > this.height) {
                    this.bonuses.splice(i, 1);
                }
            }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.alpha -= 0.04;
            if (p.alpha <= 0) {
                this.particles.splice(i, 1);
            }
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y += ft.vy;
            ft.alpha -= 0.025;
            if (ft.alpha <= 0) {
                this.floatingTexts.splice(i, 1);
            }
        }
    }

    draw() {
        const bgSprite = this.assets.get('background');
        if (bgSprite) {
            this.ctx.drawImage(bgSprite, 0, 0, this.width, this.height);
        } else {
            this.ctx.fillStyle = '#262b36';
            this.ctx.fillRect(0, 0, this.width, this.height);

            this.ctx.fillStyle = 'rgba(255, 89, 94, 0.25)';
            this.ctx.fillRect(0, this.height - 6, this.width, 6);
        }

        for (const bonus of this.bonuses) {
            bonus.draw(this.ctx, this.assets.get(bonus.type.assetKey));
        }

        for (const p of this.particles) {
            this.ctx.save();
            this.ctx.globalAlpha = p.alpha;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }

        if (this.state === 'PLAYING' || this.state === 'MENU') {
            this.nyamuras.draw(this.ctx, this.assets.get('nyamuras'));
        }

        for (const ft of this.floatingTexts) {
            this.ctx.save();
            this.ctx.globalAlpha = ft.alpha;
            this.ctx.fillStyle = ft.color;
            this.ctx.font = '16px "Press Start 2P", monospace';
            this.ctx.textAlign = 'center';
            this.ctx.strokeStyle = '#1a1d24';
            this.ctx.lineWidth = 4;
            this.ctx.strokeText(ft.text, ft.x, ft.y);
            this.ctx.fillText(ft.text, ft.x, ft.y);
            this.ctx.restore();
        }
    }

    loop(timestamp) {
        this.update(timestamp);
        this.draw();
        requestAnimationFrame((t) => this.loop(t));
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
