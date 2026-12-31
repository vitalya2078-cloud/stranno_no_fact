#!/usr/bin/env python3
"""Источник карт «Летописи троп». Запуск: python3 game/tools/build_cards.py
Пишет game/web/content/cards.json и heroes.json. Правки баланса — здесь, потом перезапуск."""
import json, os

OUT = os.path.join(os.path.dirname(__file__), '..', 'web', 'content')
cards = []

def E(do, to=None, **kw):
    e = {"do": do}
    if to: e["to"] = to
    e.update(kw)
    return e

def card(t, id, name, faction, cost, rarity, flavor, kw=None, fx=None, target=None, atk=None, hp=None, dur=None, collectible=True):
    c = {"id": id, "name": name, "type": t, "faction": faction, "cost": cost, "rarity": rarity}
    if t == "unit":
        c["atk"], c["hp"] = atk, hp
    if kw: c["kw"] = kw
    if target: c["target"] = target
    if fx: c["fx"] = fx
    if dur: c["dur"] = dur
    c["flavor"] = flavor
    c["art"] = id
    if not collectible: c["token"] = True
    cards.append(c)

def U(id, name, f, cost, atk, hp, r, flavor, **k): card("unit", id, name, f, cost, r, flavor, atk=atk, hp=hp, **k)
def S(id, name, f, cost, r, flavor, **k): card("spell", id, name, f, cost, r, flavor, **k)
def R(id, name, f, cost, r, flavor, dur=3, aura=None, **k):
    card("relic", id, name, f, cost, r, flavor, dur=dur, **k)
    if aura: cards[-1]["aura"] = aura

# ── ПРИРЕЧЬЕ ──────────────────────────────────────────────
P = "prirechye"
U("pr_rybak", "Рыбак с острогой", P, 1, 1, 2, 1, "Щука сама себя не поймает.", target="enemy", fx={"play": [E("damage", "target", n=1)]})
U("pr_buyan", "Пёс Буян", P, 1, 2, 2, 1, "Лает на лёд, будто знает, что под ним.", kw=["rush"])
U("pr_grebec", "Гребец с переправы", P, 2, 3, 3, 1, "Перевезёт хоть на тот берег. Только не на этот.")
U("pr_veda", "Знахарка Веда", P, 2, 2, 3, 2, "Ромашка, зверобой и доброе слово.", fx={"dusk": [E("heal", "allAllies", n=1)]})
U("pr_ratibor", "Ратибор Следопыт", P, 3, 3, 2, 3, "Однажды он замёрз насмерть. Не помогло.", kw=["ranged"], fx={"play": [E("damage", "opposite", n=1)]})
U("pr_plotogony", "Плотогоны", P, 3, 2, 4, 1, "Один толкает, двое поют.", fx={"play": [E("buff", "adjacent", atk=1, hp=0)]})
U("pr_fonarshik", "Фонарщик с маяка", P, 3, 2, 5, 1, "Пока горит фонарь, лодки знают дорогу домой.", kw=["guard"])
U("pr_druzhinnik", "Дружинник Приречья", P, 4, 4, 4, 1, "Щит расписан детскими ладошками.", kw=["ward"])
U("pr_melnik", "Старый мельник", P, 4, 3, 5, 2, "Река крутит колесо, колесо крутит искры.", fx={"dawn": [E("spark", n=1)]})
S("pr_shodka", "Сходка у колодца", P, 2, 1, "Новости у колодца быстрее гонцов.", fx={"play": [E("draw", n=2), E("heal", "myHero", n=3)]})
S("pr_pesnya", "Летняя песня", P, 3, 2, "Змей вспомнил, что был рекой.", fx={"play": [E("heal", "allAllies", n=4), E("heal", "myHero", n=3)]})
S("pr_ugli", "Горсть углей", P, 1, 1, "Любава несла их в ладонях через весь лёд.", target="enemy", fx={"play": [E("damage", "target", n=2)], "burn": [E("damage", "randomEnemy", n=1)]})
S("pr_kolokol", "Колокол тревоги", P, 3, 2, "Звон слышно до самого Заречья.", fx={"play": [E("summon", card="pr_opolchenec", n=2)]})
R("pr_ladya", "Расписная ладья", P, 3, 1, "Нос с конской головой, корма с петушиной.", aura={"atk": 1})
R("pr_horovod", "Хоровод у костра", P, 2, 2, "Кто в кругу, тот не замёрзнет.", fx={"dawn": [E("heal", "myHero", n=2)]})
U("pr_medved", "Шатун из Заречья", P, 6, 6, 6, 3, "Разбудили в январе. Зря.", fx={"play": [E("damage", "opposite", n=2)]})
U("pr_vodyanoy", "Хозяин реки", P, 7, 6, 8, 4, "Река помнит всех, кто в неё смотрелся.", fx={"play": [E("bounce", "opposite"), E("heal", "myHero", n=5)]})
S("pr_polovodye", "Половодье", P, 5, 3, "Весной река берёт своё.", fx={"play": [E("damage", "allEnemies", n=3)]})
U("pr_opolchenec", "Ополченец", P, 1, 1, 2, 1, "Вилы тоже оружие.", kw=["guard"], collectible=False)

