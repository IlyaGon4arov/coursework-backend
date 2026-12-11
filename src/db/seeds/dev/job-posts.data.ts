import type { JobPostStatus, PaymentType } from "../../schemas/index.js";
import type { AccountKey } from "./accounts.data.js";

export interface MessageSeed {
  from: "customer" | "executor";
  text: string;
}

export interface ProposalSeed {
  executor: AccountKey;
  price: number;
  executionDays: number;
  message: string;
  hoursAfterPublication: number;
  isAccepted?: boolean;
  isFavorite?: boolean;
  pinnedWorks?: string[];
  chat?: { messages: MessageSeed[]; isLastMessageUnread?: boolean };
}

export interface ReviewSeed {
  mark: number;
  qualityMark: number;
  deadlinesMark: number;
  communicationMark: number;
  message?: string;
  isPublic: boolean;
}

export interface JobPostSeed {
  author: AccountKey;
  title: string;
  description: string;
  category: string;
  tasks: string[];
  skills: string[];
  status: JobPostStatus;
  paymentType: PaymentType;
  price: number;
  createdDaysAgo: number;
  finishedDaysAgo?: number;
  deadlineInDays: number;
  viewsCount: number;
  proposals: ProposalSeed[];
  savedBy?: AccountKey[];
  recommendedTo?: AccountKey[];
  invoiceStatus?: "pending" | "paid" | "released";
  payoutStatus?: "succeeded" | "failed";
  review?: ReviewSeed;
}

