import type { Role } from "../../schemas/index.js";

export interface PortfolioWorkSeed {
  title: string;
  category: string;
  link?: string;
  isFavorite?: boolean;
  isVerified?: boolean;
}

interface ExecutorSeed {
  rate: number | null;
  specialization: string | null;
  categories: string[];
  skills: string[];
  isVerified?: boolean;
  cardLast4?: string;
  portfolio?: PortfolioWorkSeed[];
}

interface AccountSeedBase {
  email: string;
  defaultRole: Role;
  registeredDaysAgo: number;
  isEmailVerified: boolean;
  city?: string;
  description?: string;
  phone?: string;
  telegram?: string;
  website?: string;
  customer?: { isVerified: boolean };
  executor?: ExecutorSeed;
}

interface HumanSeed extends AccountSeedBase {
  type: "human";
  firstName: string;
  lastName: string;
}

interface LegalEntitySeed extends AccountSeedBase {
  type: "legal_entity";
  name: string;
  isVerified: boolean;
}

export type AccountSeed = HumanSeed | LegalEntitySeed;

const accountSeeds = {
  customer: {
    type: "human",
    email: "customer@maysterna.test",
    firstName: "Олена",
    lastName: "Коваленко",
    defaultRole: "customer",
    registeredDaysAgo: 180,
    isEmailVerified: true,
    city: "Київ",
    description: "Власниця онлайн-магазину кераміки. Шукаю надійних фахівців для розвитку бренду.",
    phone: "+380000000001",
    telegram: "@dev_customer",
    customer: { isVerified: true },
  },
  customerCompany: {
    type: "legal_entity",
    email: "customer.company@maysterna.test",
    name: "ТОВ «Технова Демо»",
    isVerified: true,
    defaultRole: "customer",
    registeredDaysAgo: 240,
    isEmailVerified: true,
    city: "Львів",
    description: "Продуктова компанія. Розробляємо сервіси для логістики та складського обліку.",
    phone: "+380000000002",
    website: "https://technova.example.com",
    customer: { isVerified: true },
  },
  customerCompanyUnverified: {
    type: "legal_entity",
    email: "customer.unverified@maysterna.test",
    name: "Кав'ярня «Зелене зерно»",
    isVerified: false,
    defaultRole: "customer",
    registeredDaysAgo: 20,
    isEmailVerified: true,
    city: "Одеса",
    customer: { isVerified: false },
  },
  executorFrontend: {
    type: "human",
    email: "executor.frontend@maysterna.test",
    firstName: "Андрій",
    lastName: "Мельник",
    defaultRole: "executor",
    registeredDaysAgo: 200,
    isEmailVerified: true,
    city: "Харків",
    description:
      "Frontend-розробник із шестирічним досвідом. Створюю швидкі та доступні інтерфейси.",
    phone: "+380000000004",
    telegram: "@dev_frontend",
    website: "https://frontend.example.com",
    executor: {
      rate: 700,
      specialization: "Frontend-розробка",
      categories: ["Лендінг", "Інтернет-магазин", "Веб-застосунок", "Верстка за макетом"],
      skills: ["TypeScript", "React", "Next.js", "HTML", "CSS"],
      isVerified: true,
      cardLast4: "4242",
      portfolio: [
        {
          title: "Інтернет-магазин меблів",
          category: "Інтернет-магазин",
          link: "https://furniture.example.com",
          isFavorite: true,
          isVerified: true,
        },
        {
          title: "Лендінг освітньої платформи",
          category: "Лендінг",
          link: "https://education.example.com",
        },
        { title: "Кабінет клієнта страхової компанії", category: "Веб-застосунок" },
      ],
    },
  },
  executorDesigner: {
    type: "human",
    email: "executor.designer@maysterna.test",
    firstName: "Марія",
    lastName: "Шевчук",
    defaultRole: "executor",
    registeredDaysAgo: 150,
    isEmailVerified: true,
    city: "Івано-Франківськ",
    description: "UI/UX дизайнерка. Від дослідження користувачів до готової дизайн-системи.",
    telegram: "@dev_designer",
    executor: {
      rate: 600,
      specialization: "UI/UX дизайн",
      categories: ["Мобільний застосунок", "Лендінг", "Дизайн-система", "Прототипування"],
      skills: ["Figma", "Прототипування", "UX-дослідження", "Дизайн-системи"],
      isVerified: true,
      cardLast4: "0000",
      portfolio: [
        {
          title: "Застосунок для бронювання столиків",
          category: "Мобільний застосунок",
          link: "https://booking.example.com",
          isFavorite: true,
        },
        { title: "Дизайн-система для фінтех-стартапу", category: "Дизайн-система" },
      ],
    },
  },
  executorCompany: {
    type: "legal_entity",
    email: "executor.company@maysterna.test",
    name: "Студія «Піксель Демо»",
    isVerified: true,
    defaultRole: "executor",
    registeredDaysAgo: 220,
    isEmailVerified: true,
    city: "Дніпро",
    description: "Студія графічного дизайну: айдентика, пакування та поліграфія.",
    phone: "+380000000006",
    website: "https://pixel.example.com",
    executor: {
      rate: 950,
      specialization: "Графічний дизайн",
      categories: ["Логотип", "Фірмовий стиль", "Упаковка", "Поліграфія"],
      skills: ["Adobe Illustrator", "Adobe Photoshop", "Брендинг", "Figma"],
      isVerified: true,
      cardLast4: "1881",
      portfolio: [
        {
          title: "Айдентика фермерського господарства",
          category: "Фірмовий стиль",
          link: "https://farm.example.com",
          isFavorite: true,
          isVerified: true,
        },
        { title: "Пакування для крафтового чаю", category: "Упаковка" },
      ],
    },
  },
  executorNew: {
    type: "human",
    email: "executor.new@maysterna.test",
    firstName: "Ірина",
    lastName: "Бондар",
    defaultRole: "executor",
    registeredDaysAgo: 12,
    isEmailVerified: true,
    city: "Полтава",
    description: "Копірайтерка. Пишу тексти для сайтів, блогів і соціальних мереж.",
    executor: {
      rate: 300,
      specialization: "Копірайтинг",
      categories: ["Тексти для сайту", "Статті та блог", "SEO-тексти"],
      skills: ["Копірайтинг", "SEO", "Редагування"],
    },
  },
  executorIncomplete: {
    type: "human",
    email: "executor.incomplete@maysterna.test",
    firstName: "Тарас",
    lastName: "Гнатюк",
    defaultRole: "executor",
    registeredDaysAgo: 5,
    isEmailVerified: true,
    executor: { rate: null, specialization: null, categories: [], skills: [] },
  },
  both: {
    type: "human",
    email: "both@maysterna.test",
    firstName: "Дмитро",
    lastName: "Савченко",
    defaultRole: "executor",
    registeredDaysAgo: 170,
    isEmailVerified: true,
    city: "Вінниця",
    description: "Backend-розробник. Іноді сам замовляю дизайн і тексти для власних проєктів.",
    telegram: "@dev_both",
    customer: { isVerified: false },
    executor: {
      rate: 800,
      specialization: "Backend-розробка",
      categories: ["Веб-застосунок", "API та інтеграції", "Бази даних"],
      skills: ["Node.js", "TypeScript", "NestJS", "PostgreSQL", "Redis"],
      isVerified: true,
      cardLast4: "5556",
      portfolio: [
        {
          title: "API для служби доставки",
          category: "API та інтеграції",
          link: "https://delivery.example.com",
        },
      ],
    },
  },
  unverified: {
    type: "human",
    email: "unverified@maysterna.test",
    firstName: "Софія",
    lastName: "Лисенко",
    defaultRole: "customer",
    registeredDaysAgo: 1,
    isEmailVerified: false,
  },
} satisfies Record<string, AccountSeed>;

export type AccountKey = keyof typeof accountSeeds;

export const ACCOUNT_SEEDS: Record<AccountKey, AccountSeed> = accountSeeds;