# ── СЕВЕРНЫЙ ПРЕДЕЛ ───────────────────────────────────────
I = "inei"
U("in_ineyka", "Инейка", I, 1, 1, 2, 1, "Дует на окна — и на тебя.", target="enemy", fx={"play": [E("freeze", "target")]})
U("in_varg", "Морозный варг", I, 2, 2, 2, 1, "Воет так, что иней осыпается с елей.", kw=["rush"])
U("in_strazh", "Страж ледника", I, 2, 2, 4, 1, "Стоит здесь с тех пор, как замёрз.", kw=["guard"])
U("in_garpiya", "Буранная гарпия", I, 3, 3, 3, 1, "Поёт вьюгой. Слушать не советуем.", kw=["wings"])
S("in_shchit", "Ледяной щит", I, 1, 1, "Холодно, зато крепко.", target="ally", fx={"play": [E("kw", "target", add="ward"), E("buff", "target", atk=0, hp=1)]})
S("in_vyuga", "Вьюга", I, 3, 2, "Три дня никто не выходил из домов.", fx={"play": [E("freeze", "allEnemies"), E("draw", n=1)]})
S("in_oskolok", "Осколок с чужим знаком", I, 2, 2, "Змея кто-то прислал.", target="enemyOrHero", fx={"play": [E("damage", "target", n=2), E("freeze", "target")]})
U("in_kuznec", "Кузнец инея", I, 3, 2, 4, 2, "Куёт без огня, молотом из звёздного льда.", fx={"play": [E("buff", "allAllies", atk=0, hp=2)]})
U("in_velikan", "Ледяной великан", I, 6, 5, 8, 2, "Говорит голосом Королевы.", kw=["guard"])
U("in_shaman", "Шаман вьюги", I, 4, 3, 4, 2, "Бубен из шкуры белого лося.", fx={"dawn": [E("freeze", "randomEnemy")]})
U("in_golem", "Ледяной голем", I, 4, 3, 6, 1, "Тает только весной, и то неохотно.")
U("in_ilvir", "Илвир, Морозный Змей", I, 7, 7, 7, 4, "Страж, сорвавшийся с цепи.", kw=["ward"], fx={"play": [E("freeze", "allEnemies")]})
R("in_korona", "Корона короля Аэрина", I, 4, 3, "Выкована изо льда, который не тает.", fx={"dawn": [E("freeze", "opposite")]})
S("in_resnicy", "Иней на ресницах", I, 0, 1, "Моргнёшь — и уже зима.", target="enemy", fx={"play": [E("freeze", "target"), E("draw", n=1)]})
S("in_zov", "Зов Хребта", I, 4, 2, "Горы отвечают воем.", fx={"play": [E("summon", card="in_varg", n=2)]})
S("in_polynya", "Полынья", I, 5, 2, "Чёрная вода не возвращает.", target="enemy", fx={"play": [E("destroy", "target")]})
U("in_dozorny", "Северный дозорный", I, 5, 4, 5, 3, "Стрелы с наконечниками из инея.", kw=["ranged"], fx={"play": [E("freeze", "opposite")]})

