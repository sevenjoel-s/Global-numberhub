import type { CurrencyCode, LanguageCode } from '../types/hub';

export const CURRENCY_RATES: Record<CurrencyCode, { symbol: string; rate: number }> = {
  USD: { symbol: '$', rate: 1 },
  EUR: { symbol: '€', rate: 0.92 },
  GBP: { symbol: '£', rate: 0.79 },
  ETB: { symbol: 'Br ', rate: 124.5 },
  AED: { symbol: 'AED ', rate: 3.67 },
  CAD: { symbol: 'C$', rate: 1.39 },
  JPY: { symbol: '¥', rate: 152 },
};

export function formatCurrency(amountUsd: number, currency: CurrencyCode): string {
  const cfg = CURRENCY_RATES[currency] || CURRENCY_RATES.USD;
  const converted = amountUsd * cfg.rate;
  const decimals = currency === 'JPY' ? 0 : 2;
  return `${cfg.symbol}${converted.toFixed(decimals)}`;
}

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    dir: 'ltr' | 'rtl';
    tagline: string;
    heroHeadline: string;
    heroSubtitle: string;
    browseNumbers: string;
    explorePricing: string;
    createAccount: string;
    navMarketplace: string;
    navCountries: string;
    navPricing: string;
    navBusiness: string;
    navDevelopers: string;
    getStarted: string;
    dashboard: string;
    searchCountryPlaceholder: string;
    popularCountriesTitle: string;
    howItWorksTitle: string;
  }
> = {
  en: {
    dir: 'ltr',
    tagline: 'Connect Globally with Virtual Phone Numbers.',
    heroHeadline: 'BUY VIRTUAL PHONE NUMBERS FROM AROUND THE WORLD',
    heroSubtitle: 'Discover, purchase, and manage international virtual phone numbers through trusted telecommunications providers.',
    browseNumbers: 'Browse Numbers',
    explorePricing: 'Explore Pricing',
    createAccount: 'Create Free Account',
    navMarketplace: 'Marketplace',
    navCountries: 'Countries',
    navPricing: 'Pricing',
    navBusiness: 'Business',
    navDevelopers: 'Developers',
    getStarted: 'Get Started',
    dashboard: 'Dashboard',
    searchCountryPlaceholder: 'Search country by name or dialing code...',
    popularCountriesTitle: 'Global Country Coverage',
    howItWorksTitle: 'How Global Number Hub Works',
  },
  am: {
    dir: 'ltr',
    tagline: 'በዓለም አቀፍ ደረጃ በቨርቹዋል ስልክ ቁጥሮች ይገናኙ።',
    heroHeadline: 'ከዓለም ዙሪያ ቨርቹዋል ስልክ ቁጥሮችን ይግዙ',
    heroSubtitle: 'በታመኑ የቴሌኮም አቅራቢዎች በኩል ዓለም አቀፍ ቨርቹዋል ስልክ ቁጥሮችን ያግኙ፣ ይግዙ እና ያስተዳድሩ።',
    browseNumbers: 'ቁጥሮችን ይመልከቱ',
    explorePricing: 'ዋጋዎችን ይመልከቱ',
    createAccount: 'ነፃ መለያ ይክፈቱ',
    navMarketplace: 'ገበያ',
    navCountries: 'ሀገራት',
    navPricing: 'ዋጋ',
    navBusiness: 'ንግድ',
    navDevelopers: 'ገንቢዎች',
    getStarted: 'ይጀምሩ',
    dashboard: 'ዳሽቦርድ',
    searchCountryPlaceholder: 'ሀገርን በስም ወይም በመደወያ ኮድ ይፈልጉ...',
    popularCountriesTitle: 'ዓለም አቀፍ የሀገራት ሽፋን',
    howItWorksTitle: 'ግሎባል ነምበር ሀብ እንዴት ይሰራል',
  },
  ar: {
    dir: 'rtl',
    tagline: 'تواصل عالمياً عبر أرقام الهواتف الافتراضية.',
    heroHeadline: 'اشترِ أرقام هواتف افتراضية من جميع أنحاء العالم',
    heroSubtitle: 'اكتشف واشترِ وأدر أرقام الهواتف الافتراضية الدولية عبر مزودي اتصالات موثوقين.',
    browseNumbers: 'تصفح الأرقام',
    explorePricing: 'استكشف الأسعار',
    createAccount: 'إنشاء حساب مجاني',
    navMarketplace: 'السوق',
    navCountries: 'الدول',
    navPricing: 'الأسعار',
    navBusiness: 'الأعمال',
    navDevelopers: 'المطورون',
    getStarted: 'ابدأ الآن',
    dashboard: 'لوحة التحكم',
    searchCountryPlaceholder: 'ابحث عن الدولة بالاسم أو رمز الاتصال...',
    popularCountriesTitle: 'التغطية العالمية للدول',
    howItWorksTitle: 'كيف تعمل منصة Global Number Hub',
  },
  fr: {
    dir: 'ltr',
    tagline: 'Connectez-vous mondialement avec des numéros virtuels.',
    heroHeadline: 'ACHETEZ DES NUMÉROS DE TÉLÉPHONE VIRTUELS DANS LE MONDE',
    heroSubtitle: 'Découvrez, achetez et gérez des numéros virtuels internationaux via des opérateurs télécoms agréés.',
    browseNumbers: 'Parcourir les numéros',
    explorePricing: 'Voir les tarifs',
    createAccount: 'Créer un compte gratuit',
    navMarketplace: 'Catalogue',
    navCountries: 'Pays',
    navPricing: 'Tarifs',
    navBusiness: 'Entreprise',
    navDevelopers: 'Développeurs',
    getStarted: 'Commencer',
    dashboard: 'Tableau de bord',
    searchCountryPlaceholder: 'Rechercher un pays ou un indicatif...',
    popularCountriesTitle: 'Couverture internationale',
    howItWorksTitle: 'Comment fonctionne Global Number Hub',
  },
  es: {
    dir: 'ltr',
    tagline: 'Conéctate globalmente con números telefónicos virtuales.',
    heroHeadline: 'COMPRA NÚMEROS DE TELÉFONO VIRTUALES EN TODO EL MUNDO',
    heroSubtitle: 'Descubre, compra y administra números virtuales internacionales mediante operadores autorizados.',
    browseNumbers: 'Explorar números',
    explorePricing: 'Ver precios',
    createAccount: 'Crear cuenta gratis',
    navMarketplace: 'Mercado',
    navCountries: 'Países',
    navPricing: 'Precios',
    navBusiness: 'Empresas',
    navDevelopers: 'Desarrolladores',
    getStarted: 'Comenzar',
    dashboard: 'Panel',
    searchCountryPlaceholder: 'Buscar país por nombre o código...',
    popularCountriesTitle: 'Cobertura internacional',
    howItWorksTitle: 'Cómo funciona Global Number Hub',
  },
};
