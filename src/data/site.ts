// All site copy lives here, one object per language.
// Items marked PLACEHOLDER are listed in docs/PLACEHOLDERS.md.

export type Lang = 'pl' | 'en';

export const contact = {
  email: 'contact@perfind.pl',
  phoneDisplay: '+48 796 532 155',
  phoneHref: 'tel:+48796532155',
  whatsapp: 'https://wa.me/48796532155',
  facebook: 'https://www.facebook.com/profile.php?id=61581444225019',
  linkedin: 'https://www.linkedin.com/company/perfindrecruitments',
};

// Who picks up the phone: Polish-speaking clients talk to Mikołaj, English-speaking to Hasan.
export const phones = {
  hasan: { name: 'Hasan', speaks: 'en', phoneDisplay: '+48 796 532 155', phoneHref: 'tel:+48796532155', whatsapp: 'https://wa.me/48796532155' },
  mikolaj: { name: 'Mikołaj', speaks: 'pl', phoneDisplay: '+48 697 450 297', phoneHref: 'tel:+48697450297', whatsapp: 'https://wa.me/48697450297' },
} as const;
/** The phone line for a page's language (footer, thank-you page, structured data). */
export const phoneFor = (lang: 'pl' | 'en') => (lang === 'pl' ? phones.mikolaj : phones.hasan);

export const routes = {
  pl: { home: '/', thanks: '/dziekujemy/' },
  en: { home: '/en/', thanks: '/en/thank-you/' },
} as const;

export type ServiceId = 'static' | 'animated' | 'motion3d' | 'store' | 'branding' | 'webapp' | 'webmobile';
export const serviceIds: ServiceId[] = ['static', 'animated', 'motion3d', 'store', 'branding', 'webapp', 'webmobile'];
const prices: Record<ServiceId, number> = {
  static: 850, animated: 1250, motion3d: 1700, store: 3000, branding: 650, webapp: 4000, webmobile: 6000,
};
const icons: Record<ServiceId, string> = {
  static: 'website', animated: 'layers', motion3d: 'launch', store: 'shop', branding: 'design', webapp: 'code', webmobile: 'app',
};

export type Project = {
  slug: string;
  url: string;
  host: string;
  /** true when the site allows being framed by perfind.pl (see docs/LIVE-PREVIEW-SETUP.md) */
  embeddable: boolean;
  status: 'live' | 'demo' | 'app' | 'wip'; // wip: not public yet (no open/preview buttons)
  hue: string; // halo colour in the Work coverflow, taken from the site's own palette
};
export const projects: Project[] = [
  { slug: 'recruitment', url: 'https://perfind.in/', host: 'perfind.in', embeddable: true, status: 'live', hue: '#e07a3a' },
  // Hostinger's site builder only lets its own editor frame the site: opens in a new tab.
  { slug: 'mcko', url: 'https://mckowroclaw.pl/', host: 'mckowroclaw.pl', embeddable: false, status: 'live', hue: '#d9a441' },
  { slug: 'home-services', url: 'https://washing-service-production.up.railway.app/', host: 'demo · home services', embeddable: false, status: 'demo', hue: '#e8462a' },
  { slug: 'store', url: 'https://washing-service-dev.myshopify.com/', host: 'demo · online store', embeddable: false, status: 'wip', hue: '#9a4468' },
  { slug: 'wellness-studio', url: 'https://yaga-studio-production.up.railway.app/', host: 'demo · wellness studio', embeddable: true, status: 'demo', hue: '#4e9a62' },
  { slug: 'linkiac', url: 'https://linkiac.eu/', host: 'linkiac.eu', embeddable: false, status: 'app', hue: '#c6f24e' },
  { slug: 'ossqual', url: 'https://ossqual.in/', host: 'ossqual.in', embeddable: true, status: 'app', hue: '#22d3ee' },
  { slug: 'portfolio', url: 'https://hasanbhati.com/', host: 'hasanbhati.com', embeddable: true, status: 'live', hue: '#e0384a' },
];