# ── КУЗНИ ИСКРЫ ───────────────────────────────────────────
K = "kuzni"
U("ku_iskorka", "Искорка", K, 1, 1, 1, 1, "Отскочила от наковальни и решила жить.", kw=["rush"], fx={"burn": [E("damage", "randomEnemy", n=1)]})
U("ku_podmasterye", "Подмастерье кузнеца", K, 2, 2, 2, 1, "Пока раздувает мехи. Однажды скуёт корону.", fx={"burn": [E("buff", "randomAlly", atk=1, hp=1)]})
U("ku_lisa", "Огненная лиса", K, 2, 2, 3, 1, "Хвост метёт — трава горит.")
U("ku_molotoboec", "Молотобоец", K, 3, 2, 3, 2, "Каждый удар звонче прежнего.", fx={"attack": [E("buff", "self", atk=1, hp=0)]})
U("ku_mehi", "Раздувала мехов", K, 3, 2, 3, 1, "Ффух — и горн ревёт.", fx={"play": [E("spark", n=1)]})
U("ku_golem", "Искровой голем", K, 5, 5, 5, 2, "Внутри не сердце, а уголь.", kw=["pierce"], fx={"burn": [E("damage", "randomEnemy", n=3)]})
S("ku_vyplesk", "Выплеск горна", K, 3, 1, "Осторожно, горячо.", target="enemyOrHero", fx={"play": [E("damage", "target", n=3)]})
S("ku_dozhd", "Огненный дождь", K, 4, 2, "Небо над Горнилом краснеет к беде.", fx={"play": [E("damage", "allEnemies", n=2), E("damage", "enemyHero", n=2)]})
S("ku_pereplavka", "Переплавка", K, 1, 2, "Старое в огонь, новое из огня.", fx={"play": [E("burnRandom", "mine"), E("draw", n=2)]})
R("ku_nakovalnya", "Наковальня", K, 3, 1, "На ней ковали ещё деды.", aura={"atk": 1, "hp": 1})
R("ku_zharovnya", "Жаровня", K, 3, 2, "Угли шипят на тех, кто подойдёт.", fx={"dawn": [E("damage", "opposite", n=2)]})
U("ku_master", "Мастер клинков", K, 4, 3, 3, 2, "Его клинки помнят руку.", target="ally", fx={"play": [E("buff", "target", atk=2, hp=0)]})
U("ku_zlata", "Плавильщица Злата", K, 4, 3, 4, 2, "Каждое слово заклинания — капля огня.", fx={"spell": [E("damage", "randomEnemy", n=1)]})
U("ku_salamandra", "Саламандра Горнила", K, 6, 5, 4, 3, "Купается в горне, греется в лаве.", kw=["rush"], fx={"burn": [E("damage", "enemyHero", n=3)]})
S("ku_dyhanie", "Второе дыхание горна", K, 2, 2, "Остывшие угли вспыхивают снова.", fx={"play": [E("spark", n=1), E("draw", n=1)]})
U("ku_strazh", "Пылающий страж", K, 3, 1, 4, 1, "Тронешь — обожжёшься.", kw=["guard"], fx={"hurt": [E("damage", "opposite", n=1)]})
U("ku_zharptica", "Жар-птица", K, 7, 6, 6, 4, "Одно перо освещает целую кузню.", kw=["wings"], fx={"play": [E("damage", "allEnemies", n=2)], "burn": [E("damage", "enemyHero", n=4)]})

