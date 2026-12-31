# Оформление «Летописи троп»: договор с движком

`css/skin.css` подключается последним. Он только про вид и анимации. JS ставит классы и атрибуты из этого списка — больше ничего не нужно.
Живой пример разметки и всех анимаций: `skin-demo.html` (открыть из `game/web/`).

## Разметка

| Элемент | Классы / атрибуты |
|---|---|
| Карта | `.card[data-faction][data-type=unit\|spell\|relic][data-rarity=1-4]` и внутри `.card__art > img`, `.card__frame`, `.card__cost`, `.card__name`, `.card__text`, `.card__atk`, `.card__hp`, `.card__dur` |
| Рубашка | `.card.is-back` |
| Карта на тропе | `.card.is-on-board` (текст скрыт, видно арт и цифры) |
| Рука | `.hand > .card` + каждой карте `style="--fan-r:<угол>; --fan-y:<px>"` для веера |
| Тропа | `.lane`, `.lane.is-target` (сюда можно сыграть), `.lane.is-blocked`, артефакт `.lane__relic` (фон = арт) `> .relic__dur` |
| Летописец | `.hero[data-faction] > .hero__portrait` (фон = `art/hero_<id>.svg`), `.hero__hp`, `.hero__power`; `.hero.is-target`, `.hero.is-low` (≤ 8 здоровья) |
| Искры | `.sparks > .spark(.is-full)` ×7, `.sparks__count` |
| Кнопки | `.btn`, `.btn--primary`, `.btn--end-turn.is-ready` (все ходы сделаны — мягко пульсирует) |
| Меню | `.menu > .menu__logo (> .menu__title, .menu__subtitle) + .menu__buttons > .btn` ×4: «Одиночная игра», «Игра по Wi-Fi», «Настройки», «Выход» |
| Экраны | `.screen.is-entering` / `.screen.is-leaving` при смене экрана |
| Панель | `.panel` (настройки, лобби, итог) |
| Итог | `.result.result--win` / `.result--lose` |
| Разделитель полей | `.board__divider` |

Состояния карты: `.is-playable`, `.is-unplayable`, `.is-selected`, `.is-dragging`, `.is-ready` (может бить), `.is-frozen`, `.has-ward`, `.has-guard`, `.is-silenced`. Изменённые цифры: `.card__stat-buffed` / `.card__stat-hurt` на `.card__atk`/`.card__hp`.

Текст карты (его строит движок из `fx`): ключевые слова оборачивать в `<b>`, летопись — `<span class="flavor">`.

## Анимации (хуки для JS)

Класс ставится на элемент, снимается по `animationend`. Длительности 380–700 мс, только transform/opacity/filter.

| Событие движка | Что сделать | Звук (`audio/sounds.json`) |
|---|---|---|
| Взята карта | `.anim-draw` на новую карту в руке | `draw` |
| Карта выбрана | `.is-selected` | `select` |
| Существо разыграно | `.anim-play` на карте в руке → после — `.anim-summon` на карте в тропе | `card_play` |
| Заклинание / умение | `.anim-spell` на карте; на целях `.anim-hit` / `.anim-heal` / `.anim-freeze` / `.anim-buff` | `spell` |
| Сожжена карта | `.anim-burn` на карте + 6–8 `.fx-spark` от неё к искрам, потом `.spark.is-new` | `burn`, потом `spark` |
| Рассвет: +искры | `.spark.is-new` на новых | `spark` |
| Трата искр | `.spark.is-spent` | — |
| Удар в закат | `.anim-attack` на атакующем, `style="--dir:-1"` (мой бьёт вверх) или `1` (враг вниз) | `attack` |
| Получен урон | `.anim-hit` на карте/герое + `.fx-num.fx-num--dmg` с «−N» | `hurt` |
| Лечение | `.anim-heal` + `.fx-num.fx-num--heal` «+N» | — |
| Изменение цифры | `.anim-stat` на `.card__atk`/`.card__hp` | — |
| Гибель | `.anim-death`, удалить элемент по `animationend` | `death` |
| Возврат в руку | `.anim-bounce` | `card_play` |
| Удар ≥ 5 по Летописцу | `.board.anim-shake` | `hurt` |
| Начало хода | `.turn-banner.is-shown` «Ваш ход» / `.turn-banner--enemy` «Ход соперника» | `your_turn` / `turn` |
| Нельзя (нет искр, занято) | `.anim-hit` на карте, без урона | `error` |
| Победа / поражение | экран `.result--win` / `.result--lose` | `victory` / `defeat` |
| Здоровье ≤ 8 впервые | `.hero.is-low` | `tension` |

Очерёдность в закат: ждать конца `.anim-attack` (≈520 мс) перед следующим ударом, тогда бой читается.
`prefers-reduced-motion` сокращает все длительности до нуля.
