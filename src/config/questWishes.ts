/**
 * «Окно желаний» и обустройство штаба (только локально). Цены в звяках.
 *
 * Желания — настоящие обещания: список Тим выбрал сам 23.12.2026. Цены правятся тут.
 */
/** Не чаще одного желания в столько дней. */
export const wishEvery = 7;

/** Она покупает не желание, а жребий: что выпадет из своей группы, решает случай. */
export const wishTiers = [
  { id: "small", emoji: "🎈", title: "Маленькое желание", price: 500 },
  { id: "medium", emoji: "🎀", title: "Среднее желание", price: 800 },
  { id: "big", emoji: "🎁", title: "Большое желание", price: 1300 },
  { id: "huge", emoji: "🌟", title: "Очень большое желание", price: 2100 },
  { id: "dream", emoji: "🌠", title: "Мечта", price: 3700 },
] as const;

export type TierId = (typeof wishTiers)[number]["id"];

export const wishes = [
  { id: "dispute", emoji: "🏳️", title: "Спор решён в твою пользу", text: "Один любой. Без аргументов с моей стороны.", tier: "small" },
  { id: "avatar", emoji: "🖼️", title: "Ты выбираешь мне аватарку", text: "На целую неделю. Какую угодно.", tier: "small" },
  { id: "tale", emoji: "🌜", title: "Голосовая сказка перед сном", text: "Сочиняю сам и записываю. Конец счастливый.", tier: "small" },
  { id: "playlist", emoji: "🎧", title: "Плейлист только для тебя", text: "Собираю сам и объясняю, почему там каждая песня.", tier: "small" },
  { id: "bouquet", emoji: "💐", title: "Букет без повода", text: "Никаких дат. Просто так.", tier: "small" },
  { id: "film", emoji: "🎬", title: "Вечер кино по твоему выбору", text: "Фильм выбираешь ты. Без комментариев и без «а может, другой».", tier: "medium" },
  { id: "mask", emoji: "🧖", title: "Маски для лица вдвоём", text: "Сижу в маске и не жалуюсь.", tier: "medium" },
  { id: "games", emoji: "🎲", title: "Вечер игр", text: "Настольные или на экране, во что захочешь.", tier: "medium" },
  { id: "night", emoji: "🌙", title: "Ночная прогулка с горячим чаем", text: "Термос на мне, маршрут по настроению.", tier: "medium" },
  { id: "exam", emoji: "📚", title: "Вечер билетов со мной", text: "Экзаменую, объясняю и ношу перекус.", tier: "medium" },
  { id: "portrait", emoji: "🎨", title: "Твой портрет моей рукой", text: "Ты обязана его сохранить. Это тоже условие.", tier: "medium" },
  { id: "photo", emoji: "📸", title: "Фотосессия", text: "Я фотограф. Дублей будет столько, сколько скажешь.", tier: "medium" },
  { id: "massage", emoji: "💆", title: "Массаж 30 минут", text: "Полчаса по таймеру. Жаловаться на уставшие руки запрещено.", tier: "medium" },
  { id: "walk", emoji: "🌆", title: "Прогулка куда захочешь", text: "Маршрут твой, включая все остановки у витрин.", tier: "big" },
  { id: "cook", emoji: "👩‍🍳", title: "Готовим вместе", text: "Блюдо выбираешь ты, кухня переживёт.", tier: "big" },
  { id: "nophone", emoji: "📵", title: "День без телефонов", text: "Только вдвоём, с утра до вечера.", tier: "big" },
  { id: "capsule", emoji: "✉️", title: "Письма и капсула времени", text: "Пишем друг другу и открываем через год.", tier: "huge" },
  { id: "yourday", emoji: "👑", title: "День, когда всё решаешь ты", text: "С подъёма до сна. Моё мнение не спрашивается.", tier: "huge" },
  { id: "jewel", emoji: "💍", title: "Украшение, выбранное вместе", text: "Идём и выбираем. Ты меряешь, я жду.", tier: "dream" },
  { id: "weekend", emoji: "🏔️", title: "Выходные в горах или у озера", text: "Два дня только наши.", tier: "dream" },
] as const;



export type WishId = (typeof wishes)[number]["id"];

export const decor = [
  { id: "plant", emoji: "🪴", title: "Фикус", text: "Молчит и растёт. Уже лучше некоторых работников.", price: 80, bonus: "Угощения дают чуть больше дружбы" },
  { id: "rug", emoji: "🧶", title: "Ковёр", text: "Теперь гномы топают тише.", price: 150, bonus: "На любой счёт на день больше" },
  { id: "teapot", emoji: "🫖", title: "Чайник", text: "Кипит весь день и никому не даёт уснуть.", price: 300, bonus: "Улики на час быстрее" },
  { id: "clock", emoji: "🕰️", title: "Ходики", text: "Показывают настоящее время. Гномы делают вид, что не видят.", price: 220, bonus: "Важная миссия готова за 6 часов" },
  { id: "safe", emoji: "🧰", title: "Крепкий сундук", text: "Скрипит, но держит.", price: 350, bonus: "Выручка гномов ждёт на день дольше" },
  { id: "garland", emoji: "🎏", title: "Гирлянда", text: "Праздника нет, а гирлянда есть.", price: 120, bonus: "+2 за ночь, когда горят все пять" },
  { id: "cat", emoji: "🐈", title: "Кот", text: "Принят без собеседования. Спит за всех.", price: 450, bonus: "Неприятности на 5 дешевле" },
  { id: "fireplace", emoji: "🔥", title: "Камин", text: "Дрова трещат, горожане засиживаются.", price: 600, bonus: "+5 за каждое дело горожан" },
] as const;

export type DecorId = (typeof decor)[number]["id"];