# ── НАВЬ ──────────────────────────────────────────────────
N = "nav"
U("nv_ogonek", "Болотный огонёк", N, 1, 2, 1, 1, "Зовёт туда, где нет тропы.", fx={"death": [E("damage", "randomEnemy", n=1)]})
U("nv_voron", "Ворон забвения", N, 2, 2, 3, 1, "Склёвывает буквы со страниц.", kw=["wings"])
U("nv_kikimora", "Кикимора", N, 2, 1, 4, 1, "Прядёт по ночам. Нитки липкие.", kw=["venom"])
U("nv_upyr", "Упырь", N, 3, 3, 4, 1, "Пьёт память, а потом уже кровь.", kw=["drain"])
U("nv_mogilshchik", "Могильщик", N, 3, 3, 4, 2, "Копает неглубоко. Чтобы легче вылезать.", fx={"death": [E("summon", "here", card="nv_ten", n=1)]})
U("nv_ratnik", "Костяной ратник", N, 4, 4, 4, 1, "Служил князю. Служит и теперь.", fx={"death": [E("summon", card="nv_ten", n=2)]})
S("nv_shepot", "Шёпот из Нави", N, 1, 1, "Ты слышал? Нет? А оно тебя слышало.", target="enemy", fx={"play": [E("damage", "target", n=2), E("draw", n=1)]})
S("nv_zhatva", "Жатва", N, 3, 2, "Навь берёт плату вперёд.", target="any", fx={"play": [E("destroy", "target"), E("draw", n=1), E("damage", "myHero", n=2)]})
R("nv_kurgan", "Курган", N, 3, 2, "Под ним спит дружина. Не крепко.", dur=2, fx={"dawn": [E("summon", "here", card="nv_ten", n=1)]})
S("nv_lihomanka", "Лихоманка", N, 2, 1, "Знобит всех, кроме неё самой.", fx={"play": [E("damage", "allEnemies", n=1), E("damage", "enemyHero", n=2)]})
U("nv_vedma", "Болотная ведьма", N, 4, 4, 4, 2, "Одно слово — и ты всё забыл.", target="enemy", fx={"play": [E("silence", "target")]})
U("nv_volkolak", "Волколак", N, 5, 5, 4, 2, "Днём пастух. Ночью — не пастух.", kw=["rush"])
S("nv_zov", "Зов с того берега", N, 3, 2, "Кто-то ответил.", fx={"play": [E("summon", card="nv_ten", n=3), E("draw", n=1)]})
U("nv_leshiy", "Леший", N, 6, 4, 7, 2, "Водит кругами, пока не забудешь, откуда шёл.", kw=["guard", "regen"])
S("nv_yad", "Яд гадюки", N, 1, 1, "Одной капли хватит.", target="ally", fx={"play": [E("kw", "target", add="venom")]})
U("nv_morok", "Морок", N, 3, 3, 3, 1, "Видишь его? Это не он.", kw=["wings"])
U("nv_tma", "Тьма из Нави", N, 7, 7, 7, 4, "Она не злая. Она просто забывает.", kw=["drain"], fx={"play": [E("destroy", "opposite")]})
U("nv_ten", "Тень", N, 1, 1, 1, 1, "Чья-то. Уже ничья.", collectible=False)

# ── НЕЙТРАЛЬНЫЕ ───────────────────────────────────────────
X = "neutral"
U("ne_strannik", "Странник с посохом", X, 1, 1, 2, 1, "Идёт туда, где ещё не написано.")
U("ne_naemnik", "Наёмник из Аэрин-Града", X, 2, 2, 3, 1, "Плату вперёд, клятву потом.")
U("ne_korobeynik", "Коробейник", X, 2, 1, 2, 1, "Ленты, бусы, свежие сплетни.", fx={"play": [E("draw", n=1)]})
U("ne_strelok", "Стрелок с башни", X, 3, 2, 3, 1, "С башни видно всё. Даже тебя.", kw=["ranged"])
U("ne_vepr", "Вепрь", X, 3, 3, 2, 1, "Дорогу не уступает никому.", kw=["rush"])
U("ne_tur", "Тур", X, 5, 5, 6, 1, "Последний в лесу. И самый упрямый.")
U("ne_yarema", "Сказитель Ярема", X, 4, 2, 5, 3, "Каждый вечер — новая строка.", fx={"dawn": [E("draw", n=1)]})
U("ne_volhv", "Волхв", X, 3, 2, 2, 2, "Знает травы, звёзды и цену.", target="any", fx={"play": [E("heal", "target", n=3)]})
S("ne_stranica", "Чистая страница", X, 1, 1, "Пиши, пока не забыли.", fx={"play": [E("draw", n=1), E("spark", n=1)]})
S("ne_otvar", "Целебный отвар", X, 1, 1, "Горько. Значит, помогает.", target="any", fx={"play": [E("heal", "target", n=4)]})
U("ne_vityaz", "Витязь на распутье", X, 6, 6, 6, 2, "Направо пойдёшь — в летопись попадёшь.", kw=["ward"])
U("ne_trehglavy", "Трёхглавый змей с Калинова моста", X, 7, 7, 6, 4, "Три головы — три мнения.", kw=["wings"], fx={"play": [E("damage", "randomEnemy", n=3), E("damage", "randomEnemy", n=3)]})
S("ne_ugolek", "Уголёк", X, 0, 1, "Тлеет — и ладно.", fx={"play": [E("spark", n=1)]}, collectible=False)