const pl = {
  htmlLang: 'pl-PL',
  meta: {
    title: 'PerFind — strony internetowe, sklepy i aplikacje dla firm',
    description:
      'PerFind projektuje i buduje strony internetowe, sklepy online oraz aplikacje webowe i mobilne dla niezależnych firm. Strona od 850 zł netto. Poproś o wycenę.',
  },
  skip: 'Przejdź do treści',
  nav: { services: 'Usługi', work: 'Realizacje', process: 'Proces', team: 'Zespół', faq: 'FAQ', contact: 'Kontakt', menu: 'Menu', close: 'Zamknij menu', home: 'PerFind — strona główna', switchLang: 'English', switchLangLabel: 'Switch to English' },
  hero: {
    label: 'Studio stron i aplikacji · Polska',
    title: ['Napraw swoją obecność', 'w sieci — '],
    accent: 'z nami.',
    lead: 'Projektujemy, programujemy i wdrażamy — od pierwszej rozmowy, przez start, po dwa tygodnie opieki. Jeden zespół, strona od 850 zł netto.',
    cta: 'Poproś o wycenę projektu',
    secondary: 'Zobacz realizacje',
    tagline: 'We serve your tech needs, perfectly.',
  },
  value: {
    title: 'Więcej niż strona.',
    lead: 'Strona ma przynosić klientów, nie tylko dobrze wyglądać. Dlatego każdą budujemy tak, by pracowała na Twoją firmę.',
    items: [
      { icon: 'search', title: 'Łatwo Cię znaleźć', desc: 'Przygotowana pod Google: szybka, uporządkowana i z jasnym opisem oferty, który rozumieją też asystenci AI.' },
      { icon: 'clock', title: 'Zrozumiała w kilka sekund', desc: 'Co robisz, dla kogo i gdzie — jasne od pierwszego ekranu.' },
      { icon: 'chat', title: 'Prosta droga do kontaktu', desc: 'Telefon jednym dotknięciem i krótki formularz, bez zbędnych pól.' },
      { icon: 'shield', title: 'Szybka i bezpieczna', desc: 'Szybko się ładuje, działa na bezpiecznym połączeniu i dba o dane Twoich klientów.' },
      { icon: 'phone', title: 'Wygodna na telefonie', desc: 'Większość klientów szuka z telefonu. Projektujemy najpierw pod mały ekran, potem pod duży.' },
      { icon: 'star', title: 'Buduje zaufanie', desc: 'Miejsce na realizacje, opinie i ceny — to, co przekonuje klienta, zanim zadzwoni.' },
      { icon: 'key', title: 'Należy do Ciebie', desc: 'Domena, konta i dane są Twoje. Nie zostajesz przywiązany do nas.' },
      { icon: 'eye', title: 'Czytelna dla każdego', desc: 'Wyraźny kontrast, duże przyciski i obsługa z klawiatury. Z Twojej strony skorzysta więcej osób.' },
    ],
  },
  services: {
    label: 'Usługi i ceny',
    title: 'Wybierz, co ma powstać.',
    lead: 'Ceny są orientacyjne i nie zawierają VAT. Ostateczną kwotę podajemy po rozmowie o Twoich wymaganiach.',
    from: 'od',
    net: 'zł netto',
    perMonth: 'zł netto / mies.',
    ask: 'Zapytaj o ten pakiet',
    items: {
      static: { name: 'Strona statyczna', desc: 'Szybka strona-wizytówka: oferta, realizacje i kontakt. Dobra na start i dla firm usługowych.', tag: 'Strona', fit: 'Usługi lokalne, freelancerzy, nowe firmy' },
      animated: { name: 'Strona animowana', desc: 'Strona z płynnymi przejściami i animacjami, które prowadzą wzrok do najważniejszej akcji.', tag: 'Ruch', fit: 'Marki, które chcą się wyróżnić' },
      motion3d: { name: 'Strona 3D z animacją', desc: 'Interaktywne sceny 3D i efekty ruchu, dopracowane tak, by działały płynnie także na telefonie.', tag: '3D', fit: 'Premiery, studia, marki technologiczne — jak ta strona' },
      store: { name: 'Sklep internetowy', desc: 'Katalog, koszyk, płatności i dostawa. Klient znajdzie produkt i zapłaci na telefonie.', tag: 'Sklep', fit: 'Sprzedaż produktów online' },
      branding: { name: 'Branding', desc: 'Logo, kolory, typografia i zestaw plików gotowych do strony, social mediów i druku.', tag: 'Marka', fit: 'Nowe firmy i odświeżenie wizerunku' },
      webapp: { name: 'Mała aplikacja webowa', desc: 'Rezerwacje, panel klienta, wewnętrzne narzędzie — wszystko, co ma działać w przeglądarce.', tag: 'Aplikacja', fit: 'Firmy, które chcą uprościć codzienną pracę' },
      webmobile: { name: 'Aplikacja web + mobile', desc: 'Jedna usługa w przeglądarce oraz na iOS i Androidzie, ze wspólnym zapleczem.', tag: 'Web + mobile', fit: 'Usługi, z których klienci korzystają w biegu' },
    } as Record<ServiceId, { name: string; desc: string; tag: string; fit: string }>,
    fitLabel: 'Dla kogo',
    maintenanceTag: 'Po starcie',
    included: {
      title: 'W cenie każdego projektu',
      items: ['Prowadzenie projektu', 'Projekt graficzny', 'Wdrożenie na serwer', '2 tygodnie opieki po starcie (hypercare)'],
    },
    excluded: {
      title: 'Poza ceną',
      items: ['Hosting', 'Domena', 'Stała opieka techniczna'],
    },
    maintenance: {
      name: 'Opieka techniczna',
      desc: 'Aktualizacje, kopie zapasowe, monitoring i drobne zmiany treści po zakończeniu hypercare.',
      fit: 'Każdy, kto nie chce sam pilnować strony',
      price: 200,
    },
  },
  work: {
    label: 'Realizacje 2026',
    title: 'Sprawdź, jak działają.',
    lead: 'Każdy projekt możesz obejrzeć na nagraniu albo otworzyć na żywo i przeklikać samodzielnie.',
    live: 'Wypróbuj na żywo',
    open: 'Otwórz stronę',
    newTab: '(otwiera się w nowej karcie)',
    previewTitle: 'Podgląd na żywo',
    previewNote: 'To prawdziwa strona, wczytana w ramce. Jeśli nie widać treści, otwórz ją w nowej karcie.',
    closePreview: 'Zamknij podgląd',
    loading: 'Wczytywanie strony…',
    videoLabel: 'Nagranie przewijania strony',
    status: { live: 'Na żywo', demo: 'Demo · szablon', app: 'Aplikacja webowa działa', wip: 'W realizacji' } as Record<Project['status'], string>,
    items: {
      mcko: { title: 'Centrum kulturalno-oświatowe we Wrocławiu', desc: 'Dwujęzyczna strona muzułmańskiego centrum: godziny modlitw, ogłoszenia, wydarzenia dla wspólnoty i strona darowizn.', tags: ['Strona dwujęzyczna', 'Organizacja społeczna'] },
      recruitment: { title: 'Agencja rekrutacji międzynarodowej', desc: 'Strona dla pracodawców i kandydatów z interaktywną sceną 3D, osobnymi ścieżkami dla obu stron i formularzem zapytań.', tags: ['Strona 3D', 'Dwie grupy odbiorców'] },
      'home-services': { title: 'Firma usług domowych', desc: 'Pięć działów pod jednym numerem: mycie, malowanie, ogród, montaż i wynajem sprzętu — z cennikiem i płatnością online.', tags: ['Szablon', 'Płatności'] },
      store: { title: 'Sklep z wyposażeniem domu', desc: 'Sklep na Shopify z kategoriami, wyszukiwarką, ulubionymi i koszykiem — od kuchni, przez ogród, po elektronikę. Projekt w trakcie realizacji.', tags: ['Sklep internetowy', 'Shopify'] },
      'wellness-studio': { title: 'Kameralne studio masażu', desc: 'Spokojna, klimatyczna strona gabinetu z ofertą, opisem przestrzeni i zapytaniem o termin wizyty.', tags: ['Szablon', 'Usługi lokalne'] },
      linkiac: { title: 'Biblioteka linków i rekomendacji', desc: 'Landing page aplikacji do zapisywania linków z dowolnego miejsca. Aplikacja webowa działa, mobilna jest w przygotowaniu.', tags: ['SaaS', 'Web + mobile'] },
      ossqual: { title: 'Ocena jakości projektów open source', desc: 'Landing page narzędzia, które ocenia repozytoria w ośmiu wymiarach i generuje raport. Aplikacja webowa działa.', tags: ['SaaS', 'Analityka'] },
      portfolio: { title: 'Portfolio profesjonalisty', desc: 'Osobista strona z animowanym intro, sceną 3D i przeglądem doświadczeń.', tags: ['Strona 3D', 'Portfolio'] },
    } as Record<string, { title: string; desc: string; tags: string[] }>,
  },
  process: {
    label: 'Proces',
    title: 'Od rozmowy do startu — i dalej.',
    lead: 'Czas realizacji zależy od zakresu, dlatego termin ustalamy po rozmowie, a nie przed nią.',
    steps: [
      { name: 'Rozmowa', desc: 'Poznajemy Twoją firmę i ustalamy, co odwiedzający ma móc zrobić na stronie.' },
      { name: 'Demo', desc: 'Pokazujemy wstępną wersję, żeby szybko sprawdzić kierunek.' },
      { name: 'Projekt', desc: 'Projektujemy wygląd i treści każdej podstrony.' },
      { name: 'Akceptacja', desc: 'Przeglądasz projekt i zgłaszasz poprawki, zanim zaczniemy kodować.' },
      { name: 'Budowa', desc: 'Programujemy stronę lub aplikację i podłączamy potrzebne usługi.' },
      { name: 'Testy', desc: 'Sprawdzamy telefony, przeglądarki, formularze, szybkość i dostępność.' },
      { name: 'Start', desc: 'Publikujemy projekt na Twojej domenie i sprawdzamy go na żywo.' },
      { name: 'Hypercare', desc: 'Przez 2 tygodnie po starcie szybko poprawiamy wszystko, co wyjdzie w praktyce.' },
    ],
  },
  terms: {
    label: 'Zasady współpracy',
    items: [
      { title: '50% zaliczki', desc: 'Pracę zaczynamy po wpłacie połowy kwoty. Resztę rozliczamy przy oddaniu projektu.' },
      { title: 'Wszystko na Ciebie', desc: 'Domena, hosting i konta zewnętrzne (np. bramka płatności, Calendly) są zakładane na Ciebie i należą do Ciebie.' },
      { title: 'Jasny zakres', desc: 'Przed startem dostajesz listę tego, co jest w cenie, a co nie.' },
    ],
  },
  team: {
    label: 'Zespół',
    title: 'Rozmawiasz z ludźmi, którzy budują.',
    people: [
      { name: 'Hasan Bhati', role: 'Założyciel i główny programista', bio: 'Kieruje PerFind i sam programuje każdą stronę oraz aplikację — od pierwszego szkicu do wdrożenia. Każdy projekt osobiście zatwierdza, zanim trafi do sieci.', initials: 'HB', linkedin: 'https://www.linkedin.com/in/hasanbhati/', photo: '/team/hasan.webp', phoneDisplay: '+48 796 532 155', phoneHref: 'tel:+48796532155' },
      { name: 'Mikołaj Witko', role: 'Sprzedaż i opieka nad klientem', bio: 'Pomaga dobrać pakiet, przygotowuje wycenę i zostaje Twoim opiekunem przez całą współpracę.', initials: 'MW', linkedin: 'https://www.linkedin.com/in/miko%C5%82aj-witko-697227343/', photo: '/team/mikolaj.webp', phoneDisplay: '+48 697 450 297', phoneHref: 'tel:+48697450297' },
      { name: 'Kornelia Frankowska', role: 'Przedstawicielka handlowa', bio: 'Często to od niej zaczyna się współpraca z PerFind. Sprawdza, czego brakuje Twojej firmie w sieci, i umawia pierwszą rozmowę z zespołem.', initials: 'KF', linkedin: 'https://www.linkedin.com/in/korneliafrankowska13/', photo: '/team/kornelia.svg', phoneDisplay: '+48 728 379 219', phoneHref: 'tel:+48728379219' },
    ],
  },
  faq: {
    label: 'FAQ',
    more: 'Nie ma tu Twojego pytania?',
    ask: 'Zapytaj nas',
    title: 'Częste pytania',
    items: [
      { q: 'Ile kosztuje strona internetowa?', a: 'Strona statyczna kosztuje od 850 zł netto, animowana od 1250 zł netto, a strona 3D od 1700 zł netto. Dokładną kwotę podajemy po rozmowie o zakresie.' },
      { q: 'Jak długo trwa realizacja?', a: 'To zależy od zakresu projektu. Termin ustalamy po rozmowie i zapisujemy go w ofercie.' },
      { q: 'Czy hosting i domena są w cenie?', a: 'Nie. Domena i hosting są zakładane na Ciebie i należą do Ciebie. Pomożemy je wybrać i skonfigurować.' },
      { q: 'Co dzieje się po starcie strony?', a: 'Przez 2 tygodnie po starcie poprawiamy wszystko, co wyjdzie w praktyce. Potem możesz wykupić opiekę techniczną za ok. 200 zł netto miesięcznie.' },
      { q: 'Jak wygląda płatność?', a: '50% zaliczki przed rozpoczęciem pracy, reszta przy oddaniu projektu. Ceny nie zawierają VAT.' },
      { q: 'Czy zrobicie też aplikację mobilną?', a: 'Tak. Budujemy aplikacje webowe oraz aplikacje na iOS i Androida ze wspólnym zapleczem.' },
      { q: 'Czy mogę sam edytować treści?', a: 'Tak, jeśli tego potrzebujesz. Ustalimy to na rozmowie i dobierzemy rozwiązanie do edycji treści.' },
    ],
  },
  contact: {
    label: 'Kontakt',
    title: 'Opisz, czego potrzebujesz.',
    lead: 'Odpowiadamy na każde zapytanie, zwykle w ciągu jednego dnia roboczego.',
    or: 'Wolisz porozmawiać?',
    call: 'Zadzwoń',
    whatsapp: 'WhatsApp',
    inLang: { pl: 'Po polsku', en: 'Po angielsku' },
    email: 'Napisz e-mail',
    form: {
      name: 'Imię i nazwisko',
      email: 'E-mail',
      phone: 'Telefon',
      optional: '(opcjonalnie)',
      service: 'Czego potrzebujesz?',
      servicePlaceholder: 'Wybierz pakiet',
      other: 'Jeszcze nie wiem / coś innego',
      maintenance: 'Opieka techniczna',
      message: 'Opisz projekt',
      messageHint: 'Np. czym zajmuje się firma, co klient ma móc zrobić na stronie, czy masz już domenę.',
      submit: 'Wyślij zapytanie',
      sending: 'Wysyłanie…',
      required: 'wymagane',
      privacy: 'Wysyłając formularz, przekazujesz nam dane potrzebne do odpowiedzi.',
      success: 'Dziękujemy! Zapytanie dotarło. Odezwiemy się na podany adres e-mail.',
      errors: {
        name: 'Podaj imię (co najmniej 2 znaki).',
        email: 'Podaj poprawny adres e-mail, np. jan@firma.pl.',
        message: 'Opisz projekt w kilku zdaniach (co najmniej 10 znaków).',
        server: 'Nie udało się wysłać zapytania. Spróbuj ponownie albo napisz na contact@perfind.pl.',
        rate: 'Zbyt wiele prób. Odczekaj chwilę albo napisz na contact@perfind.pl.',
      },
    },
  },
  footer: {
    rights: 'Wszystkie prawa zastrzeżone.',
    follow: 'Obserwuj nas',
  },
  thanks: {
    title: 'Dziękujemy — zapytanie dotarło',
    lead: 'Odezwiemy się na podany adres e-mail, zwykle w ciągu jednego dnia roboczego. Jeśli sprawa jest pilna, zadzwoń.',
    back: 'Wróć na stronę główną',
  },
  notFound: {
    title: 'Tej strony tu nie ma',
    lead: 'Adres mógł się zmienić albo zawierać literówkę.',
    back: 'Przejdź na stronę główną',
  },
};

