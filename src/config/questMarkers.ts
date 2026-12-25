/**
 * Типы маркеров на карте квеста: цвет, отличительный знак и описание для «Правил».
 * Порядок в `markerOrder` — важность: выше в списке = важнее
 * (рисуется поверх остальных и стоит выше в «Списке задач»).
 */
export type MarkerKind =
  | "urgent"
  | "main"
  | "duo"
  | "side"
  | "gnome"
  | "character"
  | "secret"
  | "locked"
  | "archive";

export type MarkerMeta = {
  label: string;
  /** Цвет булавки. */
  color: string;
  /** Значок в кружке у булавки. */
  badge: string;
  /** Что ещё отличает маркер, кроме цвета (для «Правил»). */
  sign: string;
  description: string;
};

export const markerOrder: MarkerKind[] = [
  "urgent",
  "main",
  "duo",
  "side",
  "gnome",
  "character",
  "secret",
  "locked",
  "archive",
];

export const markerMeta: Record<MarkerKind, MarkerMeta> = {
  urgent: {
    label: "Красный — важно",
    color: "#e5484d",
    badge: "⏰",
    sign: "Пульсирующее кольцо и часы",
    description: "Ограничено по времени. Успей, пока не вышел срок — потом задание уйдёт в архив.",
  },
  main: {
    label: "Фиолетовый — главная миссия",
    color: "#8e4ec6",
    badge: "⭐",
    sign: "Крупнее остальных, звезда и мягкое сияние",
    description: "Основной сюжет квеста. Главные миссии ведут к финалу.",
  },
  duo: {
    label: "Розовый — вдвоём",
    color: "#e84393",
    badge: "♥",
    sign: "Бьющееся сердечко",
    description: "Задание на двоих: одной не получится.",
  },
  side: {
    label: "Зелёный — дополнительная миссия",
    color: "#30a46c",
    badge: "+",
    sign: "Значок «плюс»",
    description: "Необязательно, но приятно.",
  },
  gnome: {
    label: "Бирюзовый — гном",
    // the patina of the bronze gnomes of Wrocław; his own colour (questGnomes.ts) is seen once he is found
    color: "#0f9d9a",
    badge: "?",
    sign: "Вместо метки сам гном, вопрос над колпаком",
    description: "Пока не найден, прячется в тумане своего района.",
  },
  character: {
    label: "Голубой — человек",
    color: "#3e9be0",
    badge: "💬",
    sign: "Облачко сообщения",
    description: "Здесь ждёт настоящий человек. Потом он появится в Чате.",
  },
  secret: {
    label: "Золотой — секрет",
    color: "#e6a800",
    badge: "?",
    sign: "Мерцающие блёстки",
    description: "Появляется только при выполнении условия.",
  },
  locked: {
    label: "Оранжевый — скоро откроется",
    color: "#f08c00",
    badge: "🔒",
    sign: "Замочек, пунктирная обводка, не подпрыгивает",
    description: "Видно заранее, но пока закрыто. В карточке — сколько осталось ждать.",
  },
  archive: {
    label: "Белый — неактивный (архив)",
    color: "#ffffff",
    badge: "✓",
    sign: "Полупрозрачный, без анимации",
    description: "Выполненные и просроченные задания. Выполненное можно вернуть.",
  },
};

export const questRulesConfig = {
  title: "Правила",
  markersTitle: "Цвета заданий",
  markersIntro: "Чем выше в списке — тем важнее задание.",
} as const;