# fix: латинская буква в id (защита от опечатки)
for c in cards:
    assert c["id"].isascii(), c["id"]

FACTIONS = {
    "prirechye": {"name": "Приречье", "color": "#3E7666", "accent": "#C9962E", "motto": "Кто в кругу, тот не замёрзнет."},
    "inei": {"name": "Северный Предел", "color": "#4F7391", "accent": "#DCE6EC", "motto": "Холод помнит без жалости."},
    "kuzni": {"name": "Кузни Искры", "color": "#B8321F", "accent": "#E0A13A", "motto": "Всё, что сгорело, — уже металл."},
    "nav": {"name": "Навь", "color": "#4A3B57", "accent": "#8FA36A", "motto": "Забытое возвращается."},
    "neutral": {"name": "Странники", "color": "#6B5A45", "accent": "#C9962E", "motto": "Дорога пишет сама."},
}

heroes = [
    {"id": "lyubava", "name": "Любава", "faction": "prirechye", "hp": 25, "art": "hero_lyubava",
     "title": "Певунья",
     "power": {"name": "Летняя песня", "cost": 2, "target": "ally", "fx": [E("heal", "target", n=2), E("buff", "target", atk=0, hp=1)]},
     "lore": "Пела у полыньи, пока лёд не вспомнил лето."},
    {"id": "koroleva", "name": "Королева Инея", "faction": "inei", "hp": 25, "art": "hero_koroleva",
     "title": "Владычица Хребта",
     "power": {"name": "Касание инея", "cost": 2, "target": "enemy", "fx": [E("freeze", "target")]},
     "lore": "Холод — это тоже память. Только без жалости."},
    {"id": "gorn", "name": "Мастер Горн", "faction": "kuzni", "hp": 25, "art": "hero_gorn",
     "title": "Старшина Кузен Искры",
     "power": {"name": "Удар молота", "cost": 2, "target": "enemy", "fx": [E("damage", "target", n=1)]},
     "lore": "Всё, что сгорело, — уже металл."},
    {"id": "morena", "name": "Морена", "faction": "nav", "hp": 25, "art": "hero_morena",
     "title": "Вещая",
     "power": {"name": "Тень у порога", "cost": 2, "fx": [E("summon", card="nv_ten", n=1)]},
     "lore": "Каждая забытая строка приходит ко мне."},
]

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    ids = [c["id"] for c in cards]
    assert len(ids) == len(set(ids)), "дубли id"
    for c in cards:
        for evs in c.get("fx", {}).values():
            for e in evs:
                if e["do"] == "summon": assert e["card"] in ids, e
    json.dump({"version": 1, "factions": FACTIONS, "cards": cards}, open(os.path.join(OUT, "cards.json"), "w"), ensure_ascii=False, indent=1)
    json.dump({"heroes": heroes}, open(os.path.join(OUT, "heroes.json"), "w"), ensure_ascii=False, indent=1)
    from collections import Counter
    col = [c for c in cards if not c.get("token")]
    print("карт всего", len(cards), "собираемых", len(col), Counter(c["faction"] for c in col))