export const JOB_POST_SEEDS: JobPostSeed[] = [
  {
    author: "customer",
    title: "Фотографії нової колекції посуду",
    description: "Потрібна предметна зйомка двадцяти виробів для каталогу. Деталі ще уточнюю.",
    category: "Предметна фотозйомка",
    tasks: ["Зняти 20 виробів на білому тлі", "Виконати базову ретуш"],
    skills: ["Предметна зйомка", "Ретуш"],
    status: "draft",
    paymentType: "fixed",
    price: 9000,
    createdDaysAgo: 2,
    deadlineInDays: 30,
    viewsCount: 0,
    proposals: [],
  },
  {
    author: "customer",
    title: "Лендінг для колекції авторської кераміки",
    description:
      "Потрібно зверстати адаптивний лендінг за готовим макетом у Figma та підключити форму замовлення.",
    category: "Лендінг",
    tasks: ["Адаптивна верстка", "Форма замовлення", "Анімація блоків", "Оптимізація швидкості"],
    skills: ["React", "Next.js", "CSS"],
    status: "posted",
    paymentType: "fixed",
    price: 18000,
    createdDaysAgo: 3,
    deadlineInDays: 21,
    viewsCount: 47,
    savedBy: ["executorFrontend", "both"],
    recommendedTo: ["executorFrontend"],
    proposals: [
      {
        executor: "executorFrontend",
        price: 17500,
        executionDays: 10,
        message:
          "Вітаю! Маю досвід створення подібних лендінгів, приклади додаю. Готовий почати завтра.",
        hoursAfterPublication: 3,
        isFavorite: true,
        pinnedWorks: ["Лендінг освітньої платформи", "Інтернет-магазин меблів"],
        chat: {
          messages: [
            { from: "customer", text: "Добрий день! Чи входить анімація у вартість?" },
            { from: "executor", text: "Вітаю! Так, анімація блоків уже врахована." },
            { from: "customer", text: "Чудово. А форму можна підключити до CRM?" },
          ],
          isLastMessageUnread: true,
        },
      },
      {
        executor: "executorDesigner",
        price: 20000,
        executionDays: 14,
        message: "Можу доопрацювати макет і зібрати сторінку разом із розробником.",
        hoursAfterPublication: 9,
        pinnedWorks: ["Застосунок для бронювання столиків"],
      },
      {
        executor: "both",
        price: 16000,
        executionDays: 12,
        message: "Зроблю лендінг та надійну серверну частину для обробки замовлень.",
        hoursAfterPublication: 26,
      },
    ],
  },
  {
    author: "customerCompany",
    title: "Підтримка API складського обліку",
    description:
      "Шукаємо backend-розробника на часткову зайнятість для розвитку API та оптимізації запитів.",
    category: "API та інтеграції",
    tasks: ["Розробка нових методів API", "Оптимізація SQL-запитів", "Написання тестів"],
    skills: ["Node.js", "NestJS", "PostgreSQL"],
    status: "posted",
    paymentType: "per_hour",
    price: 850,
    createdDaysAgo: 2,
    deadlineInDays: 60,
    viewsCount: 31,
    savedBy: ["both"],
    recommendedTo: ["both"],
    proposals: [
      {
        executor: "both",
        price: 820,
        executionDays: 45,
        message:
          "Працюю з NestJS і PostgreSQL понад п'ять років. Можу приділяти 20 годин на тиждень.",
        hoursAfterPublication: 5,
        pinnedWorks: ["API для служби доставки"],
      },
    ],
  },
  {
    author: "customerCompanyUnverified",
    title: "Тексти для сайту кав'ярні",
    description: "Потрібні теплі та живі тексти для головної сторінки, меню та розділу про нас.",
    category: "Тексти для сайту",
    tasks: ["Головна сторінка", "Описи 15 позицій меню", "Розділ «Про нас»"],
    skills: ["Копірайтинг", "Редагування"],
    status: "posted",
    paymentType: "fixed",
    price: 4500,
    createdDaysAgo: 1,
    deadlineInDays: 10,
    viewsCount: 8,
    recommendedTo: ["executorNew"],
    proposals: [],
  },
  {
    author: "both",
    title: "Логотип для сервісу нотаток",
    description:
      "Потрібен простий логотип для власного застосунку: знак, текстова версія та іконка.",
    category: "Логотип",
    tasks: ["Три концепції", "Фінальний логотип у SVG", "Іконка застосунку"],
    skills: ["Adobe Illustrator", "Брендинг"],
    status: "posted",
    paymentType: "fixed",
    price: 7000,
    createdDaysAgo: 4,
    deadlineInDays: 18,
    viewsCount: 22,
    savedBy: ["executorCompany"],
    proposals: [
      {
        executor: "executorCompany",
        price: 8000,
        executionDays: 9,
        message: "Підготуємо три концепції та повний набір файлів для вебу й застосунку.",
        hoursAfterPublication: 7,
        isFavorite: true,
        pinnedWorks: ["Айдентика фермерського господарства"],
      },
    ],
  },
  {
    author: "customerCompany",
    title: "Кабінет клієнта для логістичного сервісу",
    description:
      "Розробка клієнтської частини кабінету: список відправлень, фільтри, деталі та сповіщення.",
    category: "Веб-застосунок",
    tasks: ["Список відправлень із фільтрами", "Сторінка відправлення", "Сповіщення"],
    skills: ["TypeScript", "React"],
    status: "in_progress",
    paymentType: "fixed",
    price: 42000,
    createdDaysAgo: 18,
    deadlineInDays: 2,
    viewsCount: 96,
    invoiceStatus: "paid",
    proposals: [
      {
        executor: "executorFrontend",
        price: 40000,
        executionDays: 18,
        message: "Робив схожий кабінет для страхової компанії. Пропоную здавати роботу етапами.",
        hoursAfterPublication: 4,
        isAccepted: true,
        isFavorite: true,
        pinnedWorks: ["Кабінет клієнта страхової компанії"],
        chat: {
          messages: [
            { from: "customer", text: "Вітаємо! Ваша пропозиція нам підходить." },
            { from: "executor", text: "Дякую! Надішліть, будь ласка, доступ до документації API." },
            { from: "customer", text: "Доступ надали, перевірте пошту." },
            { from: "executor", text: "Отримав, починаю зі списку відправлень." },
          ],
        },
      },
      {
        executor: "both",
        price: 45000,
        executionDays: 25,
        message: "Можу взяти на себе і клієнтську частину, і потрібні зміни в API.",
        hoursAfterPublication: 11,
      },
    ],
  },
  {
    author: "customer",
    title: "Дизайн мобільного застосунку магазину",
    description:
      "Потрібен дизайн застосунку на основі сайту: каталог, картка товару, кошик і профіль.",
    category: "Мобільний застосунок",
    tasks: ["Прототип основних сценаріїв", "Дизайн 12 екранів", "Бібліотека компонентів"],
    skills: ["Figma", "Прототипування"],
    status: "in_progress",
    paymentType: "fixed",
    price: 26000,
    createdDaysAgo: 6,
    deadlineInDays: 16,
    viewsCount: 54,
    invoiceStatus: "pending",
    proposals: [
      {
        executor: "executorDesigner",
        price: 25000,
        executionDays: 20,
        message: "Почну з інтерактивного прототипу, щоб ми швидко перевірили основні сценарії.",
        hoursAfterPublication: 6,
        isAccepted: true,
        pinnedWorks: ["Застосунок для бронювання столиків"],
        chat: {
          messages: [
            { from: "executor", text: "Вітаю! Чи є у вас брендбук?" },
            { from: "customer", text: "Так, надішлю сьогодні ввечері." },
            { from: "executor", text: "Дякую! Тоді завтра покажу перші екрани." },
          ],
          isLastMessageUnread: true,
        },
      },
    ],
  },
  {
    author: "customer",
    title: "Пакування для подарункових наборів",
    description: "Дизайн коробки та листівки для святкових наборів кераміки у двох розмірах.",
    category: "Упаковка",
    tasks: ["Дизайн коробки у двох розмірах", "Листівка", "Підготовка до друку"],
    skills: ["Adobe Illustrator", "Брендинг"],
    status: "in_review",
    paymentType: "fixed",
    price: 15000,
    createdDaysAgo: 16,
    finishedDaysAgo: 1,
    deadlineInDays: 4,
    viewsCount: 63,
    invoiceStatus: "paid",
    proposals: [
      {
        executor: "executorCompany",
        price: 15500,
        executionDays: 14,
        message: "Маємо досвід роботи з крафтовим пакуванням і перевіримо макети з друкарнею.",
        hoursAfterPublication: 8,
        isAccepted: true,
        pinnedWorks: ["Пакування для крафтового чаю"],
        chat: {
          messages: [
            { from: "executor", text: "Добрий день! Надішліть, будь ласка, розміри наборів." },
            { from: "customer", text: "Малий — 20×20×10 см, великий — 30×30×12 см." },
            { from: "executor", text: "Прийнято, готуємо розгортки." },
          ],
        },
      },
    ],
  },
  {
    author: "customerCompany",
    title: "Інтернет-магазин складського обладнання",
    description:
      "Розробка клієнтської частини магазину: каталог, пошук, кошик та оформлення замовлення.",
    category: "Інтернет-магазин",
    tasks: ["Каталог і пошук", "Кошик", "Оформлення замовлення"],
    skills: ["TypeScript", "React", "Next.js"],
    status: "completed",
    paymentType: "fixed",
    price: 55000,
    createdDaysAgo: 90,
    finishedDaysAgo: 55,
    deadlineInDays: -50,
    viewsCount: 142,
    invoiceStatus: "released",
    payoutStatus: "succeeded",
    proposals: [
      {
        executor: "executorFrontend",
        price: 54000,
        executionDays: 35,
        message: "Реалізую магазин на Next.js з акцентом на швидкість і зручність оформлення.",
        hoursAfterPublication: 2,
        isAccepted: true,
        pinnedWorks: ["Інтернет-магазин меблів"],
        chat: {
          messages: [
            { from: "customer", text: "Вітаємо! Готові почати з понеділка?" },
            { from: "executor", text: "Так, план робіт уже підготував." },
          ],
        },
      },
    ],
    review: {
      mark: 5,
      qualityMark: 5,
      deadlinesMark: 5,
      communicationMark: 5,
      message: "Чудова робота: усе вчасно, код чистий, завжди на зв'язку.",
      isPublic: true,
    },
  },
  {
    author: "both",
    title: "Прототип сервісу для нотаток",
    description: "Інтерактивний прототип застосунку для нотаток із п'ятьма основними сценаріями.",
    category: "Прототипування",
    tasks: ["Карта сценаріїв", "Інтерактивний прототип"],
    skills: ["Figma", "UX-дослідження"],
    status: "completed",
    paymentType: "fixed",
    price: 12000,
    createdDaysAgo: 45,
    finishedDaysAgo: 28,
    deadlineInDays: -30,
    viewsCount: 71,
    invoiceStatus: "released",
    payoutStatus: "failed",
    proposals: [
      {
        executor: "executorDesigner",
        price: 11500,
        executionDays: 13,
        message: "Підготую прототип і проведу коротке тестування з користувачами.",
        hoursAfterPublication: 10,
        isAccepted: true,
      },
    ],
    review: {
      mark: 4,
      qualityMark: 5,
      deadlinesMark: 3,
      communicationMark: 4,
      message: "Якісний прототип, хоча роботу було здано на кілька днів пізніше.",
      isPublic: true,
    },
  },
  {
    author: "customer",
    title: "Фірмовий стиль магазину кераміки",
    description: "Розробка логотипа, палітри, типографіки та короткого брендбуку для магазину.",
    category: "Фірмовий стиль",
    tasks: ["Логотип", "Палітра й типографіка", "Брендбук"],
    skills: ["Брендинг", "Adobe Illustrator"],
    status: "completed",
    paymentType: "fixed",
    price: 30000,
    createdDaysAgo: 120,
    finishedDaysAgo: 92,
    deadlineInDays: -90,
    viewsCount: 118,
    invoiceStatus: "released",
    payoutStatus: "succeeded",
    proposals: [
      {
        executor: "executorCompany",
        price: 32000,
        executionDays: 25,
        message: "Запропонуємо дві концепції айдентики та підготуємо повний брендбук.",
        hoursAfterPublication: 5,
        isAccepted: true,
        pinnedWorks: ["Айдентика фермерського господарства"],
      },
    ],
    review: {
      mark: 5,
      qualityMark: 5,
      deadlinesMark: 4,
      communicationMark: 5,
      isPublic: false,
    },
  },
];
