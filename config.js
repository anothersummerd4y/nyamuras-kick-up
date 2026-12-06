export const CONFIG = {
    gravity: 0.3, // Сила притяжения
    kickVelocityY: -13.5, // Сила подброса вверх при клике
    kickSpreadX: 6.5, // Максимальный разброс по горизонтали при ударе с краю
    airFriction: 0.995, // Сопротивление воздуха
    wallBounce: 0.75, // Упругость отскока от боковых стен
    nyamurasWidth: 320, // Ширина основного предмета (высота подстроится под ассет)
    defaultAspect: 1.0, // Пропорция (высота / ширина) для заглушки основного предмета
    hitboxPadding: 14, // Дополнительный запас хитбокса для комфортного клика

    bonusSpawnInterval: 2200, // Интервал появления падающих предметов (в мс)
    bonusMinSpeedY: 2.2, // Минимальная скорость падения бонуса
    bonusMaxSpeedY: 4.5, // Максимальная скорость падения бонуса
    bonusWidth: 120, // Ширина бонусного предмета (высота подстроится под ассет)
    megaBonusWidth: 28,
    bonusDefaultAspect: 1.0, // Пропорция заглушки бонуса
    bonusHitboxPadding: 14, // Запас хитбокса бонуса для клика

    storageKey: 'kickup_best_score',
}

export const ASSETS = {
    nyamuras: 'assets/nyamuras_rock.png',
    background: 'assets/background.jpg',
    bonusGuitar: 'assets/guitar.png',
    bonusStar: 'assets/star.png',
}

export const BONUS_TYPES = [
    {
        id: 'coin',
        assetKey: 'bonusGuitar',
        points: 5,
        weight: 75,
        color: '#38bdf8',
        label: '+5',
        width: CONFIG.bonusWidth,
    },
    {
        id: 'gem',
        assetKey: 'bonusStar',
        points: 20,
        weight: 25,
        color: '#a855f7',
        label: '+20',
        width: CONFIG.megaBonusWidth,
    },
]