const en: typeof pl = {
  htmlLang: 'en-GB',
  meta: {
    title: 'PerFind — websites, online stores and apps for businesses',
    description:
      'PerFind designs and builds websites, online stores and web & mobile apps for independent businesses. Websites from 850 zł + VAT. Request a project estimate.',
  },
  skip: 'Skip to content',
  nav: { services: 'Services', work: 'Work', process: 'Process', team: 'Team', faq: 'FAQ', contact: 'Contact', menu: 'Menu', close: 'Close menu', home: 'PerFind home', switchLang: 'Polski', switchLangLabel: 'Przełącz na polski' },
  hero: {
    label: 'Web & app studio · Poland',
    title: ['Fix your internet presence,', ''],
    accent: 'with us.',
    lead: 'We design, build and launch — from the first call to launch day and two weeks of support after it. One team, websites from 850 zł + VAT.',
    cta: 'Request a project estimate',
    secondary: 'See our work',
    tagline: 'We serve your tech needs, perfectly.',
  },
  value: {
    title: 'More than a website.',
    lead: 'A website should bring you customers, not just look good. So we build every one to work for your business.',
    items: [
      { icon: 'search', title: 'Easy to find', desc: 'Built for Google: fast, well structured and with a clear description of what you offer, one AI assistants understand too.' },
      { icon: 'clock', title: 'Clear in seconds', desc: 'What you do, for whom and where, clear from the first screen.' },
      { icon: 'chat', title: 'Easy to contact you', desc: 'One tap to call and a short form with no needless fields.' },
      { icon: 'shield', title: 'Fast and secure', desc: 'Loads quickly, runs on a secure connection and looks after your customers’ data.' },
      { icon: 'phone', title: 'Made for phones', desc: 'Most customers search on a phone. We design for the small screen first, then the large one.' },
      { icon: 'star', title: 'Builds trust', desc: 'Room for your work, reviews and prices: what convinces a customer before they call.' },
      { icon: 'key', title: 'Yours to keep', desc: 'The domain, accounts and data are yours. You are never tied to us.' },
      { icon: 'eye', title: 'Easy for everyone to use', desc: 'Clear contrast, large buttons and keyboard support, so more people can use your site.' },
    ],
  },
  services: {
    label: 'Services & pricing',
    title: 'Choose what we build.',
    lead: 'Prices are approximate and exclude VAT. We confirm the final amount once we know your requirements.',
    from: 'from',
    net: 'zł + VAT',
    perMonth: 'zł + VAT / month',
    ask: 'Ask about this package',
    items: {
      static: { name: 'Static website', desc: 'A fast business website: your offer, your work and a way to get in touch. Ideal to start with.', tag: 'Website', fit: 'Local services, freelancers, new businesses' },
      animated: { name: 'Animated website', desc: 'Smooth transitions and motion that guide the eye to the action that matters most.', tag: 'Motion', fit: 'Brands that want to stand out' },
      motion3d: { name: '3D motion website', desc: 'Interactive 3D scenes and motion effects, tuned to run smoothly on phones too.', tag: '3D', fit: 'Launches, studios, tech brands — like this site' },
      store: { name: 'Online store', desc: 'Catalogue, cart, payments and delivery. Customers find a product and pay on their phone.', tag: 'Store', fit: 'Selling products online' },
      branding: { name: 'Branding', desc: 'Logo, colours, typography and a file set ready for your website, social media and print.', tag: 'Brand', fit: 'New businesses and brand refreshes' },
      webapp: { name: 'Small web app', desc: 'Bookings, a client portal, an internal tool — anything that needs to work in the browser.', tag: 'App', fit: 'Teams that want simpler day-to-day work' },
      webmobile: { name: 'Web + mobile app', desc: 'One service in the browser and on iOS and Android, with a shared backend.', tag: 'Web + mobile', fit: 'Services customers use on the go' },
    },
    fitLabel: 'Good for',
    maintenanceTag: 'After launch',
    included: {
      title: 'Included in every project',
      items: ['Project management', 'Design', 'Deployment', '2 weeks of post-launch support (hypercare)'],
    },
    excluded: {
      title: 'Not included',
      items: ['Hosting', 'Domain', 'Ongoing maintenance'],
    },
    maintenance: {
      name: 'Monthly maintenance',
      desc: 'Updates, backups, monitoring and small content changes once hypercare ends.',
      fit: 'Anyone who would rather not look after the site themselves',
      price: 200,
    },
  },
  work: {
    label: 'Work 2026',
    title: 'See how they work.',
    lead: 'Watch a recording of each project, or open it live and click through it yourself.',
    live: 'Try it live',
    open: 'Open website',
    newTab: '(opens in a new tab)',
    previewTitle: 'Live preview',
    previewNote: 'This is the real website, loaded in a frame. If nothing appears, open it in a new tab.',
    closePreview: 'Close preview',
    loading: 'Loading website…',
    videoLabel: 'Scroll-through recording of the website',
    status: { live: 'Live', demo: 'Demo · template', app: 'Web app live', wip: 'In progress' },
    items: {
      mcko: { title: 'Cultural and educational centre in Wrocław', desc: 'A bilingual site for a Muslim community centre: prayer times, announcements, community events and a donations page.', tags: ['Bilingual website', 'Community organisation'] },
      recruitment: { title: 'International recruitment agency', desc: 'A site for employers and candidates with an interactive 3D scene, separate paths for each audience and an enquiry form.', tags: ['3D website', 'Two audiences'] },
      'home-services': { title: 'Home services company', desc: 'Five departments under one number — cleaning, painting, gardening, fitting and equipment hire — with pricing and online payment.', tags: ['Template', 'Payments'] },
      store: { title: 'Home goods online store', desc: 'A Shopify store with categories, search, favourites and a cart — from the kitchen to the garden and electronics. Work in progress.', tags: ['Online store', 'Shopify'] },
      'wellness-studio': { title: 'Boutique massage studio', desc: 'A calm, atmospheric site for a treatment room, with services, the space and a booking enquiry.', tags: ['Template', 'Local services'] },
      linkiac: { title: 'Link library & recommendations', desc: 'Landing page for an app that saves links from anywhere. The web app is live; the mobile app is in progress.', tags: ['SaaS', 'Web + mobile'] },
      ossqual: { title: 'Open-source quality scoring', desc: 'Landing page for a tool that scores repositories across eight dimensions and produces a report. The web app is live.', tags: ['SaaS', 'Analytics'] },
      portfolio: { title: 'Professional portfolio', desc: 'A personal site with an animated intro, a 3D scene and an overview of experience.', tags: ['3D website', 'Portfolio'] },
    },
  },
  process: {
    label: 'Process',
    title: 'From first call to launch — and beyond.',
    lead: 'Timelines depend on scope, so we agree the schedule after we talk, not before.',
    steps: [
      { name: 'Discovery call', desc: 'We learn about your business and agree what a visitor should be able to do.' },
      { name: 'Demo', desc: 'We show an early version so we can confirm the direction quickly.' },
      { name: 'Design', desc: 'We design the look and content of every page.' },
      { name: 'Review', desc: 'You review the design and request changes before we write code.' },
      { name: 'Build', desc: 'We develop the site or app and connect the services it needs.' },
      { name: 'QA', desc: 'We test phones, browsers, forms, speed and accessibility.' },
      { name: 'Launch', desc: 'We publish on your domain and check everything live.' },
      { name: 'Hypercare', desc: 'For 2 weeks after launch we quickly fix anything real use uncovers.' },
    ],
  },
  terms: {
    label: 'How we work',
    items: [
      { title: '50% deposit', desc: 'Work starts once half the fee is paid. The rest is due at handover.' },
      { title: 'You own it all', desc: 'Your domain, hosting and third-party accounts (e.g. payment gateway, Calendly) are set up in your name.' },
      { title: 'Clear scope', desc: 'Before we start you get a list of what is and isn’t included.' },
    ],
  },
  team: {
    label: 'Team',
    title: 'You talk to the people who build it.',
    people: [
      { name: 'Hasan Bhati', role: 'Founder & Lead Developer', bio: 'Runs PerFind and builds every website and app himself — from the first sketch to launch. He signs off every project personally before it goes live.', initials: 'HB', linkedin: 'https://www.linkedin.com/in/hasanbhati/', photo: '/team/hasan.webp', phoneDisplay: '+48 796 532 155', phoneHref: 'tel:+48796532155' },
      { name: 'Mikołaj Witko', role: 'Sales & Account Manager', bio: 'Helps you choose a package, prepares your estimate and stays your contact for as long as we work together.', initials: 'MW', linkedin: 'https://www.linkedin.com/in/miko%C5%82aj-witko-697227343/', photo: '/team/mikolaj.webp', phoneDisplay: '+48 697 450 297', phoneHref: 'tel:+48697450297' },
      { name: 'Kornelia Frankowska', role: 'Sales Representative', bio: 'Often the first person you hear from at PerFind. She looks at where your business is missing out online and sets up your first call with the team.', initials: 'KF', linkedin: 'https://www.linkedin.com/in/korneliafrankowska13/', photo: '/team/kornelia.svg', phoneDisplay: '+48 728 379 219', phoneHref: 'tel:+48728379219' },
    ],
  },
  faq: {
    label: 'FAQ',
    more: 'Didn’t find your question?',
    ask: 'Ask us',
    title: 'Common questions',
    items: [
      { q: 'How much does a website cost?', a: 'A static website starts at 850 zł + VAT, an animated one at 1250 zł + VAT and a 3D motion website at 1700 zł + VAT. We confirm the exact price once we know the scope.' },
      { q: 'How long does a project take?', a: 'It depends on the scope. We agree the timeline after our call and put it in the proposal.' },
      { q: 'Are hosting and the domain included?', a: 'No. Your domain and hosting are registered in your name and belong to you. We help you choose and set them up.' },
      { q: 'What happens after launch?', a: 'For 2 weeks after launch we fix anything real use uncovers. After that you can add monthly maintenance for about 200 zł + VAT.' },
      { q: 'How does payment work?', a: 'A 50% deposit before work starts and the rest at handover. Prices exclude VAT.' },
      { q: 'Do you build mobile apps too?', a: 'Yes. We build web apps and iOS and Android apps with a shared backend.' },
      { q: 'Can I edit the content myself?', a: 'Yes, if you need to. We’ll discuss it on the call and pick the right way to edit content.' },
    ],
  },
  contact: {
    label: 'Contact',
    title: 'Tell us what you need.',
    lead: 'We reply to every enquiry, usually within one working day.',
    or: 'Prefer to talk?',
    call: 'Call',
    whatsapp: 'WhatsApp',
    inLang: { pl: 'In Polish', en: 'In English' },
    email: 'Send an email',
    form: {
      name: 'Full name',
      email: 'Email',
      phone: 'Phone',
      optional: '(optional)',
      service: 'What do you need?',
      servicePlaceholder: 'Choose a package',
      other: 'Not sure yet / something else',
      maintenance: 'Monthly maintenance',
      message: 'Describe your project',
      messageHint: 'For example: what your business does, what customers should be able to do, whether you already have a domain.',
      submit: 'Send enquiry',
      sending: 'Sending…',
      required: 'required',
      privacy: 'By sending this form you share the details we need to reply.',
      success: 'Thank you! Your enquiry arrived. We’ll reply to the email address you gave.',
      errors: {
        name: 'Enter your name (at least 2 characters).',
        email: 'Enter a valid email address, e.g. jane@company.com.',
        message: 'Describe your project in a few sentences (at least 10 characters).',
        server: 'We couldn’t send your enquiry. Try again or email contact@perfind.pl.',
        rate: 'Too many attempts. Wait a moment or email contact@perfind.pl.',
      },
    },
  },
  footer: {
    rights: 'All rights reserved.',
    follow: 'Follow us',
  },
  thanks: {
    title: 'Thank you — your enquiry arrived',
    lead: 'We’ll reply to the email address you gave, usually within one working day. If it’s urgent, give us a call.',
    back: 'Back to the home page',
  },
  notFound: {
    title: 'This page isn’t here',
    lead: 'The address may have changed or contain a typo.',
    back: 'Go to the home page',
  },
};

export const t = { pl, en };
export const priceOf = (id: ServiceId) => prices[id];
export const iconOf = (id: ServiceId) => icons[id];
export const altLang = (l: Lang): Lang => (l === 'pl' ? 'en' : 'pl');
