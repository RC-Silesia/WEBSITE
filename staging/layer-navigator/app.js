const STORAGE_KEYS = {
  adaptiveStats: "rcs.layerNavigator.adaptive.stats",
  adaptiveSettings: "rcs.layerNavigator.adaptive.settings",
  dismissedSuggestions: "rcs.layerNavigator.adaptive.dismissedSuggestions",
  analyticsSettings: "rcs.layerNavigator.analytics.settings",
  analyticsAggregate: "rcs.layerNavigator.analytics.aggregate",
  analyticsSessionId: "rcs.layerNavigator.analytics.sessionId",
  demographicSettings: "rcs.layerNavigator.demographicUx.settings"
};

const MIN_INTERACTIONS_FOR_ADAPTIVE_BEHAVIOR = 5;
const MIN_INTERACTIONS_FOR_EDUCATIONAL_SUGGESTIONS = 3;
const MAX_POSITION_SHIFT = 3;
const MAX_EDUCATIONAL_SUGGESTIONS = 3;
const MIN_EVENTS_BEFORE_ANONYMOUS_REPORT = 20;
const MIN_GROUP_SIZE_FOR_DEMOGRAPHIC_REPORTING = 20;
const DEMOGRAPHIC_UX_SETTINGS_RECONFIRM_DAYS = 180;

const ALLOWED_UX_EVENT_TYPES = new Set([
  "node_view",
  "node_open",
  "tile_expand",
  "map_open",
  "map_close",
  "back_used",
  "home_used",
  "higher_used",
  "panel_used",
  "suggestion_shown",
  "suggestion_opened",
  "suggestion_dismissed",
  "rag_mock_action",
  "search_used",
  "dead_end_detected"
]);

const DEFAULT_ADAPTIVE_SETTINGS = {
  enabled: true,
  educationalSuggestionsEnabled: true,
  showFrequentSection: true,
  autoExpandFrequent: true,
  autoSortTiles: true,
  mode: "adaptive",
  lastUpdatedAt: Date.now()
};

const DEFAULT_ANALYTICS_SETTINGS = {
  enabled: false,
  lastUpdatedAt: Date.now()
};

const DEFAULT_DEMOGRAPHIC_UX_SETTINGS = {
  enabled: false,
  ageCohort: "prefer_not_to_say",
  genderCohort: "prefer_not_to_say"
};

const SOURCE_AUTHORITY_LABELS = {
  "primary-law": "przepis prawa",
  "official-government": "źródło urzędowe",
  "official-program": "program publiczny",
  "sector-expert": "poradnik ekspercki",
  "portal-index": "spis ogłoszeń w portalu",
  "sector-portal": "przegląd tematów sektora",
  "organization-internal": "dokument klubu",
  "editorial-context": "tekst redakcyjny"
};

const LICENSE_MODE_LABELS = {
  "full-text-allowed": "można przechowywać cały tekst",
  "tdm-allowed": "autor zgadza się na analizę automatyczną",
  "tdm-reserved": "autor zastrzegł analizę automatyczną",
  "permission-required": "wymaga zgody autora",
  "metadata-only": "tylko opis i link",
  unknown: "warunki do sprawdzenia"
};

const SOURCE_ROLE_LABELS = {
  "domain-map": "przegląd tematów",
  "expert-context": "wyjaśnienie eksperta",
  "legal-basis": "podstawa prawna",
  "official-procedure": "procedura urzędowa",
  context: "tło sprawy",
  "primary-evidence": "podstawa formalna",
  procedure: "procedura",
  "funding-index": "spis naborów",
  "event-index": "spis wydarzeń",
  "program-source": "źródło programu",
  "internal-record": "dokument wewnętrzny klubu",
  "internal-evidence": "potwierdzenie w dokumentach klubu"
};

const CONFIDENCE_LABELS = {
  low: "niska",
  medium: "średnia",
  high: "wysoka"
};

const SOURCE_GROUP_LABELS = {
  expert: "Poradniki eksperckie",
  official: "Źródła urzędowe",
  law: "Przepisy prawa",
  internal: "Dokumenty klubu",
  verify: "Źródła do sprawdzenia"
};

const RAG_QUERY_MODE_LABELS = {
  orientation: "ogólna orientacja",
  "expert-explanation": "wyjaśnienie eksperta",
  "legal-obligation": "obowiązek prawny",
  workflow: "plan działania",
  funding: "dofinansowanie",
  "internal-document": "dokument klubu",
  "risk-review": "ocena ryzyka"
};

const RAG_ACTION_LABELS = {
  checklist: "Utwórz checklistę",
  workflow: "Zaproponuj plan działania",
  documents: "Sprawdź wymagane dokumenty",
  risk: "Oceń ryzyka",
  proof: "Utwórz dowód wykonania"
};

const ngosDomainTopics = [
  {
    id: "start-organizacji",
    label: "Start organizacji",
    description: "Założenie, pierwszy model działania i podstawowe decyzje formalne.",
    layerNodeId: "about",
    tags: ["start", "stowarzyszenie", "fundacja"],
    sourcePackIds: ["source-pack-start-organizacji"],
    workflowTemplateIds: ["start-organization-workflow"]
  },
  {
    id: "statut",
    label: "Statut",
    description: "Statut, regulaminy i podstawowe dokumenty organizacji.",
    layerNodeId: "documents-policies",
    tags: ["dokumenty", "uchwały", "KRS"],
    sourcePackIds: ["source-pack-statut"],
    workflowTemplateIds: ["statute-review-workflow"]
  },
  {
    id: "czlonkostwo",
    label: "Członkostwo",
    description: "Dołączenie, prawa, obowiązki i komunikacja z członkami.",
    layerNodeId: "membership",
    tags: ["członkowie", "walne", "onboarding"],
    sourcePackIds: ["source-pack-czlonkostwo"],
    workflowTemplateIds: ["membership-onboarding-workflow"]
  },
  {
    id: "fundusze",
    label: "Fundusze",
    description: "Nabory, programy dotacyjne i przygotowanie wniosku.",
    layerNodeId: "projects",
    tags: ["granty", "projekty", "NIW"],
    sourcePackIds: ["source-pack-fundusze"],
    workflowTemplateIds: ["grant-application-workflow"]
  },
  {
    id: "cit8",
    label: "CIT-8",
    description: "Roczny obowiązek podatkowy organizacji.",
    layerNodeId: "formal-reports",
    tags: ["podatki", "termin", "deklaracja"],
    sourcePackIds: ["source-pack-cit8"],
    workflowTemplateIds: ["cit8-annual-workflow"]
  },
  {
    id: "sprawozdanie-finansowe",
    label: "Sprawozdanie finansowe",
    description: "Bilans, rachunek wyników, informacja dodatkowa i ślad wysyłki.",
    layerNodeId: "formal-reports",
    tags: ["księgowość", "sprawozdanie", "zatwierdzenie"],
    sourcePackIds: ["source-pack-sprawozdanie-finansowe"],
    workflowTemplateIds: ["annual-reporting-workflow"]
  },
  {
    id: "ochrona-danych",
    label: "Ochrona danych",
    description: "Prywatność, minimalizacja danych i retencja dokumentów.",
    layerNodeId: "privacy-policy",
    tags: ["RODO", "retencja", "privacy"],
    sourcePackIds: ["source-pack-privacy", "source-pack-retencja"],
    workflowTemplateIds: ["privacy-notice-review-workflow"]
  }
];

const knowledgeSources = [
  {
    id: "ngo-poradnik-obowiazki",
    title: "Obowiązki NGO, sprawozdanie, statut",
    publisher: "ngo.pl",
    url: "https://poradnik.ngo.pl/obowiazki-ngo-sprawozdanie-statut",
    sourceType: "sector-portal",
    sourceRole: "domain-map",
    licenseStatus: "metadata-only",
    topicIds: ["obowiazki-ngo", "sprawozdania", "statut", "sprawozdanie-finansowe"],
    language: "pl",
    retrievedAt: "2026-06-18",
    stalenessPolicyDays: 90,
    canStoreFullText: false,
    canEmbed: false,
    canQuote: false
  },
  {
    id: "ngo-poradnik-start",
    title: "Zakładanie organizacji - poradnik sektorowy",
    publisher: "ngo.pl",
    url: "https://poradnik.ngo.pl/jak-zalozyc-stowarzyszenie",
    sourceType: "sector-portal",
    sourceRole: "domain-map",
    licenseStatus: "metadata-only",
    topicIds: ["start-organizacji", "statut", "czlonkostwo"],
    language: "pl",
    retrievedAt: "2026-06-18",
    stalenessPolicyDays: 90,
    canStoreFullText: false,
    canEmbed: false,
    canQuote: false
  },
  {
    id: "ngo-fundusze-aktualne",
    title: "Fundusze ngo.pl - aktualne nabory",
    publisher: "ngo.pl",
    url: "https://fundusze.ngo.pl/aktualne",
    sourceType: "sector-portal",
    sourceRole: "funding-index",
    licenseStatus: "metadata-only",
    topicIds: ["fundusze", "wniosek-grantowy", "projekty"],
    language: "pl",
    retrievedAt: "2026-06-18",
    stalenessPolicyDays: 7,
    canStoreFullText: false,
    canEmbed: false,
    canQuote: false
  },
  {
    id: "isap-prawo-o-stowarzyszeniach",
    title: "Prawo o stowarzyszeniach",
    publisher: "ISAP",
    url: "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU19890200104",
    sourceType: "primary-law",
    sourceRole: "primary-evidence",
    licenseStatus: "open",
    topicIds: ["start-organizacji", "statut", "czlonkostwo", "zarzad-i-walne", "uchwaly"],
    language: "pl",
    retrievedAt: "2026-06-18",
    stalenessPolicyDays: 30,
    canStoreFullText: true,
    canEmbed: true,
    canQuote: true
  },
  {
    id: "isap-ustawa-rachunkowosc",
    title: "Ustawa o rachunkowości",
    publisher: "ISAP",
    url: "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU19941210591",
    sourceType: "primary-law",
    sourceRole: "primary-evidence",
    licenseStatus: "open",
    topicIds: ["sprawozdanie-finansowe", "ksiegowosc", "retencja-dokumentow"],
    language: "pl",
    retrievedAt: "2026-06-18",
    stalenessPolicyDays: 30,
    canStoreFullText: true,
    canEmbed: true,
    canQuote: true
  },
  {
    id: "podatki-cit-formularze",
    title: "CIT - formularze i obowiązki podatkowe",
    publisher: "podatki.gov.pl",
    url: "https://www.podatki.gov.pl/podatki-firmowe/cit/formularze/",
    sourceType: "official-government",
    sourceRole: "procedure",
    licenseStatus: "open",
    topicIds: ["cit8", "ksiegowosc"],
    language: "pl",
    retrievedAt: "2026-06-18",
    stalenessPolicyDays: 30,
    canStoreFullText: true,
    canEmbed: true,
    canQuote: true
  },
  {
    id: "prs-krs-portal",
    title: "Portal Rejestrów Sądowych",
    publisher: "Ministerstwo Sprawiedliwości",
    url: "https://prs.ms.gov.pl/",
    sourceType: "official-government",
    sourceRole: "procedure",
    licenseStatus: "open",
    topicIds: ["krs-zmiany-formalne", "statut", "zarzad-i-walne"],
    language: "pl",
    retrievedAt: "2026-06-18",
    stalenessPolicyDays: 30,
    canStoreFullText: false,
    canEmbed: false,
    canQuote: false
  },
  {
    id: "niw-nowefio",
    title: "Program NOWEFIO",
    publisher: "Narodowy Instytut Wolności",
    url: "https://niw.gov.pl/nasze-programy/nowefio/",
    sourceType: "official-program",
    sourceRole: "program-source",
    licenseStatus: "open",
    topicIds: ["fundusze", "wniosek-grantowy", "projekty"],
    language: "pl",
    retrievedAt: "2026-06-18",
    stalenessPolicyDays: 30,
    canStoreFullText: true,
    canEmbed: true,
    canQuote: true
  },
  {
    id: "uodo-rodo-guidance",
    title: "Ochrona danych osobowych - materiały UODO",
    publisher: "UODO",
    url: "https://uodo.gov.pl/",
    sourceType: "official-government",
    sourceRole: "procedure",
    licenseStatus: "open",
    topicIds: ["ochrona-danych", "retencja-dokumentow"],
    language: "pl",
    retrievedAt: "2026-06-18",
    stalenessPolicyDays: 60,
    canStoreFullText: false,
    canEmbed: false,
    canQuote: false
  },
  {
    id: "rc-silesia-internal-docs",
    title: "RC Silesia - dokumenty wewnętrzne",
    publisher: "RC Silesia",
    url: "",
    sourceType: "organization-internal",
    sourceRole: "internal-record",
    licenseStatus: "internal",
    topicIds: ["statut", "czlonkostwo", "projekty", "formal-data", "partnerstwa"],
    language: "pl",
    retrievedAt: "2026-06-18",
    stalenessPolicyDays: 180,
    canStoreFullText: false,
    canEmbed: false,
    canQuote: false
  }
];

const sourcePacks = [
  {
    id: "source-pack-start-organizacji",
    label: "Start organizacji",
    topicIds: ["start-organizacji", "statut", "czlonkostwo"],
    sourceIds: ["ngo-poradnik-start", "isap-prawo-o-stowarzyszeniach", "prs-krs-portal"],
    requiredPrimarySourceIds: ["isap-prawo-o-stowarzyszeniach"],
    optionalContextSourceIds: ["ngo-poradnik-start"]
  },
  {
    id: "source-pack-statut",
    label: "Statut i uchwały",
    topicIds: ["statut", "uchwaly", "krs-zmiany-formalne"],
    sourceIds: ["ngo-poradnik-obowiazki", "isap-prawo-o-stowarzyszeniach", "prs-krs-portal", "rc-silesia-internal-docs"],
    requiredPrimarySourceIds: ["isap-prawo-o-stowarzyszeniach"],
    optionalContextSourceIds: ["ngo-poradnik-obowiazki", "rc-silesia-internal-docs"]
  },
  {
    id: "source-pack-czlonkostwo",
    label: "Członkostwo i walne",
    topicIds: ["czlonkostwo", "zarzad-i-walne"],
    sourceIds: ["ngo-poradnik-start", "isap-prawo-o-stowarzyszeniach", "rc-silesia-internal-docs"],
    requiredPrimarySourceIds: ["isap-prawo-o-stowarzyszeniach"],
    optionalContextSourceIds: ["ngo-poradnik-start", "rc-silesia-internal-docs"]
  },
  {
    id: "source-pack-fundusze",
    label: "Fundusze i wnioski",
    topicIds: ["fundusze", "wniosek-grantowy", "projekty"],
    sourceIds: ["ngo-fundusze-aktualne", "niw-nowefio", "rc-silesia-internal-docs"],
    requiredPrimarySourceIds: ["niw-nowefio"],
    optionalContextSourceIds: ["ngo-fundusze-aktualne"]
  },
  {
    id: "source-pack-cit8",
    label: "CIT-8",
    topicIds: ["cit8", "ksiegowosc"],
    sourceIds: ["ngo-poradnik-obowiazki", "podatki-cit-formularze"],
    requiredPrimarySourceIds: ["podatki-cit-formularze"],
    optionalContextSourceIds: ["ngo-poradnik-obowiazki"]
  },
  {
    id: "source-pack-sprawozdanie-finansowe",
    label: "Sprawozdanie finansowe",
    topicIds: ["sprawozdanie-finansowe", "ksiegowosc"],
    sourceIds: ["ngo-poradnik-obowiazki", "isap-ustawa-rachunkowosc"],
    requiredPrimarySourceIds: ["isap-ustawa-rachunkowosc"],
    optionalContextSourceIds: ["ngo-poradnik-obowiazki"]
  },
  {
    id: "source-pack-privacy",
    label: "Prywatność i RODO",
    topicIds: ["ochrona-danych"],
    sourceIds: ["uodo-rodo-guidance", "rc-silesia-internal-docs"],
    requiredPrimarySourceIds: ["uodo-rodo-guidance"],
    optionalContextSourceIds: ["rc-silesia-internal-docs"]
  },
  {
    id: "source-pack-retencja",
    label: "Retencja i dowody wykonania",
    topicIds: ["retencja-dokumentow", "ochrona-danych"],
    sourceIds: ["isap-ustawa-rachunkowosc", "uodo-rodo-guidance", "rc-silesia-internal-docs"],
    requiredPrimarySourceIds: ["isap-ustawa-rachunkowosc", "uodo-rodo-guidance"],
    optionalContextSourceIds: ["rc-silesia-internal-docs"]
  }
];

const workflowTemplates = [
  {
    id: "start-organization-workflow",
    title: "Start organizacji - uporządkowanie decyzji",
    topicId: "start-organizacji",
    steps: [
      "Zbierz cel działania i obszar aktywności.",
      "Sprawdź, które decyzje muszą być podjęte przez ludzi.",
      "Przygotuj szkic statutu bez danych osobowych.",
      "Zanim zaczniesz zbierać dane osobowe, sprawdź przepisy i źródła urzędowe."
    ],
    requiredDocuments: ["szkic statutu", "lista decyzji", "checklista KRS"],
    deadlines: ["terminy zależne od zebrania i wybranej procedury"],
    risks: ["brak źródła pierwotnego", "pomieszanie szkicu z decyzją"],
    runtimeProof: ["źródła podpięte", "lista decyzji utworzona", "dane osobowe oznaczone do sprawdzenia"]
  },
  {
    id: "statute-review-workflow",
    title: "Przegląd statutu i uchwał",
    topicId: "statut",
    steps: [
      "Przypisz statut do właściwych źródeł formalnych.",
      "Oddziel projekt dokumentu od przyjętej decyzji.",
      "Sprawdź, czy uchwała ma status, datę i osobę odpowiedzialną.",
      "Zapisz dowód zatwierdzenia albo oznacz brak decyzji."
    ],
    requiredDocuments: ["statut", "uchwała", "protokół", "dowód przyjęcia"],
    deadlines: ["po zmianie formalnej sprawdzić wymogi KRS"],
    risks: ["brak uchwały", "nieaktualny statut", "brak statusu dokumentu"],
    runtimeProof: ["przepis prawa podpięty", "status dokumentu jawny", "dowód przyjęcia oczekuje"]
  },
  {
    id: "membership-onboarding-workflow",
    title: "Członkostwo - ścieżka przyjęcia",
    topicId: "czlonkostwo",
    steps: [
      "Wyjaśnij kandydatowi zasady udziału prostym językiem.",
      "Pokaż dokumenty i wartości, które regulują członkostwo.",
      "Zbierz pytania do rozmowy informacyjnej.",
      "Zapisz decyzję dopiero po właściwym trybie klubowym."
    ],
    requiredDocuments: ["opis ścieżki", "regulamin lub statut", "notatka z rozmowy"],
    deadlines: ["terminy wynikają z decyzji organu klubu"],
    risks: ["niejasne oczekiwania", "brak śladu decyzji"],
    runtimeProof: ["ścieżka pokazana", "dokumenty wskazane", "decyzja niepodjęta automatycznie"]
  },
  {
    id: "grant-application-workflow",
    title: "Wniosek grantowy - od naboru do dowodu",
    topicId: "fundusze",
    steps: [
      "Zapisz link do naboru i źródła programu.",
      "Sprawdź termin, budżet, wkład własny i organizatora.",
      "Utwórz listę dokumentów wymaganych w naborze.",
      "Przypisz osobę odpowiedzialną i termin wewnętrzny.",
      "Po złożeniu zapisz potwierdzenie."
    ],
    requiredDocuments: ["opis projektu", "budżet", "załączniki naboru", "potwierdzenie złożenia"],
    deadlines: ["termin naboru musi pochodzić ze źródła programu"],
    risks: ["ngo.pl jako jedyne źródło, bez regulaminu programu", "brak potwierdzenia wysyłki"],
    runtimeProof: ["ogłoszenie o naborze podpięte", "źródło programu wymagane", "dowód wysyłki oczekuje"]
  },
  {
    id: "cit8-annual-workflow",
    title: "CIT-8 - roczny obowiązek",
    topicId: "cit8",
    steps: [
      "Sprawdź obowiązek i właściwy formularz.",
      "Zidentyfikuj załączniki.",
      "Ustal osobę podpisującą.",
      "Przygotuj deklarację.",
      "Wyślij elektronicznie.",
      "Zapisz UPO jako dowód wykonania."
    ],
    requiredDocuments: ["deklaracja CIT-8", "załączniki", "UPO"],
    deadlines: ["standardowy termin wymaga weryfikacji w źródle podatkowym"],
    risks: ["nieaktualny formularz", "brak UPO", "brak źródła podatkowego"],
    runtimeProof: ["źródło podatkowe podpięte", "checklista wygenerowana", "UPO niezałączone"]
  },
  {
    id: "annual-reporting-workflow",
    title: "Sprawozdanie finansowe NGO",
    topicId: "sprawozdanie-finansowe",
    steps: [
      "Zbierz dane księgowe.",
      "Przygotuj bilans.",
      "Przygotuj rachunek zysków i strat.",
      "Przygotuj informację dodatkową.",
      "Zatwierdź sprawozdanie.",
      "Wyślij do właściwego organu.",
      "Zapisz dowód wysyłki."
    ],
    requiredDocuments: ["bilans", "rachunek zysków i strat", "informacja dodatkowa", "uchwała zatwierdzająca"],
    deadlines: ["terminy sprawdź w aktualnych przepisach i źródłach urzędowych"],
    risks: ["brak zatwierdzenia", "brak dowodu wysyłki", "nieaktualne źródło"],
    runtimeProof: ["przepis prawa podpięty", "lista dokumentów utworzona", "dowód wysyłki oczekuje"]
  },
  {
    id: "privacy-notice-review-workflow",
    title: "Prywatność - przegląd informacji i retencji",
    topicId: "ochrona-danych",
    steps: [
      "Sprawdź, jakie dane są zbierane w tej warstwie.",
      "Przypisz podstawę i cel przetwarzania.",
      "Oddziel dane publiczne od wewnętrznych.",
      "Ustal retencję i dowód usunięcia.",
      "Zapisz wersję informacji prywatności."
    ],
    requiredDocuments: ["informacja prywatności", "mapa danych", "polityka retencji"],
    deadlines: ["przegląd cykliczny zgodny z polityką organizacji"],
    risks: ["zbyt szeroki zakres danych", "brak retencji", "brak dowodu usunięcia"],
    runtimeProof: ["źródło UODO podpięte", "czas przechowywania danych oznaczony", "dowód usunięcia oczekuje"]
  }
];

const topicKnowledgeProfiles = {
  "start-organizacji": {
    expertSourceIds: ["ngo-poradnik-start"],
    primarySourceIds: ["isap-prawo-o-stowarzyszeniach", "prs-krs-portal"],
    checklistTemplateIds: ["start-organization-checklist"],
    riskTypes: ["missing-legal-basis", "missing-human-decision", "pii-before-gate"]
  },
  statut: {
    expertSourceIds: ["ngo-poradnik-obowiazki", "ngo-poradnik-start"],
    primarySourceIds: ["isap-prawo-o-stowarzyszeniach", "prs-krs-portal"],
    checklistTemplateIds: ["statute-review-checklist"],
    riskTypes: ["outdated-source", "missing-approval", "draft-treated-as-decision"]
  },
  czlonkostwo: {
    expertSourceIds: ["ngo-poradnik-start"],
    primarySourceIds: ["isap-prawo-o-stowarzyszeniach"],
    checklistTemplateIds: ["membership-onboarding-checklist"],
    riskTypes: ["unclear-membership-path", "missing-decision-record"]
  },
  fundusze: {
    expertSourceIds: ["ngo-fundusze-aktualne"],
    primarySourceIds: ["niw-nowefio"],
    checklistTemplateIds: ["grant-application-checklist"],
    riskTypes: ["portal-index-without-program-source", "deadline", "missing-attachment"]
  },
  cit8: {
    expertSourceIds: ["ngo-poradnik-obowiazki"],
    primarySourceIds: ["podatki-cit-formularze"],
    checklistTemplateIds: ["cit8-annual-checklist"],
    riskTypes: ["outdated-form", "missing-upo", "deadline"]
  },
  "sprawozdanie-finansowe": {
    expertSourceIds: ["ngo-poradnik-obowiazki"],
    primarySourceIds: ["isap-ustawa-rachunkowosc"],
    checklistTemplateIds: ["financial-report-checklist"],
    riskTypes: ["missing-approval", "missing-submission-proof", "outdated-source"]
  },
  "ochrona-danych": {
    expertSourceIds: [],
    primarySourceIds: ["uodo-rodo-guidance"],
    checklistTemplateIds: ["privacy-notice-review-checklist"],
    riskTypes: ["overcollection", "missing-retention-rule", "missing-erasure-proof"]
  }
};

const ngosExpertCards = [
  {
    id: "expert-card-start-organizacji",
    title: "Start organizacji: decyzje, dokumenty i ochrona danych",
    basedOn: [
      {
        sourceId: "ngo-poradnik-start",
        url: "https://poradnik.ngo.pl/jak-zalozyc-stowarzyszenie",
        publisher: "ngo.pl / Stowarzyszenie Klon/Jawor"
      },
      {
        sourceId: "isap-prawo-o-stowarzyszeniach",
        url: "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU19890200104",
        publisher: "ISAP"
      }
    ],
    topicIds: ["start-organizacji", "statut", "czlonkostwo"],
    layerNodeIds: ["about", "membership", "statute"],
    ownOperationalSummary:
      "Start organizacji należy prowadzić jako serię jawnych decyzji: cel, forma, statut, członkostwo, organy i dopiero później dane osobowe.",
    workflowImplications: [
      "oddzielić rozmowę i szkic od formalnej decyzji",
      "podpiąć źródło prawne przed generowaniem obowiązków",
      "zatrzymać dane osobowe do właściwej bramy"
    ],
    requiredDocuments: ["szkic statutu", "lista decyzji", "checklista KRS"],
    risks: ["pomieszanie projektu z decyzją", "brak przepisu albo źródła urzędowego", "zbyt wczesne zbieranie danych osobowych"],
    primarySourcesToVerify: ["isap-prawo-o-stowarzyszeniach", "prs-krs-portal"],
    canEmbed: true
  },
  {
    id: "expert-card-statut-dokumenty",
    title: "Dokumenty NGO jako statusy, uchwały i dowody przyjęcia",
    basedOn: [
      {
        sourceId: "ngo-poradnik-obowiazki",
        url: "https://poradnik.ngo.pl/obowiazki-ngo-sprawozdanie-statut",
        publisher: "ngo.pl / Stowarzyszenie Klon/Jawor"
      },
      {
        sourceId: "isap-prawo-o-stowarzyszeniach",
        url: "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU19890200104",
        publisher: "ISAP"
      }
    ],
    topicIds: ["statut", "uchwaly", "krs-zmiany-formalne"],
    layerNodeIds: ["documents-policies", "statute", "formal-data"],
    ownOperationalSummary:
      "Dokument nie jest decyzją samą w sobie: statut, uchwała i protokół muszą mieć status, datę, organ i dowód przyjęcia.",
    workflowImplications: [
      "pokazać status dokumentu w UI",
      "wymagać śladu zatwierdzenia",
      "oznaczyć dokumenty robocze jako szkice"
    ],
    requiredDocuments: ["statut", "uchwała", "protokół", "dowód przyjęcia"],
    risks: ["brak uchwały", "brak statusu", "nieaktualna podstawa formalna"],
    primarySourcesToVerify: ["isap-prawo-o-stowarzyszeniach", "prs-krs-portal"],
    canEmbed: true
  },
  {
    id: "expert-card-finanse-cit8",
    title: "Roczne obowiązki jako checklista źródło-termin-dowód",
    basedOn: [
      {
        sourceId: "ngo-poradnik-obowiazki",
        url: "https://poradnik.ngo.pl/obowiazki-ngo-sprawozdanie-statut",
        publisher: "ngo.pl / Stowarzyszenie Klon/Jawor"
      },
      {
        sourceId: "podatki-cit-formularze",
        url: "https://www.podatki.gov.pl/podatki-firmowe/cit/formularze/",
        publisher: "podatki.gov.pl"
      },
      {
        sourceId: "isap-ustawa-rachunkowosc",
        url: "https://isap.sejm.gov.pl/isap.nsf/DocDetails.xsp?id=WDU19941210591",
        publisher: "ISAP"
      }
    ],
    topicIds: ["cit8", "sprawozdanie-finansowe"],
    layerNodeIds: ["formal-reports", "formal-data"],
    ownOperationalSummary:
      "Obowiązki roczne powinny kończyć się nie samą informacją, lecz kompletem: właściwe źródło, lista kroków, termin, dokument i dowód wysyłki.",
    workflowImplications: [
      "nie tworzyć checklisty bez źródła urzędowego",
      "oznaczyć UPO lub dowód wysyłki jako wymagany artefakt",
      "pokazywać ryzyko nieaktualnego formularza"
    ],
    requiredDocuments: ["deklaracja CIT-8", "sprawozdanie finansowe", "uchwała zatwierdzająca", "UPO"],
    risks: ["brak UPO", "brak zatwierdzenia", "nieaktualny formularz", "termin"],
    primarySourcesToVerify: ["podatki-cit-formularze", "isap-ustawa-rachunkowosc"],
    canEmbed: true
  },
  {
    id: "expert-card-fundusze",
    title: "Fundusze: ogłoszenie o naborze, regulamin programu i dowód złożenia",
    basedOn: [
      {
        sourceId: "ngo-fundusze-aktualne",
        url: "https://fundusze.ngo.pl/aktualne",
        publisher: "ngo.pl / Stowarzyszenie Klon/Jawor"
      },
      {
        sourceId: "niw-nowefio",
        url: "https://niw.gov.pl/nasze-programy/nowefio/",
        publisher: "Narodowy Instytut Wolności"
      }
    ],
    topicIds: ["fundusze", "wniosek-grantowy", "projekty"],
    layerNodeIds: ["projects", "projects-local", "partners"],
    ownOperationalSummary:
      "Portal może pomóc znaleźć nabór, ale do przygotowania wniosku potrzebne są regulamin programu albo informacje organizatora, lista załączników, termin i dowód złożenia.",
    workflowImplications: [
      "traktować fundusze.ngo.pl jako indeks",
      "wymagać źródła programu przed checklistą",
      "zapisać potwierdzenie złożenia jako runtime proof"
    ],
    requiredDocuments: ["opis projektu", "budżet", "załączniki naboru", "potwierdzenie złożenia"],
    risks: ["brak źródła programu", "brak załącznika", "termin", "brak potwierdzenia"],
    primarySourcesToVerify: ["niw-nowefio"],
    canEmbed: true
  },
  {
    id: "expert-card-prywatnosc-retencja",
    title: "Prywatność i retencja jako dowód kontroli danych",
    basedOn: [
      {
        sourceId: "uodo-rodo-guidance",
        url: "https://uodo.gov.pl/",
        publisher: "UODO"
      }
    ],
    topicIds: ["ochrona-danych", "retencja-dokumentow"],
    layerNodeIds: ["privacy-policy", "universal-t1-foundation"],
    ownOperationalSummary:
      "Warstwa prywatności powinna pokazywać, jakie dane są zbierane, po co, na jak długo i jaki dowód zostaje po wykonaniu lub usunięciu.",
    workflowImplications: [
      "pokazać cel i zakres danych",
      "powiązać retencję z dokumentem",
      "utworzyć dowód wykonania usunięcia lub blokady"
    ],
    requiredDocuments: ["informacja prywatności", "mapa danych", "polityka retencji"],
    risks: ["nadmiar danych", "brak retencji", "brak dowodu usunięcia"],
    primarySourcesToVerify: ["uodo-rodo-guidance"],
    canEmbed: true
  }
];

const layerNodeRagMetadata = {
  about: {
    topicIds: ["start-organizacji"],
    sourcePackIds: ["source-pack-start-organizacji"],
    workflowTemplateIds: ["start-organization-workflow"],
    ragEnabled: true
  },
  "about-history": {
    topicIds: ["start-organizacji"],
    sourcePackIds: ["source-pack-start-organizacji"],
    workflowTemplateIds: ["start-organization-workflow"],
    ragEnabled: true
  },
  membership: {
    topicIds: ["czlonkostwo", "zarzad-i-walne"],
    sourcePackIds: ["source-pack-czlonkostwo"],
    workflowTemplateIds: ["membership-onboarding-workflow"],
    ragEnabled: true
  },
  "membership-path": {
    topicIds: ["czlonkostwo"],
    sourcePackIds: ["source-pack-czlonkostwo"],
    workflowTemplateIds: ["membership-onboarding-workflow"],
    ragEnabled: true
  },
  "membership-values": {
    topicIds: ["czlonkostwo", "zarzad-i-walne"],
    sourcePackIds: ["source-pack-czlonkostwo"],
    workflowTemplateIds: ["membership-onboarding-workflow"],
    ragEnabled: true
  },
  "rotary-principles": {
    topicIds: ["czlonkostwo", "uchwaly"],
    sourcePackIds: ["source-pack-czlonkostwo", "source-pack-statut"],
    workflowTemplateIds: ["membership-onboarding-workflow", "statute-review-workflow"],
    ragEnabled: true
  },
  "four-way-test": {
    topicIds: ["uchwaly"],
    sourcePackIds: ["source-pack-statut"],
    workflowTemplateIds: ["statute-review-workflow"],
    ragEnabled: true
  },
  "avenues-of-service": {
    topicIds: ["projekty", "fundusze"],
    sourcePackIds: ["source-pack-fundusze"],
    workflowTemplateIds: ["grant-application-workflow"],
    ragEnabled: true
  },
  projects: {
    topicIds: ["projekty", "fundusze", "wniosek-grantowy"],
    sourcePackIds: ["source-pack-fundusze"],
    workflowTemplateIds: ["grant-application-workflow"],
    ragEnabled: true
  },
  "projects-local": {
    topicIds: ["projekty", "fundusze"],
    sourcePackIds: ["source-pack-fundusze"],
    workflowTemplateIds: ["grant-application-workflow"],
    ragEnabled: true
  },
  "projects-education": {
    topicIds: ["projekty", "fundusze"],
    sourcePackIds: ["source-pack-fundusze"],
    workflowTemplateIds: ["grant-application-workflow"],
    ragEnabled: true
  },
  "rotary-for-planet": {
    topicIds: ["projekty", "fundusze"],
    sourcePackIds: ["source-pack-fundusze"],
    workflowTemplateIds: ["grant-application-workflow"],
    ragEnabled: true
  },
  "planet-actions": {
    topicIds: ["projekty", "fundusze"],
    sourcePackIds: ["source-pack-fundusze"],
    workflowTemplateIds: ["grant-application-workflow"],
    ragEnabled: true
  },
  "documents-policies": {
    topicIds: ["statut", "ochrona-danych", "retencja-dokumentow"],
    sourcePackIds: ["source-pack-statut", "source-pack-privacy", "source-pack-retencja"],
    workflowTemplateIds: ["statute-review-workflow", "privacy-notice-review-workflow"],
    ragEnabled: true
  },
  statute: {
    topicIds: ["statut", "uchwaly", "krs-zmiany-formalne"],
    sourcePackIds: ["source-pack-statut", "source-pack-start-organizacji"],
    workflowTemplateIds: ["statute-review-workflow"],
    ragEnabled: true
  },
  "privacy-policy": {
    topicIds: ["ochrona-danych", "retencja-dokumentow"],
    sourcePackIds: ["source-pack-privacy", "source-pack-retencja"],
    workflowTemplateIds: ["privacy-notice-review-workflow"],
    ragEnabled: true
  },
  "universal-t1-foundation": {
    topicIds: ["ochrona-danych", "retencja-dokumentow"],
    sourcePackIds: ["source-pack-privacy", "source-pack-retencja"],
    workflowTemplateIds: ["privacy-notice-review-workflow"],
    ragEnabled: true
  },
  "formal-data": {
    topicIds: ["krs-zmiany-formalne", "sprawozdanie-finansowe", "cit8"],
    sourcePackIds: ["source-pack-statut", "source-pack-sprawozdanie-finansowe", "source-pack-cit8"],
    workflowTemplateIds: ["statute-review-workflow", "annual-reporting-workflow", "cit8-annual-workflow"],
    ragEnabled: true
  },
  "formal-board": {
    topicIds: ["zarzad-i-walne", "uchwaly"],
    sourcePackIds: ["source-pack-czlonkostwo", "source-pack-statut"],
    workflowTemplateIds: ["membership-onboarding-workflow", "statute-review-workflow"],
    ragEnabled: true
  },
  "formal-reports": {
    topicIds: ["sprawozdanie-finansowe", "cit8"],
    sourcePackIds: ["source-pack-sprawozdanie-finansowe", "source-pack-cit8"],
    workflowTemplateIds: ["annual-reporting-workflow", "cit8-annual-workflow"],
    ragEnabled: true
  },
  partners: {
    topicIds: ["projekty", "fundusze", "partnerstwa"],
    sourcePackIds: ["source-pack-fundusze"],
    workflowTemplateIds: ["grant-application-workflow"],
    ragEnabled: true
  },
  "partners-local": {
    topicIds: ["projekty", "fundusze", "partnerstwa"],
    sourcePackIds: ["source-pack-fundusze"],
    workflowTemplateIds: ["grant-application-workflow"],
    ragEnabled: true
  },
  contact: {
    topicIds: ["czlonkostwo", "projekty"],
    sourcePackIds: ["source-pack-czlonkostwo", "source-pack-fundusze"],
    workflowTemplateIds: ["membership-onboarding-workflow", "grant-application-workflow"],
    ragEnabled: true
  },
  "contact-meeting": {
    topicIds: ["czlonkostwo"],
    sourcePackIds: ["source-pack-czlonkostwo"],
    workflowTemplateIds: ["membership-onboarding-workflow"],
    ragEnabled: true
  },
  "contact-project": {
    topicIds: ["projekty", "fundusze"],
    sourcePackIds: ["source-pack-fundusze"],
    workflowTemplateIds: ["grant-application-workflow"],
    ragEnabled: true
  }
};

normalizeExpertGuidedRagData();

const layerNodes = [
  {
    id: "about",
    label: "O klubie",
    summary: "Klub Rotary na Śląsku: ludzie działania, służby i współpracy społecznej.",
    body: "Rotary Club Silesia działa w duchu Rotary International i Dystryktu 2231. Tworzy środowisko osób zainteresowanych służbą społeczną, odpowiedzialnym przywództwem, współpracą międzypokoleniową i projektami na rzecz dobra wspólnego.",
    points: [
      "Motto: Służba na rzecz innych ponad własną korzyść.",
      "Służba: działanie na rzecz wspólnoty, edukacji, zdrowia, środowiska i lokalnych potrzeb.",
      "Współpraca: łączenie ludzi, instytucji, firm, szkół, uczelni i organizacji społecznych.",
      "Standardy: projekty rozwijane ostrożnie, przejrzyście i z poszanowaniem wymagań formalnych.",
      "Siedziba: ul. Golfowa 2, 43-190 Mikołów."
    ],
    actions: [
      { label: "Strona RC Silesia", href: "https://rc-silesia.github.io/WEBSITE/staging/index.html#o-klubie" }
    ],
    systemPriority: 0.85,
    accent: "#17458f",
    children: [
      {
        id: "about-history",
        label: "Tożsamość i profil lokalny",
        summary: "Śląsk jako przestrzeń działania i klub otwarty na współpracę.",
        body: "Rotary Club Silesia rozwija model klubu otwartego na współpracę z ludźmi nauki, kultury, biznesu, samorządu i trzeciego sektora. Chce tworzyć projekty, które łączą praktyczne działanie z wysokimi standardami etycznymi i organizacyjnymi.",
        points: [
          "Odpowiedzialność społeczna: wspólne inicjatywy na rzecz mieszkańców, lokalnych instytucji i dobra wspólnego.",
          "Młodzież i edukacja: wsparcie rozwoju młodych ludzi, edukacji i współpracy międzypokoleniowej.",
          "Środowisko: odpowiedzialność za lokalny klimat, bioróżnorodność i projekty prowadzone z partnerami.",
          "Nazwy klubu: Rotary Klub Silesia (pełna), Rotary Club Silesia, RC Silesia, RCS.",
          "Historii klubu publiczna strona jeszcze nie opisuje."
        ],
        systemPriority: 0.58,
        accent: "#246b93"
      },
      {
        id: "about-meetings",
        label: "Spotkania",
        summary: "O termin najbliższego spotkania zapytaj e-mailem.",
        body: "Klub ma siedzibę w Mikołowie, a jego spotkania odbywają się często w wąskim gronie. Na publicznej stronie klubu nie ma jeszcze kalendarza spotkań, dlatego o najbliższy termin najlepiej zapytać e-mailem.",
        points: [
          "Klub dokumentuje spotkania klubowe, rozmowy robocze, wizyty zaproszonych gości, wydarzenia integracyjne i wewnętrzne uroczystości.",
          "Zdjęcia ze spotkań są publikowane tylko za zgodą widocznych osób.",
          "Bieżące informacje klub publikuje na swoim profilu na Facebooku."
        ],
        actions: [
          { label: "Napisz: silesia@rotary.org.pl", href: "mailto:silesia@rotary.org.pl" },
          { label: "Aktualności klubu na Facebooku", href: "https://www.facebook.com/RotaryClubSilesia" }
        ],
        systemPriority: 0.64,
        accent: "#1a6f78"
      }
    ]
  },
  {
    id: "membership",
    label: "Członkostwo",
    summary: "Trzy statutowe typy członkostwa: czynne, honorowe i wspierające.",
    body: "Statut klubu przewiduje trzy typy członkostwa. Członkiem klubu może zostać osoba pełnoletnia, ciesząca się dobrą opinią i szacunkiem społecznym (§ 8 ust. 1 Statutu).",
    points: [
      "Członek czynny: aktywnie uczestniczy w życiu klubu, spotkaniach, decyzjach i realizacji celów statutowych.",
      "Członek honorowy: osoba wyróżniająca się zasługami w upowszechnianiu i realizowaniu idei rotariańskich (§ 10).",
      "Członek wspierający: osoba fizyczna lub prawna, która wspiera klub organizacyjnie, rzeczowo, ekspercko lub finansowo (§ 11).",
      "Dewiza klubu (§ 5 ust. 1 Statutu): „Uczynność innym ponad korzyść własną”."
    ],
    systemPriority: 0.92,
    accent: "#0d6b5f",
    children: [
      {
        id: "membership-path",
        label: "Ścieżka dołączenia",
        summary: "Pierwszy krok to rozmowa: napisz do klubu.",
        body: "Klub zaprasza do rozmowy osoby zainteresowane członkostwem. Na obecnym etapie kontakt odbywa się e-mailem: klub nie prowadzi jeszcze formularza, logowania ani płatności online.",
        points: [
          "Napisz na adres silesia@rotary.org.pl i zapytaj o spotkanie.",
          "Członek czynny wnosi wpisowe i składkę członkowską, na którą składają się opłata klubowa, opłata dla Dystryktu i opłata dla Rotary International.",
          "Nie można być członkiem czynnym dwóch klubów Rotary jednocześnie (§ 8 ust. 3).",
          "Członkowie honorowi nie wnoszą wpisowego ani składek; składkę członka wspierającego Zarząd ustala indywidualnie."
        ],
        actions: [
          { label: "Napisz: silesia@rotary.org.pl", href: "mailto:silesia@rotary.org.pl" }
        ],
        systemPriority: 0.72,
        accent: "#2b7a67"
      },
      {
        id: "membership-values",
        label: "Oczekiwania i wartości",
        summary: "Prawa i obowiązki członka czynnego według Statutu.",
        body: "Członkostwo czynne łączy prawa z obowiązkami. Członek czynny klubu ma status członka czynnego Rotary w Rotary International (§ 9 ust. 1).",
        points: [
          "Prawa: wybierać i być wybieranym do organów klubu, współdecydować o sprawach klubu i zgłaszać wnioski.",
          "Przestrzegać Statutu, uchwał organów klubu, dobrych obyczajów i zasad etyki.",
          "Uczestniczyć w regularnych zebraniach i zebraniach walnych.",
          "Opłacać składki członkowskie i inne opłaty zgodnie z harmonogramem Zarządu.",
          "Dbać o dobry wizerunek klubu i Rotary International."
        ],
        systemPriority: 0.7,
        accent: "#406f52"
      }
    ]
  },
  {
    id: "rotary-principles",
    label: "Zasady Rotary",
    summary: "Motto, etyka i współpraca: na czym opiera się Rotary.",
    body: "Rotary opiera się na motcie „Służba na rzecz innych ponad własną korzyść”, etyce w życiu zawodowym i społecznym, budowaniu porozumienia, współpracy lokalnej i międzynarodowej oraz odpowiedzialności za wspólnotę.",
    points: [
      "RC Silesia należy do Rotary International i działa w Dystrykcie 2231.",
      "Test Czterech Pytań to praktyczny kompas etyczny Rotary.",
      "Dewiza zapisana w Statucie klubu brzmi: „Uczynność innym ponad korzyść własną”."
    ],
    systemPriority: 0.9,
    accent: "#17458f",
    children: [
      {
        id: "four-way-test",
        label: "Test czterech pytań",
        summary: "Cztery pytania, które pomagają decydować odpowiedzialnie.",
        body: "Test Czterech Pytań jest praktycznym kompasem etycznym Rotary. W RC Silesia pomaga podejmować decyzje odpowiedzialnie, prowadzić projekty przejrzyście i budować współpracę opartą na zaufaniu.",
        points: [
          "Czy to jest prawda? Pytanie porządkuje fakty, źródła i sposób komunikacji przed decyzją.",
          "Czy to jest uczciwe wobec wszystkich zainteresowanych? Chroni przed decyzjami korzystnymi tylko dla jednej strony.",
          "Czy to zbuduje dobrą wolę i przyjaźń? Przypomina, że styl działania jest równie ważny jak rezultat.",
          "Czy będzie korzystne dla wszystkich zainteresowanych? Kieruje uwagę na trwały, odpowiedzialny rezultat dla ludzi, partnerów i wspólnoty."
        ],
        systemPriority: 0.68,
        accent: "#365f99"
      },
      {
        id: "avenues-of-service",
        generalKnowledge: true,
        label: "Obszary służby",
        summary: "Pięć obszarów, w których Rotary organizuje służbę.",
        body: "Rotary porządkuje działanie klubów w pięciu obszarach służby. To mapa aktywności, do której klub dopasowuje swoje projekty.",
        points: [
          "Służba klubowa.",
          "Służba zawodowa.",
          "Służba na rzecz społeczności lokalnej.",
          "Służba międzynarodowa.",
          "Służba na rzecz młodzieży."
        ],
        systemPriority: 0.66,
        accent: "#4c649b"
      }
    ]
  },
  {
    id: "projects",
    label: "Projekty i obszary działania",
    summary: "Kierunki publicznej aktywności klubu.",
    body: "Klub opisuje swoją publiczną aktywność w kilku kierunkach: od młodzieży i edukacji po środowisko i partnerstwa lokalne.",
    points: [
      "Młodzież i edukacja: programy rozwojowe, wymiana doświadczeń, współpraca ze szkołami i uczelniami.",
      "Środowisko i odpowiedzialność: przyroda, odpowiedzialne sadzenie drzew i edukacja ekologiczna.",
      "Zdrowie i jakość życia: dobrostan, profilaktyka i praktyczna pomoc lokalna.",
      "Kultura współpracy: dialog, zaufanie i przestrzeń do wspólnego działania.",
      "Partnerstwa lokalne: NGO, samorząd, nauka, biznes i instytucje publiczne."
    ],
    systemPriority: 0.88,
    accent: "#1f7a5c",
    children: [
      {
        id: "projects-local",
        label: "Projekty lokalne",
        summary: "Inicjatywy na Śląsku: Mikołowska Karta Drzew i współpraca społeczna.",
        body: "Klub wspiera inicjatywy lokalne, partnerstwa CSR/ESG i projekty prowadzone na Śląsku.",
        points: [
          "Mikołowska Karta Drzew (MKD): jedno drzewo, jedna karta i jeden wpis w rejestrze. Publicznie pokazywane są tylko dane potwierdzone kartą.",
          "Współpraca społeczna: wsparcie inicjatyw lokalnych i partnerstw CSR/ESG.",
          "Zdrowie i jakość życia: projekty wspierające dobrostan, profilaktykę i praktyczną pomoc lokalną."
        ],
        actions: [
          { label: "Mikołowska Karta Drzew", href: "https://rc-silesia.github.io/WEBSITE/mkd/" }
        ],
        systemPriority: 0.7,
        accent: "#26795f"
      },
      {
        id: "projects-education",
        label: "Edukacja i młodzież",
        summary: "Warsztaty, spotkania i wsparcie rozwoju młodych ludzi.",
        body: "Programy edukacyjne klubu to warsztaty, spotkania i inicjatywy wspierające młodzież oraz uczenie się przez całe życie.",
        points: [
          "Programy rozwojowe i wymiana doświadczeń.",
          "Współpraca ze szkołami i uczelniami.",
          "Współpraca międzypokoleniowa."
        ],
        systemPriority: 0.66,
        accent: "#5b7c42"
      }
    ]
  },
  {
    id: "rotary-for-planet",
    label: "ROTARY for PLANET",
    summary: "Kierunek środowiskowy rozwijany ze Śląskim Ogrodem Botanicznym.",
    body: "W RC Silesia ROTARY for PLANET to kierunek środowiskowy i partnerski, rozwijany z dbałością o odpowiedzialną komunikację. 2 czerwca 2026 r. w Mikołowie Rotary Club Silesia podpisał porozumienie ramowe ze Śląskim Ogrodem Botanicznym Związkiem Stowarzyszeń (ŚOB ZS), które ustanawia lokalne ramy programu na lata 2026–2028.",
    points: [
      "Porozumienie obowiązuje od 02.06.2026 do 31.05.2028.",
      "Nacisk na odpowiedzialność, dokumentację i monitoring efektów.",
      "Wartością programu nie jest sama liczba posadzonych drzew, lecz właściwy dobór miejsca i gatunku, rzetelna pielęgnacja i monitorowanie przeżywalności."
    ],
    actions: [
      { label: "ROTARY for PLANET", href: "https://rc-silesia.github.io/WEBSITE/staging/index.html#planet" }
    ],
    systemPriority: 0.78,
    accent: "#3d7d46",
    children: [
      {
        id: "planet-actions",
        label: "Działania środowiskowe",
        summary: "Pilotaż 2026–2028: nasadzenia, monitoring i edukacja.",
        body: "Porozumienie ramowe obejmuje komplet dokumentów operacyjnych D1–D14: standard nasadzeń, dobór gatunków, monitoring przeżywalności, zasady wolontariatu, RODO i komunikacji.",
        points: [
          "Co najmniej trzy lokalizacje pilotażowe.",
          "Nasadzenia rzędu 300–1000 drzew i krzewów, zależnie od terenów i finansowania.",
          "Co najmniej sześć wydarzeń edukacyjnych.",
          "Monitoring przeżywalności po 12 i 24 miesiącach.",
          "Klub nie publikuje liczb ani efektów bez potwierdzonych danych."
        ],
        systemPriority: 0.61,
        accent: "#4b8446"
      },
      {
        id: "planet-context",
        label: "Środowisko w profilu klubu",
        summary: "Dlaczego środowisko jest częścią działalności klubu.",
        body: "Środowisko jest jednym z trzech tematów lokalnego profilu klubu, obok odpowiedzialności społecznej oraz młodzieży i edukacji.",
        points: [
          "Odpowiedzialność za lokalny klimat i bioróżnorodność.",
          "Projekty prowadzone z partnerami.",
          "Odpowiedzialne sadzenie drzew i edukacja ekologiczna.",
          "Klub dokumentuje odpowiedzialne nasadzenia, edukację przyrodniczą i współpracę lokalną."
        ],
        systemPriority: 0.58,
        accent: "#567c39"
      }
    ]
  },
  {
    id: "documents-policies",
    label: "Dokumenty i polityki",
    summary: "Statut, polityka prywatności i status publikacji dokumentów.",
    body: "Dokumenty tworzą formalne tło działania klubu. Część dokumentów i narzędzi organizacyjnych klub rozwija etapami, więc nie wszystko jest już opublikowane.",
    points: [
      "Statut RC Silesia określa typy członkostwa i organy klubu.",
      "Polityka prywatności dotyczy publicznej strony informacyjnej klubu.",
      "Porozumienie ramowe ROTARY for PLANET ze ŚOB ZS obowiązuje od 02.06.2026 do 31.05.2028.",
      "Deklaracja dostępności zostanie opublikowana po zakończeniu przeglądu publicznej strony."
    ],
    systemPriority: 0.86,
    accent: "#7a5b2f",
    children: [
      {
        id: "statute",
        label: "Statut",
        summary: "Co reguluje Statut RC Silesia.",
        body: "Statut określa, kto może zostać członkiem klubu, jakie są typy członkostwa i które organy podejmują decyzje.",
        points: [
          "Organy statutowe: Walne Zgromadzenie, Zarząd i Komisja Rewizyjna.",
          "Typy członkostwa: czynne, honorowe i wspierające (§ 8–11).",
          "Dewiza klubu (§ 5 ust. 1): „Uczynność innym ponad korzyść własną”.",
          "O tekst Statutu można zapytać e-mailem."
        ],
        actions: [
          { label: "Napisz: silesia@rotary.org.pl", href: "mailto:silesia@rotary.org.pl" }
        ],
        systemPriority: 0.7,
        accent: "#806138"
      },
      {
        id: "privacy-policy",
        label: "Prywatność i ochrona danych",
        summary: "Jak klub chroni dane na publicznej stronie.",
        body: "Administratorem danych jest Rotary Club Silesia. Publiczna strona jest wizytówką klubu: nie ma na niej logowania, panelu członka, płatności online ani formularza zbierającego dane osobowe.",
        points: [
          "Jeśli napiszesz e-mail, klub przetwarza dane z wiadomości po to, żeby obsłużyć korespondencję i odpowiedzieć.",
          "Strona nie uruchamia analityki marketingowej.",
          "Masz prawo dostępu do danych, sprostowania, usunięcia, ograniczenia przetwarzania, sprzeciwu oraz skargi do Prezesa UODO.",
          "Kontakt w sprawach prywatności: silesia@rotary.org.pl."
        ],
        actions: [
          { label: "Polityka prywatności klubu", href: "https://rc-silesia.github.io/WEBSITE/privacy.html" }
        ],
        systemPriority: 0.72,
        accent: "#746249"
      },
      {
        id: "universal-t1-foundation",
        label: "Retencja i izolacja danych",
        summary: "Narzędzie operatora: okresy przechowywania danych, blokady prawne i dowody rozdzielenia danych organizacji.",
        body: "Warstwa prowadzi do prototypu konsoli operatora (program Universal T1): jak długo przechowujemy dane, które dane są objęte blokadą prawną i jak sprawdzamy, że dane jednej organizacji nie trafiają do innej. To narzędzie do zbierania dowodów, a nie potwierdzenie, że wszystko działa.",
        systemPriority: 0.74,
        accent: "#0d2b5f",
        actions: [
          {
            label: "Otwórz konsolę retencji",
            href: "../retention-console/rc/index.html"
          },
          {
            label: "Zobacz specyfikację",
            href: "../retention-console/UNIVERSAL_T1_TENANT_FOUNDATION_PROMPT.md"
          }
        ]
      }
    ]
  },
  {
    id: "formal-data",
    label: "Dane formalne",
    summary: "Dane rejestrowe i kontaktowe klubu.",
    body: "Klub publikuje podstawowe dane rejestrowe, żeby ułatwić weryfikację, kontakt instytucjonalny i rozmowy z partnerami.",
    points: [
      "Pełna nazwa: Rotary Klub Silesia. Nazwy dopuszczalne: Rotary Club Silesia, RC Silesia, RCS.",
      "Adres: ul. Golfowa 2, 43-190 Mikołów.",
      "KRS: 0001161058, NIP: 6351874727, REGON: 541208196.",
      "Przynależność: Rotary International, Dystrykt 2231.",
      "Rok obrachunkowy: 1 lipca – 30 czerwca."
    ],
    systemPriority: 0.82,
    accent: "#455a72",
    children: [
      {
        id: "formal-board",
        label: "Organy klubu i reprezentacja",
        summary: "Organy statutowe i zasady reprezentacji klubu.",
        body: "Organami statutowymi klubu są Walne Zgromadzenie, Zarząd i Komisja Rewizyjna. Pełny skład organów jest jawny w Krajowym Rejestrze Sądowym (KRS 0001161058).",
        points: [
          "Funkcje w Zarządzie: Prezydent Klubu (Prezes Zarządu), Sekretarz, Skarbnik i Członek Zarządu.",
          "Reprezentacja: Prezes Zarządu wraz z Członkiem Zarządu albo dwóch Członków Zarządu łącznie.",
          "Zobowiązania powyżej 5000 zł: Prezes lub Członek Zarządu wraz ze Skarbnikiem.",
          "Nazwisk tu nie powtarzamy: aktualny skład Zarządu podaje publiczna strona klubu i KRS."
        ],
        actions: [
          { label: "Władze RC Silesia", href: "https://rc-silesia.github.io/WEBSITE/staging/index.html#wladze" }
        ],
        systemPriority: 0.58,
        accent: "#516177"
      },
      {
        id: "formal-reports",
        label: "Sprawozdania",
        summary: "Rok obrachunkowy i status publikacji sprawozdań.",
        body: "Rok obrachunkowy klubu trwa od 1 lipca do 30 czerwca. Na publicznej stronie klubu nie ma jeszcze sprawozdań; o dokumenty można zapytać e-mailem.",
        points: [
          "Część dokumentów klub udostępnia etapami.",
          "Dane rejestrowe klubu można sprawdzić w KRS pod numerem 0001161058."
        ],
        actions: [
          { label: "Napisz: silesia@rotary.org.pl", href: "mailto:silesia@rotary.org.pl" }
        ],
        systemPriority: 0.55,
        accent: "#5f6680"
      }
    ]
  },
  {
    id: "partners",
    label: "Partnerzy",
    summary: "Z kim klub współpracuje i kogo zaprasza.",
    body: "Klub zaprasza partnerów społecznych, firmy, szkoły, uczelnie, organizacje pozarządowe, samorządy, ekspertów i wolontariuszy, którzy chcą współtworzyć projekty społeczne, edukacyjne i środowiskowe na Śląsku.",
    points: [
      "Partner w programie ROTARY for PLANET: Śląski Ogród Botaniczny Związek Stowarzyszeń (porozumienie ramowe z 2 czerwca 2026 r.).",
      "Klub nie ogłasza partnerstw bez potwierdzonych danych i zgód komunikacyjnych.",
      "Każda publikacja zdjęcia z partnerem wymaga akceptacji formy prezentacji partnerstwa."
    ],
    systemPriority: 0.68,
    accent: "#7b4d75",
    children: [
      {
        id: "partners-local",
        label: "Partnerzy lokalni",
        summary: "Współpraca z organizacjami, szkołami i firmami na Śląsku.",
        body: "Partnerstwa lokalne to współpraca z organizacjami pozarządowymi, samorządem, nauką, biznesem i instytucjami publicznymi.",
        points: [
          "Śląski Ogród Botaniczny Związek Stowarzyszeń: porozumienie ramowe na lata 2026–2028.",
          "Klub dokumentuje współpracę z instytucjami, szkołami, firmami i organizacjami społecznymi oraz wspólne wydarzenia.",
          "Partnerstwa CSR/ESG przy projektach prowadzonych na Śląsku."
        ],
        systemPriority: 0.54,
        accent: "#82577c"
      },
      {
        id: "partners-institutions",
        label: "Instytucje",
        summary: "Rotary International, Dystrykt 2231 i instytucje publiczne.",
        body: "RC Silesia należy do Rotary International i działa w Dystrykcie 2231. Jednym z kierunków klubu jest współpraca z samorządem, nauką i instytucjami publicznymi.",
        points: [
          "Klub zaprasza do rozmowy samorządy, szkoły i uczelnie.",
          "Dane rejestrowe ułatwiające kontakt instytucjonalny są w warstwie „Dane formalne”."
        ],
        systemPriority: 0.52,
        accent: "#705982"
      }
    ]
  },
  {
    id: "contact",
    label: "Kontakt",
    summary: "Napisz do klubu: silesia@rotary.org.pl.",
    body: "Kontakt z klubem odbywa się e-mailem. Klub nie prowadzi jeszcze formularza kontaktowego, płatności online, panelu członka ani logowania.",
    points: [
      "E-mail: silesia@rotary.org.pl.",
      "Adres: ul. Golfowa 2, 43-190 Mikołów.",
      "Region: Śląsk, Polska.",
      "Bieżące informacje: profil klubu na Facebooku."
    ],
    actions: [
      { label: "Napisz: silesia@rotary.org.pl", href: "mailto:silesia@rotary.org.pl" },
      { label: "Aktualności klubu na Facebooku", href: "https://www.facebook.com/RotaryClubSilesia" }
    ],
    systemPriority: 0.94,
    accent: "#8a4b36",
    children: [
      {
        id: "contact-meeting",
        label: "Zapytaj o spotkanie",
        summary: "Zapytaj e-mailem o najbliższe spotkanie.",
        body: "Jeśli chcesz poznać klub albo myślisz o członkostwie, napisz i zapytaj o spotkanie.",
        points: [
          "Adres: silesia@rotary.org.pl.",
          "Spotkania klubu odbywają się często w wąskim gronie."
        ],
        actions: [
          { label: "Napisz: silesia@rotary.org.pl", href: "mailto:silesia@rotary.org.pl" }
        ],
        systemPriority: 0.76,
        accent: "#99533b"
      },
      {
        id: "contact-project",
        label: "Zapytaj o projekt",
        summary: "Napisz w sprawie współpracy, partnerstwa albo wsparcia projektu.",
        body: "Klub zaprasza do rozmowy partnerów społecznych, firmy, szkoły, uczelnie, organizacje pozarządowe, samorządy, ekspertów i wolontariuszy.",
        points: [
          "Adres: silesia@rotary.org.pl.",
          "Kierunki współpracy: projekty społeczne, edukacyjne i środowiskowe na Śląsku."
        ],
        actions: [
          { label: "Napisz: silesia@rotary.org.pl", href: "mailto:silesia@rotary.org.pl" }
        ],
        systemPriority: 0.67,
        accent: "#8f5a42"
      }
    ]
  }
];

applyRagMetadataToNodes(layerNodes);

const relatedNodeRules = [
  {
    sourceNodeId: "membership",
    targetNodeId: "rotary-principles",
    relation: "formal-background",
    explanation: "Zasady Rotary pomagają zrozumieć, na jakich wartościach opiera się członkostwo.",
    weight: 0.9
  },
  {
    sourceNodeId: "membership",
    targetNodeId: "contact",
    relation: "contact-path",
    explanation: "Kontakt pozwala zadać pytanie o udział w klubie lub spotkanie informacyjne.",
    weight: 0.8
  },
  {
    sourceNodeId: "membership",
    targetNodeId: "about",
    relation: "context",
    explanation: "O klubie pokazuje lokalny kontekst RC Silesia przed decyzją o udziale.",
    weight: 0.72
  },
  {
    sourceNodeId: "rotary-for-planet",
    targetNodeId: "projects",
    relation: "project-extension",
    explanation: "Projekty pokazują praktyczne działania klubu w obszarach społecznych i środowiskowych.",
    weight: 0.85
  },
  {
    sourceNodeId: "rotary-for-planet",
    targetNodeId: "partners",
    relation: "project-extension",
    explanation: "Partnerzy pokazują instytucje i środowiska współpracujące przy działaniach społecznych.",
    weight: 0.76
  },
  {
    sourceNodeId: "documents-policies",
    targetNodeId: "formal-data",
    relation: "formal-background",
    explanation: "Dane formalne uzupełniają dokumenty i polityki o informacje organizacyjne.",
    weight: 0.75
  },
  {
    sourceNodeId: "documents-policies",
    targetNodeId: "universal-t1-foundation",
    relation: "supporting-document",
    explanation: "Retencja i izolacja danych porządkuje okresy przechowywania, blokady prawne i dowody rozdzielenia danych organizacji.",
    weight: 0.78
  },
  {
    sourceNodeId: "universal-t1-foundation",
    targetNodeId: "documents-policies",
    relation: "formal-background",
    explanation: "Dokumenty i polityki dają publiczny kontekst dla warstw retencji i standardów governance.",
    weight: 0.72
  },
  {
    sourceNodeId: "universal-t1-foundation",
    targetNodeId: "formal-data",
    relation: "formal-background",
    explanation: "Dane formalne uzupełniają tenant foundation o informacje organizacyjne i identyfikacyjne.",
    weight: 0.68
  },
  {
    sourceNodeId: "projects",
    targetNodeId: "partners",
    relation: "practical-action",
    explanation: "Partnerzy pomagają zobaczyć, z kim projekty mogą być prowadzone w praktyce.",
    weight: 0.72
  },
  {
    sourceNodeId: "rotary-principles",
    targetNodeId: "membership",
    relation: "next-step",
    explanation: "Członkostwo pokazuje, jak wartości Rotary przekładają się na udział w klubie.",
    weight: 0.82
  },
  {
    sourceNodeId: "formal-data",
    targetNodeId: "documents-policies",
    relation: "supporting-document",
    explanation: "Dokumenty i polityki rozwijają formalne informacje o zasady działania klubu.",
    weight: 0.74
  },
  {
    sourceNodeId: "contact",
    targetNodeId: "membership",
    relation: "context",
    explanation: "Członkostwo pomaga przygotować pytania przed rozmową lub spotkaniem.",
    weight: 0.76
  }
];

window.RCS_CLUB.extend(layerNodes);
window.RCS_INTERACTIVE?.extend(layerNodes);
window.RCS_ORGANIZATION?.extend(layerNodes);
window.RCS_UPDATES?.extend(layerNodes);
window.RCS_EDITORIAL?.extend(layerNodes);

// Konfiguracja wydania. W repozytorium jej nie ma (wersja deweloperska); paczka pilotażowa
// dokłada release.js, który ustawia window.RCS_RELEASE przed tym skryptem
// (checks/build-pilot.mjs). Ukryty węzeł znika z drzewa i ze wszystkich odwołań do niego.
const RELEASE = Object.freeze({
  channel: "dev",
  id: "",
  hiddenNodeIds: [],
  ...((typeof window !== "undefined" && window.RCS_RELEASE) || {})
});

function pruneHiddenNodes(nodes, hidden) {
  for (let i = nodes.length - 1; i >= 0; i -= 1) {
    if (hidden.has(nodes[i].id)) {
      nodes.splice(i, 1);
    } else if (nodes[i].children) {
      pruneHiddenNodes(nodes[i].children, hidden);
    }
  }
}

function applyReleaseConfig(release) {
  const hidden = new Set(release.hiddenNodeIds || []);
  if (!hidden.size) {
    return;
  }
  pruneHiddenNodes(layerNodes, hidden);
  for (let i = relatedNodeRules.length - 1; i >= 0; i -= 1) {
    const rule = relatedNodeRules[i];
    if (hidden.has(rule.sourceNodeId) || hidden.has(rule.targetNodeId)) {
      relatedNodeRules.splice(i, 1);
    }
  }
  ngosExpertCards.forEach((card) => {
    if (Array.isArray(card.layerNodeIds)) {
      card.layerNodeIds = card.layerNodeIds.filter((id) => !hidden.has(id));
    }
  });
  hidden.forEach((id) => {
    delete layerNodeRagMetadata[id];
  });
}

applyReleaseConfig(RELEASE);

const rootNode = {
  id: "home",
  label: "RC Silesia",
  summary: "Ludzie, spotkania i wspólne działanie na Śląsku.",
  body: "Poznaj klub, odkryj programy Rotary i zobacz materiały z naszych spotkań, wymiany młodzieży oraz działań z partnerami.",
  systemPriority: 1,
  accent: "#17458f",
  children: layerNodes
};

const nodeIndex = new Map();
const parentIndex = new Map();
const defaultTopIndex = new Map();

layerNodes.forEach((node, index) => {
  defaultTopIndex.set(node.id, index);
});

function indexNodes(nodes, parentId = null) {
  nodes.forEach((node) => {
    nodeIndex.set(node.id, node);
    if (parentId) {
      parentIndex.set(node.id, parentId);
    }
    if (node.children) {
      indexNodes(node.children, node.id);
    }
  });
}

nodeIndex.set(rootNode.id, rootNode);
indexNodes(layerNodes, rootNode.id);

const state = {
  activeNodeId: "home",
  history: ["home"],
  activeSince: Date.now(),
  expandedNodeIds: new Set(["about", "membership", "projects"]),
  // Gałęzie zwinięte ręcznie: mają pierwszeństwo przed automatycznym otwarciem
  // (aktywna ścieżka, często używane), żeby przycisk „Zwiń” zawsze działał.
  collapsedNodeIds: new Set(),
  adaptiveStats: loadJson(STORAGE_KEYS.adaptiveStats, {}),
  adaptiveSettings: {
    ...DEFAULT_ADAPTIVE_SETTINGS,
    ...loadJson(STORAGE_KEYS.adaptiveSettings, {})
  },
  dismissedSuggestions: loadJson(STORAGE_KEYS.dismissedSuggestions, []),
  analyticsSettings: {
    ...DEFAULT_ANALYTICS_SETTINGS,
    ...loadJson(STORAGE_KEYS.analyticsSettings, {})
  },
  analyticsAggregate: loadJson(STORAGE_KEYS.analyticsAggregate, null),
  demographicSettings: {
    ...DEFAULT_DEMOGRAPHIC_UX_SETTINGS,
    ...loadJson(STORAGE_KEYS.demographicSettings, {})
  },
  ragPreview: null,
  galleryCategory: "all",
  eventFilter: "all",
  eventType: "all",
  navigationDepth: 0,
  viewEpoch: 0
};

const elements = {};

document.addEventListener("DOMContentLoaded", () => {
  bindElements();
  bindActions();
  trackHeaderHeight();
  elements.layerMap.classList.remove("is-open");
  window.addEventListener("resize", syncResponsivePanels);
  window.RCS_NAV?.initialize();
  const initialNode = window.RCS_CLUB.resolveNodeId(location.hash.slice(1));
  navigateTo(nodeIndex.has(initialNode) ? initialNode : "home", "home", { resetHistory: true, initial: true });
});

function syncLocationRoute() {
  const nodeId = window.RCS_CLUB.resolveNodeId(location.hash.slice(1));
  if (nodeIndex.has(nodeId) && nodeId !== state.activeNodeId) navigateTo(nodeId, "breadcrumb", { fromBrowser: true });
}
window.addEventListener("hashchange", syncLocationRoute);
window.addEventListener("popstate", syncLocationRoute);

window.addEventListener("beforeunload", () => {
  window.RCS_NAV?.saveScroll(state.activeNodeId, window.scrollY || 0);
  flushDwellTime();
});

function bindElements() {
  elements.layerMap = document.getElementById("layerMap");
  elements.controlPanel = document.getElementById("controlPanel");
  elements.mapTree = document.getElementById("mapTree");
  elements.mapRelated = document.getElementById("mapRelated");
  elements.breadcrumb = document.getElementById("breadcrumb");
  elements.frequentSection = document.getElementById("frequentSection");
  elements.contentView = document.getElementById("contentView");
  elements.uxDashboard = document.getElementById("uxDashboard");
  elements.demographicFields = document.getElementById("demographicFields");
  elements.demographicReconfirm = document.getElementById("demographicReconfirm");
  elements.settingAdaptive = document.getElementById("settingAdaptive");
  elements.settingSuggestions = document.getElementById("settingSuggestions");
  elements.settingFrequent = document.getElementById("settingFrequent");
  elements.settingAutoExpand = document.getElementById("settingAutoExpand");
  elements.settingAnalytics = document.getElementById("settingAnalytics");
  elements.settingDemographics = document.getElementById("settingDemographics");
  elements.settingAge = document.getElementById("settingAge");
  elements.settingGender = document.getElementById("settingGender");
}

function bindActions() {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (elements.controlPanel.classList.contains("is-open")) {
      togglePanel(false);
    } else if (elements.layerMap.classList.contains("is-open")) {
      toggleMap(false);
    }
  });

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) return;

    const action = target.dataset.action;
    const nodeId = target.dataset.nodeId;

    if (action === "navigate" && nodeId) {
      if (target.tagName === "A" && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
      event.preventDefault();
      window.RCS_INTERACTIVE?.route(target);
      // Sprawdzane przed renderem: render przebudowuje drzewo Mapy i odpina kliknięty przycisk.
      const pickedInMap = Boolean(target.closest("#layerMap"));
      navigateTo(nodeId, target.dataset.source || "layer-map");
      // Na telefonie Mapa jest szufladą: po wyborze strony zamyka się i odsłania tę stronę
      // (zmierzone 2026-12-11: szuflada zostawała otwarta i zasłaniała wybraną stronę).
      if ((pickedInMap || target.closest(".club-navigation")) && isMapDrawer() && elements.layerMap.classList.contains("is-open")) {
        toggleMap(false);
        document.getElementById("main")?.focus({ preventScroll: true });
      }
    } else if (action === "gallery-filter") {
      state.galleryCategory = target.dataset.category;
      renderContentView();
      elements.contentView.querySelector(`[data-category="${state.galleryCategory}"]`)?.focus({ preventScroll: true });
    } else if (action === "events-filter") {
      state.eventFilter = target.dataset.filter;
      renderContentView();
      elements.contentView.querySelector(`[data-filter="${state.eventFilter}"]`)?.focus({ preventScroll: true });
    } else if (action === "events-type") {
      state.eventType = target.dataset.eventType;
      renderContentView();
      elements.contentView.querySelector(`[data-event-type="${state.eventType}"]`)?.focus({ preventScroll: true });
    } else if (action === "back") {
      goBack();
    } else if (action === "home") {
      navigateTo("home", "home", { resetHistory: true });
      trackUxEvent({ eventType: "home_used", sourceContext: "home" });
    } else if (action === "higher") {
      goHigher();
    } else if (action === "map") {
      toggleMap();
    } else if (action === "panel") {
      togglePanel();
    } else if (action === "close-map") {
      toggleMap(false);
    } else if (action === "close-panel") {
      togglePanel(false);
    } else if (action === "toggle-tree" && nodeId) {
      toggleTreeNode(nodeId);
    } else if (action === "dismiss-suggestion" && nodeId) {
      dismissEducationalSuggestion(nodeId);
    } else if (action.startsWith("mock-rag-") && nodeId) {
      setMockRagPreview(nodeId, action.replace("mock-rag-", ""));
    } else if (action === "reset-adaptive") {
      resetLocalAdaptiveData();
    } else if (action === "reset-analytics") {
      resetLocalAnonymousAnalyticsData();
    } else if (action === "reset-demographics") {
      resetDemographicUxSettings();
    }
  });

  elements.settingAdaptive.addEventListener("change", () => {
    updateAdaptiveSettings({
      enabled: elements.settingAdaptive.checked,
      educationalSuggestionsEnabled:
        elements.settingAdaptive.checked && state.adaptiveSettings.educationalSuggestionsEnabled
    });
  });

  elements.settingSuggestions.addEventListener("change", () => {
    updateAdaptiveSettings({
      educationalSuggestionsEnabled: elements.settingSuggestions.checked
    });
  });

  elements.settingFrequent.addEventListener("change", () => {
    updateAdaptiveSettings({
      showFrequentSection: elements.settingFrequent.checked
    });
  });

  elements.settingAutoExpand.addEventListener("change", () => {
    updateAdaptiveSettings({
      autoExpandFrequent: elements.settingAutoExpand.checked
    });
  });

  elements.settingAnalytics.addEventListener("change", () => {
    state.analyticsSettings = {
      enabled: elements.settingAnalytics.checked,
      lastUpdatedAt: Date.now()
    };
    saveJson(STORAGE_KEYS.analyticsSettings, state.analyticsSettings);
    if (state.analyticsSettings.enabled) {
      ensureAnalyticsAggregate();
    }
    render();
  });

  elements.settingDemographics.addEventListener("change", () => {
    const enabled = elements.settingDemographics.checked;
    state.demographicSettings = {
      ...state.demographicSettings,
      enabled,
      consentedAt: enabled ? state.demographicSettings.consentedAt || Date.now() : undefined,
      updatedAt: Date.now()
    };
    saveJson(STORAGE_KEYS.demographicSettings, state.demographicSettings);
    syncAggregateDemographicCohort();
    render();
  });

  elements.settingAge.addEventListener("change", () => {
    updateDemographicSettings({ ageCohort: elements.settingAge.value });
  });

  elements.settingGender.addEventListener("change", () => {
    updateDemographicSettings({ genderCohort: elements.settingGender.value });
  });
}

function render() {
  syncSettingsControls();
  renderBreadcrumb();
  renderFrequentSection();
  renderContentView();
  renderMapTree();
  renderMapRelated();
  renderUxDashboard();
  syncResponsivePanels();
}

function renderContentView() {
  window.RCS_EXPERIENCE?.rememberView(elements.contentView);
  window.RCS_MAP?.dispose();
  window.RCS_INTERACTIVE?.beforeRender(elements.contentView);
  const node = getActiveNode();
  elements.contentView.dataset.nodeId = node.id;
  elements.contentView.dataset.theme = getNodePath(node.id).some((item) => item.id === "rotary-for-planet") ? "planet" : "club";
  const children = getVisibleChildren(node);
  const suggestions = getCurrentSuggestions();
  const suggestionHtml = renderEducationalSuggestions(suggestions);
  const actionHtml = renderNodeActions(node);
  const sourceEvidenceHtml = renderSourceEvidencePanel(node);
  const workflowActionsHtml = renderWorkflowActions(node);
  const featureHtml = window.RCS_INTERACTIVE
    ? window.RCS_INTERACTIVE.render(node.id, state, escapeHtml, window.RCS_ORGANIZATION
      ? window.RCS_ORGANIZATION.render(node.id, escapeHtml, window.RCS_CLUB.render(node.id, state, escapeHtml))
      : window.RCS_CLUB.render(node.id, state, escapeHtml))
    : window.RCS_CLUB.render(node.id, state, escapeHtml);
  const clubMaterialHtml = window.RCS_EDITORIAL?.render(node.id, escapeHtml, window.RCS_UPDATES.render(node.id, escapeHtml, featureHtml)) ?? window.RCS_UPDATES.render(node.id, escapeHtml, featureHtml);
  const mediaLeadHtml = (window.RCS_EDITORIAL?.lead(node.id, escapeHtml) || '') + window.RCS_CLUB.renderLead(node.id, escapeHtml);
  const childHtml =
    children.length > 0
      ? `
        <section class="tile-grid" aria-label="Sekcje podrzędne">
          <h2>Warstwy</h2>
          <div class="tile-grid-list">
            ${children
              .map(
                (child) => `
                  <button class="tile-button" type="button" data-action="navigate" data-source="layer-map" data-node-id="${escapeHtml(child.id)}">
                    <strong>${escapeHtml(child.label)}</strong>
                    <span>${escapeHtml(child.summary)}</span>
                  </button>
                `
              )
              .join("")}
          </div>
        </section>`
      : `<div class="empty-state">Ta warstwa nie ma głębszych podsekcji.</div>`;

  elements.contentView.innerHTML = `
    <article class="content-card">
      <div class="content-visual">
        ${node.id === "home" ? '<span class="section-kicker">Rotary Klub Silesia</span>' : node.id === "rotary-for-planet" ? '<span class="section-kicker">Działamy dla środowiska</span>' : ""}
        <h1>${escapeHtml(node.label)}</h1>
        <p>${escapeHtml(node.summary)}</p>
      </div>
      <div class="content-body">
        ${mediaLeadHtml}
        ${node.id === "home" ? "" : `<p>${escapeHtml(node.body)}</p>`}
        ${node.id === "home" ? '<div class="node-actions home-actions"><a class="node-action-link is-primary" href="#contact-meeting" data-action="navigate" data-node-id="contact-meeting">Zapytaj o spotkanie</a><a class="node-action-link" href="#rotary-for-planet" data-action="navigate" data-node-id="rotary-for-planet">Poznaj ROTARY for PLANET</a></div>' : ""}
        ${node.id === "contact" || node.id === "support" ? clubMaterialHtml : ""}
        ${renderNodePoints(node)}
        ${actionHtml}
        ${node.id === "contact" || node.id === "support" ? "" : clubMaterialHtml}
        ${node.id === "home" ? `<p>${escapeHtml(node.body)}</p>` : ""}
        ${children.length ? childHtml : ""}
        ${sourceEvidenceHtml || workflowActionsHtml ? `<details class="feature-disclosure knowledge-tools"><summary>Zaplecze wiedzy ngOs</summary>${sourceEvidenceHtml}${workflowActionsHtml}</details>` : ""}
        ${suggestionHtml}
      </div>
    </article>
  `;

  elements.contentView.querySelector(".content-card")?.style.setProperty("--node-accent", window.RCS_SECURITY.color(node.accent));
  window.RCS_EXPERIENCE?.restoreView(elements.contentView, node.id);
  window.RCS_UPDATES?.mount(elements.contentView, escapeHtml);
  window.RCS_INTERACTIVE?.mount(elements.contentView, node.id, escapeHtml);
  window.RCS_ORGANIZATION?.mount(elements.contentView);
  window.RCS_MAP?.mount(elements.contentView);

  if (!node.children || node.children.length === 0) {
    trackUxEvent({
      eventType: "dead_end_detected",
      nodeId: node.id,
      depth: getNodePath(node.id).length,
      sourceContext: "layer-map"
    });
  }
}

// Fakty o klubie pod opisem warstwy. Treść pochodzi z publicznej strony RC Silesia;
// dopisek podaje źródło i datę, żeby czytelnik widział, na kiedy jest aktualna.
const CONTENT_SOURCE_NOTE = "Na podstawie publicznej strony RC Silesia, stan z 4 lipca 2026 r.";

function renderNodePoints(node) {
  if (!Array.isArray(node.points) || node.points.length === 0) {
    return "";
  }

  return `
    <ul class="node-points">
      ${node.points.map((point) => `<li>${escapeHtml(point)}</li>`).join("")}
    </ul>
    ${node.generalKnowledge ? "" : `<p class="node-source-note">${escapeHtml(node.sourceNote || CONTENT_SOURCE_NOTE)}</p>`}
  `;
}

function renderNodeActions(node) {
  if (!Array.isArray(node.actions) || node.actions.length === 0) {
    return "";
  }

  return `
    <div class="node-actions" role="group" aria-label="Powiązane akcje">
      ${node.actions
        .map(
          (action) => `
            <a class="node-action-link${action.primary ? " is-primary" : ""}" href="${escapeHtml(window.RCS_SECURITY.href(action.nodeId ? `#${action.nodeId}` : action.href) || "#")}" ${action.nodeId ? `data-action="navigate" data-node-id="${escapeHtml(action.nodeId)}"` : ""} ${action.download ? "download" : ""}>
              ${escapeHtml(action.label)}
            </a>
          `
        )
        .join("")}
    </div>
  `;
}

function renderSourceEvidencePanel(node) {
  const sources = getSourcesForNode(node);
  if (sources.length === 0) {
    return "";
  }

  const packs = getSourcePacksForNode(node);
  const topicLabels = getTopicLabels(node.topicIds || []);
  const expertCards = getExpertCardsForNode(node);

  return `
    <section class="source-evidence-panel" aria-label="Podstawa źródłowa">
      <div class="source-evidence-header">
        <div>
          <span class="section-kicker">Skąd pochodzi ta wiedza</span>
          <h2>Podstawa źródłowa</h2>
          <p>Źródła, na których opiera się ta strona. To wersja pokazowa: treści nie przygotowuje sztuczna inteligencja.</p>
        </div>
        <span class="rag-mode-pill">bez sztucznej inteligencji</span>
      </div>
      <div class="source-topic-row" role="group" aria-label="Tematy domenowe">
        ${topicLabels.map((label) => `<span>${escapeHtml(label)}</span>`).join("")}
      </div>
      <div class="source-pack-row" role="group" aria-label="Zestawy źródeł">
        ${packs.map((pack) => `<span>${escapeHtml(pack.label)}</span>`).join("")}
      </div>
      ${renderGroupedSourceList(sources)}
      ${renderExpertCardsPanel(expertCards)}
      <p class="source-policy-note">Zasada: ngo.pl pomaga zrozumieć temat i znaleźć ogłoszenia, ale nie wystarcza jako jedyna podstawa obowiązku prawnego, podatkowego ani formalnego. Takie sprawy sprawdzamy w przepisach i źródłach urzędowych: ISAP, gov.pl, podatki.gov.pl, NIW albo właściwy rejestr.</p>
    </section>
  `;
}

function renderGroupedSourceList(sources) {
  const grouped = groupSourcesForPanel(sources);
  return Object.entries(SOURCE_GROUP_LABELS)
    .filter(([groupId]) => grouped[groupId]?.length)
    .map(
      ([groupId, label]) => `
        <div class="source-group">
          <h3>${escapeHtml(label)}</h3>
          <div class="source-list">
            ${grouped[groupId].map((source) => renderSourceCard(source)).join("")}
          </div>
        </div>
      `
    )
    .join("");
}

function renderSourceCard(source) {
  const authorityTier = getSourceAuthorityTier(source);
  const licenseMode = getLicenseMode(source);
  const authorityLabel = SOURCE_AUTHORITY_LABELS[authorityTier] || authorityTier;
  const licenseLabel = LICENSE_MODE_LABELS[licenseMode] || licenseMode;
  const roleLabel = SOURCE_ROLE_LABELS[source.sourceRole] || source.sourceRole || "źródło";
  const embeddingAllowed = canEmbedSource(source);
  const linkHtml = safeHttpsUrl(source.url)
    ? `<a class="source-open-link" href="${escapeHtml(safeHttpsUrl(source.url))}" target="_blank" rel="noopener noreferrer">Otwórz źródło</a>`
    : `<span class="source-link-muted">Źródło wewnętrzne</span>`;

  return `
    <article class="source-card ${embeddingAllowed ? "can-embed" : "cannot-embed"}">
      <div class="source-card-main">
        <strong>${escapeHtml(source.title)}</strong>
        <span>${escapeHtml(source.publisher)} · ${escapeHtml(authorityLabel)}</span>
        <p>${escapeHtml(roleLabel)}</p>
      </div>
      <div class="source-flags" role="group" aria-label="Status źródła">
        <span>${escapeHtml(licenseLabel)}</span>
        <span>sprawdzono: ${escapeHtml(source.lastCheckedAt || source.retrievedAt)}</span>
      </div>
      ${renderTechDetails([
        `tryb licencji: ${licenseMode}`,
        `poziom źródła: ${authorityTier}`,
        `pobrano: ${source.retrievedAt}`,
        `pełny tekst w bazie: ${source.canStoreFullText ? "tak" : "nie"}`,
        `embedding: ${embeddingAllowed ? "dozwolony" : "zablokowany"}`
      ])}
      ${linkHtml}
    </article>
  `;
}

function renderTechDetails(items) {
  return `
    <details class="tech-details">
      <summary>Szczegóły techniczne</summary>
      <ul>
        ${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
    </details>
  `;
}

function formatCountPl(count, one, few, many) {
  const lastDigit = count % 10;
  const lastTwo = count % 100;
  let word = many;
  if (count === 1) {
    word = one;
  } else if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) {
    word = few;
  }
  return `${count} ${word}`;
}

function renderExpertCardsPanel(cards) {
  if (!cards.length) {
    return "";
  }

  return `
    <div class="expert-card-panel" role="group" aria-label="Własne opracowania krok po kroku">
      <div class="expert-card-panel-header">
        <h3>Własne opracowania krok po kroku</h3>
        <p>Krótkie instrukcje napisane własnymi słowami: problem, kroki, dokumenty, ryzyka i potwierdzenie wykonania. Nie kopiują artykułów ngo.pl.</p>
      </div>
      <div class="expert-card-list">
        ${cards
          .map(
            (card) => `
              <article class="expert-card">
                <strong>${escapeHtml(card.title)}</strong>
                <p>${escapeHtml(card.ownOperationalSummary)}</p>
                <div class="source-flags">
                  <span>własne opracowanie</span>
                  <span>do sprawdzenia w źródłach: ${card.primarySourcesToVerify.length}</span>
                </div>
                ${renderTechDetails([`karta ngOS: ${card.id}`, `embedding: ${card.canEmbed ? "dozwolony" : "zablokowany"}`])}
              </article>
            `
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderWorkflowActions(node) {
  if (!node.ragEnabled || getSourcesForNode(node).length === 0) {
    return "";
  }

  return `
    <section class="workflow-actions-panel" aria-label="Działania na podstawie wiedzy">
      <div class="workflow-actions-header">
        <div>
          <h2>Co możesz zrobić z tą wiedzą?</h2>
          <p>Przyciski pokazują podgląd z gotowego szablonu na tym urządzeniu. Nic nie jest wysyłane, nie działa tu sztuczna inteligencja i to nie jest porada prawna.</p>
        </div>
      </div>
      <div class="workflow-action-row">
        ${Object.entries(RAG_ACTION_LABELS)
          .map(
            ([mode, label]) => `
              <button class="workflow-action-button" type="button" data-action="mock-rag-${escapeHtml(mode)}" data-node-id="${escapeHtml(node.id)}">
                ${escapeHtml(label)}
              </button>
            `
          )
          .join("")}
      </div>
      ${renderMockRagPreview(node)}
    </section>
  `;
}

function renderMockRagPreview(node) {
  if (!state.ragPreview || state.ragPreview.nodeId !== node.id) {
    return `
      <div class="mock-rag-empty">
        Wybierz działanie, żeby zobaczyć podgląd planu opartego na źródłach tej strony.
      </div>
    `;
  }

  const template = getPrimaryWorkflowTemplateForNode(node);
  const sources = getSourcesForNode(node);
  const sourceWarnings = getSourceWarningsForNode(node, sources);
  const mode = state.ragPreview.mode;
  const modeLabel = RAG_ACTION_LABELS[mode] || "Podgląd";
  const ragAnswer = buildMockRagAnswer(node, template, sources, mode, sourceWarnings);

  return `
    <div class="mock-rag-output" aria-live="polite">
      <div class="mock-rag-output-header">
        <span>${escapeHtml(modeLabel)}</span>
        <h3>Podgląd planu na podstawie źródeł tej strony</h3>
        <p>${escapeHtml(template.title)}. To gotowy szablon, a nie odpowiedź sztucznej inteligencji.</p>
      </div>
      ${renderAuthorityCoverage(ragAnswer)}
      ${renderMockRagModeBody(template, mode)}
      <div class="runtime-proof-panel">
        <h4>Stan przygotowania</h4>
        <ul>
          <li>podpięte źródła: ${sources.length}</li>
          <li>lista kroków przygotowana: ${mode === "checklist" || mode === "workflow" ? "tak" : "nie"}</li>
          <li>termin ustawiony: nie – decyzja należy do Ciebie</li>
          <li>dokument utworzony: nie – to wersja pokazowa</li>
        </ul>
      </div>
      ${
        sourceWarnings.length
          ? `<div class="source-warning-panel"><h4>Na co uważać</h4><ul>${sourceWarnings
              .map((warning) => `<li>${escapeHtml(warning)}</li>`)
              .join("")}</ul></div>`
          : ""
      }
    </div>
  `;
}

function renderAuthorityCoverage(ragAnswer) {
  return `
    <div class="authority-coverage-panel">
      <h4>Odpowiedź opiera się na</h4>
      <p>${escapeHtml(ragAnswer.answer)}</p>
      <div class="source-flags">
        <span>rodzaj pytania: ${escapeHtml(RAG_QUERY_MODE_LABELS[ragAnswer.mode] || ragAnswer.mode)}</span>
        <span>pewność: ${escapeHtml(CONFIDENCE_LABELS[ragAnswer.confidence] || ragAnswer.confidence)}</span>
        <span>przepisy prawa: ${ragAnswer.sourceCoverage.primaryLaw}</span>
        <span>urzędowe: ${ragAnswer.sourceCoverage.officialGovernment + ragAnswer.sourceCoverage.officialProgram}</span>
        <span>eksperckie: ${ragAnswer.sourceCoverage.sectorExpert}</span>
        <span>wewnętrzne: ${ragAnswer.sourceCoverage.internal}</span>
      </div>
      <ul class="citation-list">
        ${ragAnswer.citations
          .slice(0, 5)
          .map(
            (citation) => `
              <li>
                <strong>${escapeHtml(citation.title)}</strong>
                <span>${escapeHtml(citation.publisher)} · ${escapeHtml(SOURCE_AUTHORITY_LABELS[citation.authorityTier] || citation.authorityTier)} · ${escapeHtml(SOURCE_ROLE_LABELS[citation.sourceRole] || citation.sourceRole)}</span>
              </li>
            `
          )
          .join("")}
      </ul>
    </div>
  `;
}

function renderMockRagModeBody(template, mode) {
  if (mode === "documents") {
    return renderPreviewList("Wymagane dokumenty", template.requiredDocuments);
  }
  if (mode === "risk") {
    return renderPreviewList("Ryzyka do sprawdzenia", template.risks);
  }
  if (mode === "proof") {
    return renderPreviewList("Dowody wykonania", template.runtimeProof);
  }
  if (mode === "workflow") {
    return `
      ${renderPreviewList("Kroki planu", template.steps)}
      ${renderPreviewList("Terminy", template.deadlines)}
    `;
  }
  return renderPreviewList("Checklista", template.steps);
}

function renderPreviewList(title, items) {
  return `
    <div class="preview-list">
      <h4>${escapeHtml(title)}</h4>
      <ol>
        ${(items || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ol>
    </div>
  `;
}

function buildMockRagAnswer(node, template, sources, mode, warnings) {
  const retrievalMode = getRetrievalModeForAction(mode, node);
  const requiredTiers = getRequiredAuthorityTiers(retrievalMode);
  const hasRequiredAuthority = sources.some((source) =>
    requiredTiers.includes(getSourceAuthorityTier(source))
  );
  const sourceCoverage = getSourceCoverage(sources);

  return {
    mode: retrievalMode,
    answer: hasRequiredAuthority
      ? `Ten podgląd opiera się na źródłach odpowiednich dla tego rodzaju pytania: ${requiredTiers
          .map((tier) => SOURCE_AUTHORITY_LABELS[tier] || tier)
          .join(", ")}. ngo.pl służy tu jako poradnik albo spis ogłoszeń.`
      : `Brakuje źródeł odpowiednich dla pytania typu „${RAG_QUERY_MODE_LABELS[retrievalMode] || retrievalMode}”. Traktuj wynik jako orientacyjny.`,
    citations: sources.map((source) => ({
      title: source.title,
      url: source.url,
      publisher: source.publisher,
      authorityTier: getSourceAuthorityTier(source),
      sourceRole: source.sourceRole
    })),
    sourceCoverage,
    confidence: getMockConfidence(sourceCoverage, warnings, hasRequiredAuthority),
    warnings,
    suggestedWorkflow: template,
    runtimeProof: buildRuntimeProofItems(node, template, sources, mode)
  };
}

function getRetrievalModeForAction(mode, node) {
  if (mode === "risk") {
    return "risk-review";
  }
  if ((node.topicIds || []).some((topicId) => ["cit8", "statut", "sprawozdanie-finansowe", "ochrona-danych"].includes(topicId))) {
    return mode === "workflow" || mode === "checklist" || mode === "documents"
      ? "legal-obligation"
      : "workflow";
  }
  if ((node.topicIds || []).some((topicId) => ["fundusze", "wniosek-grantowy"].includes(topicId))) {
    return "funding";
  }
  if (mode === "workflow" || mode === "checklist" || mode === "documents") {
    return "workflow";
  }
  return "orientation";
}

function getRequiredAuthorityTiers(mode) {
  if (mode === "legal-obligation") {
    return ["primary-law", "official-government"];
  }
  if (mode === "funding") {
    return ["official-program", "portal-index", "sector-expert"];
  }
  if (mode === "orientation" || mode === "expert-explanation") {
    return ["sector-expert", "portal-index", "official-government", "primary-law"];
  }
  if (mode === "internal-document") {
    return ["organization-internal"];
  }
  return ["sector-expert", "portal-index", "official-government", "official-program", "primary-law", "organization-internal"];
}

function getSourceCoverage(sources) {
  return sources.reduce(
    (coverage, source) => {
      const tier = getSourceAuthorityTier(source);
      if (tier === "primary-law") coverage.primaryLaw += 1;
      if (tier === "official-government") coverage.officialGovernment += 1;
      if (tier === "official-program") coverage.officialProgram += 1;
      if (tier === "sector-expert" || tier === "portal-index" || tier === "sector-portal") coverage.sectorExpert += 1;
      if (tier === "organization-internal") coverage.internal += 1;
      return coverage;
    },
    {
      primaryLaw: 0,
      officialGovernment: 0,
      officialProgram: 0,
      sectorExpert: 0,
      internal: 0
    }
  );
}

function getMockConfidence(sourceCoverage, warnings, hasRequiredAuthority) {
  if (!hasRequiredAuthority || warnings.some((warning) => warning.includes("Brakuje"))) {
    return "low";
  }
  if (sourceCoverage.primaryLaw + sourceCoverage.officialGovernment + sourceCoverage.officialProgram > 0) {
    return warnings.length ? "medium" : "high";
  }
  return "medium";
}

function buildRuntimeProofItems(node, template, sources, mode) {
  const sourceIds = sources.map((source) => source.id);
  return [
    {
      id: `${node.id}-sources-attached`,
      createdAt: new Date().toISOString(),
      action: "source-attached",
      sourceIds,
      topicId: template.topicId,
      workflowId: template.id,
      status: sourceIds.length ? "done" : "blocked"
    },
    {
      id: `${node.id}-${mode}-generated`,
      createdAt: new Date().toISOString(),
      action: mode === "risk" ? "risk-marked" : mode === "documents" ? "document-created" : "workflow-created",
      sourceIds,
      topicId: template.topicId,
      workflowId: template.id,
      status: "pending"
    }
  ];
}

function renderBreadcrumb() {
  const path = getNodePath(state.activeNodeId);
  document.querySelectorAll('.club-navigation [data-node-id]').forEach((link) => {
    if (path.some((node) => node.id === link.dataset.nodeId)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelector('.top-actions [data-action="back"]').disabled = window.RCS_NAV ? state.navigationDepth <= 0 : state.history.length <= 1;
  document.querySelector('.top-actions [data-action="higher"]').disabled = !parentIndex.has(state.activeNodeId);
  elements.breadcrumb.innerHTML = path
    .map((node, index) => {
      const isLast = index === path.length - 1;
      if (isLast) {
        return `<span>${escapeHtml(node.label)}</span>`;
      }
      return `<button type="button" data-action="navigate" data-source="breadcrumb" data-node-id="${escapeHtml(node.id)}">${escapeHtml(node.label)}</button><span>/</span>`;
    })
    .join("");
}

function renderFrequentSection() {
  const frequent = getFrequentShortcuts();
  if (
    !state.adaptiveSettings.enabled ||
    !state.adaptiveSettings.showFrequentSection ||
    getTotalInteractions() < MIN_INTERACTIONS_FOR_ADAPTIVE_BEHAVIOR ||
    frequent.length === 0
  ) {
    elements.frequentSection.classList.remove("is-visible");
    elements.frequentSection.innerHTML = "";
    return;
  }

  elements.frequentSection.classList.add("is-visible");
  elements.frequentSection.innerHTML = `
    <summary>Często używane</summary>
    <ul class="frequent-list">
      ${frequent
        .map((node) => {
          const parentLabel = getFrequentParentLabel(node);
          return `
            <li>
              <button class="frequent-link" type="button" data-action="navigate" data-source="frequent" data-node-id="${escapeHtml(node.id)}">
                <strong>${escapeHtml(node.label)}</strong>
                ${parentLabel ? `<span>${escapeHtml(parentLabel)}</span>` : ""}
              </button>
            </li>
          `;
        })
        .join("")}
    </ul>
  `;
}

// Skróty w sekcji „Często używane”: bez strony głównej (ma stały przycisk Home)
// i bez strony, na której użytkownik właśnie jest; pozostałe miejsca uzupełnia
// kolejny węzeł z rankingu, więc sekcja nie kurczy się bez potrzeby.
function getFrequentShortcuts(limit = 3) {
  return getFrequentNodes(Number.POSITIVE_INFINITY)
    .filter((node) => node.id !== "home" && node.id !== state.activeNodeId)
    .slice(0, limit);
}

function getFrequentParentLabel(node) {
  const path = getNodePath(node.id);
  const parent = path.length > 2 ? path[path.length - 2] : null;
  return parent ? parent.label : "";
}

function getTreeOpenContext() {
  return {
    activePathIds: new Set(getNodePath(state.activeNodeId).map((node) => node.id)),
    frequentIds: new Set(getFrequentNodes().map((node) => node.id))
  };
}

function isTreeNodeOpen(node, { activePathIds, frequentIds }) {
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  if (!hasChildren || state.collapsedNodeIds.has(node.id)) {
    return false;
  }
  return (
    activePathIds.has(node.id) ||
    state.expandedNodeIds.has(node.id) ||
    (state.adaptiveSettings.enabled &&
      state.adaptiveSettings.autoExpandFrequent &&
      frequentIds.has(node.id))
  );
}

function renderMapTree(focusToggleNodeId) {
  const context = getTreeOpenContext();

  elements.mapTree.innerHTML = layerNodes
    .map((node) => renderTreeNode(node, context.activePathIds, context.frequentIds))
    .join("");

  // Drzewo jest renderowane od nowa; bez tego fokus klawiatury spada na <body>.
  if (focusToggleNodeId) {
    const toggle = Array.from(elements.mapTree.querySelectorAll(".tree-toggle")).find(
      (button) => button.dataset.nodeId === focusToggleNodeId
    );
    toggle?.focus();
  }
}

function renderTreeNode(node, activePathIds, frequentIds) {
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;
  const isOpen = isTreeNodeOpen(node, { activePathIds, frequentIds });
  const isActive = node.id === state.activeNodeId;
  const childrenId = `tree-children-${node.id}`;

  return `
    <div class="tree-node ${isOpen ? "is-open" : ""}">
      <div class="tree-line">
        ${
          hasChildren
            ? `<button class="tree-toggle" type="button" data-action="toggle-tree" data-node-id="${escapeHtml(node.id)}" aria-expanded="${isOpen}" aria-controls="${escapeHtml(childrenId)}" aria-label="${isOpen ? "Zwiń" : "Rozwiń"} ${escapeHtml(node.label)}" title="${isOpen ? "Zwiń" : "Rozwiń"} ${escapeHtml(node.label)}"><span aria-hidden="true">${isOpen ? "−" : "+"}</span></button>`
            : `<span></span>`
        }
        <button class="tree-title ${isActive ? "is-active" : ""}" type="button" data-action="navigate" data-source="layer-map" data-node-id="${escapeHtml(node.id)}">
          ${escapeHtml(node.label)}
        </button>
      </div>
      ${
        hasChildren
          ? `<div class="tree-children" id="${escapeHtml(childrenId)}">${node.children
              .map((child) => renderTreeNode(child, activePathIds, frequentIds))
              .join("")}</div>`
          : ""
      }
    </div>
  `;
}

function renderMapRelated() {
  const suggestions = getCurrentSuggestions();
  const node = getActiveNode();
  const sources = getSourcesForNode(node);

  if (suggestions.length === 0 && sources.length === 0) {
    elements.mapRelated.innerHTML = "";
    return;
  }

  elements.mapRelated.innerHTML = `
    ${
      sources.length
        ? `
          <h3>Źródła dla tej warstwy</h3>
          <div class="map-source-summary">
            <span>${formatCountPl(sources.length, "źródło", "źródła", "źródeł")}</span>
            <span>${formatCountPl(getSourcePacksForNode(node).length, "zestaw źródeł", "zestawy źródeł", "zestawów źródeł")}</span>
            <span>${formatCountPl(getWorkflowTemplatesForNode(node).length, "plan działania", "plany działania", "planów działania")}</span>
          </div>
        `
        : ""
    }
    ${suggestions.length ? "<h3>Powiązane</h3>" : ""}
    ${suggestions
      .map(
        (suggestion) => `
          <button type="button" data-action="navigate" data-source="suggestion" data-node-id="${escapeHtml(suggestion.targetNodeId)}">
            <strong>${escapeHtml(suggestion.label)}</strong><br />
            <span>${escapeHtml(suggestion.reason)}</span>
          </button>
        `
      )
      .join("")}
  `;
}

function applyRagMetadataToNodes(nodes) {
  nodes.forEach((node) => {
    if (layerNodeRagMetadata[node.id]) {
      Object.assign(node, layerNodeRagMetadata[node.id]);
    }
    if (node.children) {
      applyRagMetadataToNodes(node.children);
    }
  });
}

function normalizeExpertGuidedRagData() {
  normalizeNgosTopics();
  normalizeKnowledgeSources();
  normalizeSourcePacks();
}

function normalizeNgosTopics() {
  ngosDomainTopics.forEach((topic) => {
    const profile = topicKnowledgeProfiles[topic.id] || {};
    topic.expertSourceIds = profile.expertSourceIds || topic.expertSourceIds || [];
    topic.primarySourceIds = profile.primarySourceIds || topic.primarySourceIds || [];
    topic.checklistTemplateIds = profile.checklistTemplateIds || topic.checklistTemplateIds || [];
    topic.riskTypes = profile.riskTypes || topic.riskTypes || [];
  });
}

function normalizeKnowledgeSources() {
  knowledgeSources.forEach((source) => {
    const ngoClassification = isNgoPlSource(source)
      ? classifyNgoPlSource(source.url)
      : {};

    source.authorityTier =
      source.authorityTier ||
      ngoClassification.authorityTier ||
      mapLegacySourceTypeToAuthorityTier(source.sourceType);
    source.publisher = ngoClassification.publisher || source.publisher;
    source.licenseMode =
      source.licenseMode ||
      ngoClassification.licenseMode ||
      mapLegacyLicenseStatusToLicenseMode(source.licenseStatus, source);
    source.sourceRole =
      ngoClassification.sourceRole ||
      mapLegacySourceRole(source.sourceRole, source.authorityTier);
    source.canStoreFullText = ngoClassification.canStoreFullText ?? Boolean(source.canStoreFullText);
    source.canEmbed = ngoClassification.canEmbed ?? Boolean(source.canEmbed);
    source.canQuote = ngoClassification.canQuote ?? Boolean(source.canQuote);
    source.lastCheckedAt = source.lastCheckedAt || source.retrievedAt;
    source.workflowTemplateIds = Array.from(
      new Set([
        ...(source.workflowTemplateIds || []),
        ...getWorkflowIdsForTopicIds(source.topicIds || [])
      ])
    );
  });
}

function normalizeSourcePacks() {
  sourcePacks.forEach((pack) => {
    pack.layerNodeId = pack.layerNodeId || getLayerNodeIdForTopics(pack.topicIds || []);
    pack.requiredSources = pack.requiredSources || pack.requiredPrimarySourceIds || [];
    pack.expertContextSources = pack.expertContextSources || getExpertContextSourceIds(pack);
    pack.optionalSources = pack.optionalSources || pack.optionalContextSourceIds || [];
    pack.minimumAuthorityTierForAnswer =
      pack.minimumAuthorityTierForAnswer || inferMinimumAuthorityTierForPack(pack);
  });
}

function classifyNgoPlSource(url) {
  return {
    publisher: "ngo.pl / Stowarzyszenie Klon/Jawor",
    authorityTier: url.includes("fundusze.ngo.pl") || url.includes("wydarzenia.ngo.pl")
      ? "portal-index"
      : "sector-expert",
    licenseMode: "metadata-only",
    canStoreFullText: false,
    canEmbed: false,
    canQuote: true,
    sourceRole: inferNgoSourceRole(url)
  };
}

function inferNgoSourceRole(url) {
  if (url.includes("fundusze.ngo.pl")) {
    return "funding-index";
  }
  if (url.includes("wydarzenia.ngo.pl")) {
    return "event-index";
  }
  if (url.includes("poradnik.ngo.pl")) {
    return "expert-context";
  }
  return "domain-map";
}

function canEmbedSource(source) {
  if (source.canEmbed !== true) {
    return false;
  }
  if (getLicenseMode(source) === "full-text-allowed") {
    return true;
  }
  if (getLicenseMode(source) === "tdm-allowed" && !hasTdmReservation(source)) {
    return true;
  }
  return false;
}

function hasTdmReservation(source) {
  return getLicenseMode(source) === "tdm-reserved" || Boolean(source.tdmReserved);
}

function isNgoPlSource(source) {
  return /(^|\.)ngo\.pl\//.test(source.url || "") || /ngo\.pl/i.test(source.publisher || "");
}

function getWorkflowIdsForTopicIds(topicIds) {
  const topicSet = new Set(topicIds);
  return ngosDomainTopics
    .filter((topic) => topicSet.has(topic.id))
    .flatMap((topic) => topic.workflowTemplateIds || []);
}

function getLayerNodeIdForTopics(topicIds) {
  const topicSet = new Set(topicIds);
  return ngosDomainTopics.find((topic) => topicSet.has(topic.id))?.layerNodeId;
}

function getExpertContextSourceIds(pack) {
  const sourceIdSet = new Set(pack.sourceIds || []);
  return knowledgeSources
    .filter(
      (source) =>
        sourceIdSet.has(source.id) &&
        ["sector-expert", "portal-index"].includes(getSourceAuthorityTier(source))
    )
    .map((source) => source.id);
}

function inferMinimumAuthorityTierForPack(pack) {
  const topics = new Set(pack.topicIds || []);
  if (topics.has("cit8") || topics.has("ochrona-danych")) {
    return "official-government";
  }
  if (topics.has("statut") || topics.has("sprawozdanie-finansowe") || topics.has("krs-zmiany-formalne")) {
    return "primary-law";
  }
  if (topics.has("fundusze") || topics.has("wniosek-grantowy")) {
    return "official-program";
  }
  return "sector-expert";
}

function mapLegacySourceTypeToAuthorityTier(sourceType) {
  const map = {
    "primary-law": "primary-law",
    "official-government": "official-government",
    "official-program": "official-program",
    "sector-portal": "sector-expert",
    "organization-internal": "organization-internal",
    "editorial-context": "editorial-context"
  };
  return map[sourceType] || "editorial-context";
}

function mapLegacyLicenseStatusToLicenseMode(licenseStatus, source) {
  if (licenseStatus === "metadata-only") {
    return "metadata-only";
  }
  if (licenseStatus === "permission-required") {
    return "permission-required";
  }
  if (licenseStatus === "open" && source.canEmbed && source.canStoreFullText) {
    return "full-text-allowed";
  }
  if (licenseStatus === "internal") {
    return "permission-required";
  }
  return "unknown";
}

function mapLegacySourceRole(role, authorityTier) {
  const map = {
    "primary-evidence": "legal-basis",
    procedure: "official-procedure",
    "program-source": "official-procedure",
    "internal-record": "internal-evidence",
    context: "expert-context",
    "domain-map": "domain-map",
    "funding-index": "funding-index"
  };
  if (map[role]) {
    return map[role];
  }
  if (authorityTier === "primary-law") {
    return "legal-basis";
  }
  if (["official-government", "official-program"].includes(authorityTier)) {
    return "official-procedure";
  }
  if (authorityTier === "organization-internal") {
    return "internal-evidence";
  }
  return "expert-context";
}

function setMockRagPreview(nodeId, mode) {
  if (!nodeIndex.has(nodeId)) {
    return;
  }

  state.ragPreview = {
    nodeId,
    mode,
    generatedAt: Date.now()
  };
  trackUxEvent({ eventType: "rag_mock_action", nodeId, sourceContext: "source-evidence" });
  render();
}

// Tematy, którymi oznaczone są strony i karty, a które nie mają własnej definicji
// w ngosDomainTopics. Bez nazwy panel źródeł pokazywał surowy identyfikator.
const TOPIC_TAG_LABELS = {
  "zarzad-i-walne": "Zarząd i walne zebranie",
  uchwaly: "Uchwały",
  projekty: "Projekty",
  "wniosek-grantowy": "Wniosek grantowy",
  "retencja-dokumentow": "Przechowywanie dokumentów",
  "krs-zmiany-formalne": "Zmiany w KRS",
  partnerstwa: "Partnerstwa"
};

function getTopicLabels(topicIds) {
  const topicIndex = new Map(ngosDomainTopics.map((topic) => [topic.id, topic.label]));
  return Array.from(new Set(topicIds)).map((topicId) => topicIndex.get(topicId) || TOPIC_TAG_LABELS[topicId] || topicId);
}

function getExpertCardsForNode(node) {
  const topicIds = new Set(node.topicIds || []);
  return ngosExpertCards.filter(
    (card) => card.layerNodeIds.includes(node.id) || card.topicIds.some((topicId) => topicIds.has(topicId))
  );
}

function groupSourcesForPanel(sources) {
  return sources.reduce(
    (groups, source) => {
      const groupId = getSourcePanelGroup(source);
      groups[groupId].push(source);
      return groups;
    },
    {
      expert: [],
      official: [],
      law: [],
      internal: [],
      verify: []
    }
  );
}

function getSourcePanelGroup(source) {
  if (["permission-required", "tdm-reserved", "unknown"].includes(getLicenseMode(source))) {
    return "verify";
  }

  const authorityTier = getSourceAuthorityTier(source);
  if (authorityTier === "primary-law") {
    return "law";
  }
  if (["official-government", "official-program"].includes(authorityTier)) {
    return "official";
  }
  if (authorityTier === "organization-internal") {
    return "internal";
  }
  if (["sector-expert", "portal-index", "sector-portal"].includes(authorityTier)) {
    return "expert";
  }
  return "verify";
}

function getSourceAuthorityTier(source) {
  return source.authorityTier || mapLegacySourceTypeToAuthorityTier(source.sourceType);
}

function getLicenseMode(source) {
  return source.licenseMode || mapLegacyLicenseStatusToLicenseMode(source.licenseStatus, source);
}

function getSourcePacksForNode(node) {
  const packIds = new Set(node.sourcePackIds || []);
  const topicIds = new Set(node.topicIds || []);
  return sourcePacks.filter(
    (pack) => packIds.has(pack.id) || pack.topicIds.some((topicId) => topicIds.has(topicId))
  );
}

function getSourcesForNode(node) {
  if (!node.ragEnabled) {
    return [];
  }

  const topicIds = new Set(node.topicIds || []);
  const sourceIds = new Set();

  getSourcePacksForNode(node).forEach((pack) => {
    pack.sourceIds.forEach((sourceId) => sourceIds.add(sourceId));
  });

  knowledgeSources.forEach((source) => {
    if (source.topicIds.some((topicId) => topicIds.has(topicId))) {
      sourceIds.add(source.id);
    }
  });

  return knowledgeSources
    .filter((source) => sourceIds.has(source.id))
    .sort((a, b) => getSourceAuthorityRank(getSourceAuthorityTier(a)) - getSourceAuthorityRank(getSourceAuthorityTier(b)));
}

function getWorkflowTemplatesForNode(node) {
  if (!node.ragEnabled) {
    return [];
  }

  const workflowIds = new Set(node.workflowTemplateIds || []);
  const topicIds = new Set(node.topicIds || []);
  return workflowTemplates.filter(
    (template) => workflowIds.has(template.id) || topicIds.has(template.topicId)
  );
}

function getPrimaryWorkflowTemplateForNode(node) {
  return (
    getWorkflowTemplatesForNode(node)[0] || {
      id: "generic-workflow",
      title: "Ogólny workflow warstwy",
      topicId: "generic",
      steps: ["Wskaż źródło", "Utwórz checklistę", "Przypisz odpowiedzialność", "Zapisz dowód wykonania"],
      requiredDocuments: ["notatka robocza", "źródło", "dowód wykonania"],
      deadlines: ["termin wymaga decyzji użytkownika"],
      risks: ["brak wystarczającej podstawy źródłowej"],
      runtimeProof: ["źródło podpięte", "checklista oczekuje", "dowód wykonania oczekuje"]
    }
  );
}

function getSourceWarningsForNode(node, sources) {
  const warnings = [];
  const hasPrimaryOrOfficial = sources.some((source) =>
    ["primary-law", "official-government", "official-program"].includes(getSourceAuthorityTier(source))
  );
  const hasNgoPlContext = sources.some((source) => isNgoPlSource(source));
  const hasMetadataOnly = sources.some((source) => getLicenseMode(source) === "metadata-only");
  const hasBlockedEmbedding = sources.some((source) => !canEmbedSource(source));
  const legalLikeTopics = ["statut", "cit8", "sprawozdanie-finansowe", "krs-zmiany-formalne", "ochrona-danych"];
  const needsFormalSource = (node.topicIds || []).some((topicId) => legalLikeTopics.includes(topicId));

  if (needsFormalSource && !hasPrimaryOrOfficial) {
    warnings.push("Brakuje przepisu prawa albo źródła urzędowego. W sprawach prawnych i formalnych sam poradnik sektorowy nie wystarczy.");
  }
  if (hasNgoPlContext) {
    warnings.push("ngo.pl jest tu poradnikiem albo spisem ogłoszeń, a nie jedyną podstawą formalną.");
  }
  if (hasMetadataOnly) {
    warnings.push("Część źródeł możemy tylko opisać i podlinkować, bez kopiowania ich treści.");
  }
  if (hasBlockedEmbedding) {
    warnings.push("Części źródeł nie wolno używać do automatycznych podpowiedzi. Można do tego użyć tylko własnych opracowań albo źródeł z wyraźną zgodą lub licencją.");
  }

  return Array.from(new Set(warnings));
}

function getSourceAuthorityRank(sourceType) {
  const ranks = {
    "primary-law": 1,
    "official-government": 2,
    "official-program": 2,
    "sector-expert": 3,
    "portal-index": 3,
    "sector-portal": 3,
    "organization-internal": 4,
    "editorial-context": 5
  };
  return ranks[sourceType] || 9;
}

function renderEducationalSuggestions(suggestions) {
  if (suggestions.length === 0) {
    return "";
  }

  suggestions.forEach((suggestion) => {
    trackUxEvent({
      eventType: "suggestion_shown",
      nodeId: suggestion.targetNodeId,
      sourceContext: "suggestion"
    });
  });

  return `
    <section class="layer-educational-suggestions" aria-label="Powiązane funkcje">
      <div class="layer-educational-suggestions-header">
        <h3>Może być przydatne</h3>
        <p>Powiązane sekcje pomagające zrozumieć kontekst.</p>
      </div>
      <div class="layer-educational-suggestions-list">
        ${suggestions
          .map(
            (suggestion) => `
              <article class="layer-educational-card">
                <strong>${escapeHtml(suggestion.label)}</strong>
                <span>${escapeHtml(suggestion.reason)}</span>
                <p>${escapeHtml(suggestion.explanation)}</p>
                <div class="layer-educational-card-actions">
                  <button class="suggestion-action" type="button" data-action="navigate" data-source="suggestion" data-node-id="${escapeHtml(suggestion.targetNodeId)}">Otwórz</button>
                  <button class="suggestion-action" type="button" data-action="dismiss-suggestion" data-node-id="${escapeHtml(suggestion.targetNodeId)}">Nie pokazuj</button>
                </div>
              </article>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderUxDashboard() {
  const aggregate = state.analyticsAggregate;
  if (!aggregate) {
    elements.uxDashboard.innerHTML = `<div class="empty-state">Brak lokalnych agregatów UX.</div>`;
    return;
  }

  const counters = aggregate.counters;
  const nodeViewCount = Object.values(counters.nodeViews).reduce((sum, count) => sum + count, 0);
  const nodeOpenCount = Object.values(counters.nodeOpens).reduce((sum, count) => sum + count, 0);
  const suggestionShown = Object.values(counters.suggestionShown).reduce((sum, count) => sum + count, 0);
  const suggestionOpened = Object.values(counters.suggestionOpened).reduce((sum, count) => sum + count, 0);
  const suggestionDismissed = Object.values(counters.suggestionDismissed).reduce((sum, count) => sum + count, 0);
  const eventCount = aggregate.eventCount || 0;

  elements.uxDashboard.innerHTML = `
    <div class="metric-row"><span>Zdarzenia w agregacie</span><strong>${eventCount}</strong></div>
    <div class="metric-row"><span>Otwarcia sekcji</span><strong>${nodeOpenCount}</strong></div>
    <div class="metric-row"><span>Widoki sekcji</span><strong>${nodeViewCount}</strong></div>
    <div class="metric-row"><span>Mapa Warstw</span><strong>${counters.mapOpenCount}</strong></div>
    <div class="metric-row"><span>Home / Wróć / Wyżej</span><strong>${counters.homeUsedCount + counters.backUsedCount + counters.higherUsedCount}</strong></div>
    <div class="metric-row"><span>Podpowiedzi otwarte</span><strong>${suggestionOpened}/${suggestionShown}</strong></div>
    <div class="metric-row"><span>Podpowiedzi odrzucone</span><strong>${suggestionDismissed}</strong></div>
    <div class="metric-row"><span>Próg wysyłki</span><strong>${eventCount >= MIN_EVENTS_BEFORE_ANONYMOUS_REPORT ? "gotowy" : `${eventCount}/${MIN_EVENTS_BEFORE_ANONYMOUS_REPORT}`}</strong></div>
  `;
}

function syncSettingsControls() {
  elements.settingAdaptive.checked = state.adaptiveSettings.enabled;
  elements.settingSuggestions.checked =
    state.adaptiveSettings.enabled && state.adaptiveSettings.educationalSuggestionsEnabled;
  elements.settingSuggestions.disabled = !state.adaptiveSettings.enabled;
  elements.settingFrequent.checked =
    state.adaptiveSettings.enabled && state.adaptiveSettings.showFrequentSection;
  elements.settingFrequent.disabled = !state.adaptiveSettings.enabled;
  elements.settingAutoExpand.checked =
    state.adaptiveSettings.enabled && state.adaptiveSettings.autoExpandFrequent;
  elements.settingAutoExpand.disabled = !state.adaptiveSettings.enabled;
  elements.settingAnalytics.checked = state.analyticsSettings.enabled;
  elements.settingDemographics.checked = state.demographicSettings.enabled;
  elements.settingAge.value = state.demographicSettings.ageCohort;
  elements.settingGender.value = state.demographicSettings.genderCohort;
  elements.demographicFields.hidden = !state.demographicSettings.enabled;
  elements.demographicReconfirm.hidden = !shouldReconfirmDemographics();
}

// Szuflady Mapy i Panelu zaczynają się pod nagłówkiem, którego wysokość zależy
// od szerokości ekranu (na telefonie przyciski są w drugim rzędzie).
function trackHeaderHeight() {
  const header = document.querySelector(".app-header");
  if (!header) return;
  const update = () =>
    document.documentElement.style.setProperty("--header-height", `${Math.ceil(header.getBoundingClientRect().height)}px`);
  update();
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(update).observe(header);
  } else {
    window.addEventListener("resize", update);
  }
}

// Rendering and breakpoint changes preserve the user's map visibility choice.
function syncResponsivePanels() {
  syncMapButton();
}

function navigateTo(nodeId, sourceContext = "layer-map", options = {}) {
  if (!nodeIndex.has(nodeId)) return;

  flushDwellTime();
  if (!options.initial) window.RCS_NAV?.saveScroll(state.activeNodeId, window.scrollY || 0);
  const navigation = window.RCS_NAV?.commit(nodeId, options);
  const previousDepth = state.navigationDepth;
  if (navigation) state.navigationDepth = navigation.depth;

  if (sourceContext === "suggestion") {
    trackUxEvent({ eventType: "suggestion_opened", nodeId, sourceContext: "suggestion" });
  }

  state.activeNodeId = nodeId;
  if (!window.RCS_NAV) history.replaceState(null, "", `#${nodeId}`);
  state.activeSince = Date.now();
  openPath(nodeId);

  if (options.resetHistory) {
    state.history = [nodeId];
  } else if (state.history[state.history.length - 1] !== nodeId) {
    state.history.push(nodeId);
  }

  recordNodeOpen(nodeId, sourceContext);
  recordNodeView(nodeId, sourceContext);
  if (options.fromBrowser && navigation?.depth < previousDepth) trackUxEvent({ eventType: "back_used", nodeId, sourceContext: "breadcrumb" });
  render();
  if (nodeId === "home") elements.layerMap.scrollTop = 0;
  showPageTop();
  document.getElementById("main").focus({ preventScroll: true });
  if (options.fromBrowser && isMapDrawer()) toggleMap(false);
  const epoch = ++state.viewEpoch;
  if (navigation?.restoreScroll) requestAnimationFrame(() => {
    if (epoch === state.viewEpoch) window.scrollTo(0, window.RCS_NAV.readScroll(nodeId));
  });
}

// Nowa strona zaczyna się od góry: bez tego po stuknięciu kafla nisko na telefonie
// użytkownik lądował w środku następnej strony (zmierzone 2026-12-11: tytuł 784 px nad ekranem).
function showPageTop() {
  if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
    window.scrollTo(0, 0);
  }
}

function goBack() {
  if (window.RCS_NAV) { window.RCS_NAV.back(); return; }
  if (state.history.length <= 1) return;

  flushDwellTime();
  state.history.pop();
  const previous = state.history[state.history.length - 1];
  state.activeNodeId = previous;
  history.replaceState(null, "", `#${previous}`);
  state.activeSince = Date.now();
  openPath(previous);
  recordNodeView(previous, "breadcrumb");
  trackUxEvent({ eventType: "back_used", nodeId: previous, sourceContext: "breadcrumb" });
  render();
  showPageTop();
}

function goHigher() {
  const parentId = parentIndex.get(state.activeNodeId);
  if (!parentId) return;

  navigateTo(parentId, "breadcrumb");
  trackUxEvent({ eventType: "higher_used", nodeId: parentId, sourceContext: "breadcrumb" });
}

// On desktop the open map shares the grid; on mobile it overlays the content.
function isMapDrawer() {
  return !window.matchMedia("(min-width: 1121px)").matches;
}

function syncMapButton() {
  const mapButton = document.querySelector('.top-actions [data-action="map"]');
  const visible = elements.layerMap.classList.contains("is-open");
  mapButton?.setAttribute("aria-expanded", String(visible));
  elements.layerMap.inert = !visible;
  elements.layerMap.closest(".workspace")?.classList.toggle("map-collapsed", !visible);
}

function toggleMap(force) {
  const wasOpen = elements.layerMap.classList.contains("is-open");
  const next = typeof force === "boolean" ? force : !wasOpen;
  // Dwie szuflady naraz zasłaniają się nawzajem: otwarcie Mapy zamyka Panel.
  if (next && isMapDrawer() && elements.controlPanel.classList.contains("is-open")) togglePanel(false);
  elements.layerMap.classList.toggle("is-open", next);
  syncMapButton();
  if (!next && elements.layerMap.contains(document.activeElement)) {
    document.querySelector('.top-actions [data-action="map"]')?.focus();
  }
  if (next !== wasOpen) trackUxEvent({ eventType: next ? "map_open" : "map_close", sourceContext: "layer-map" });
}

function togglePanel(force) {
  const wasOpen = elements.controlPanel.classList.contains("is-open");
  const next = typeof force === "boolean" ? force : !wasOpen;
  const panelButton = document.querySelector('.top-actions [data-action="panel"]');
  // Otwarcie Panelu zamyka szufladę Mapy (na telefonie leżałyby jedna na drugiej).
  if (next && elements.layerMap.classList.contains("is-open")) toggleMap(false);
  elements.controlPanel.classList.toggle("is-open", next);
  panelButton?.setAttribute("aria-expanded", String(next));

  if (next && !wasOpen) {
    elements.controlPanel.querySelector("h2")?.focus();
  } else if (!next && wasOpen && elements.controlPanel.contains(document.activeElement)) {
    panelButton?.focus();
  }
  trackUxEvent({ eventType: "panel_used", sourceContext: "layer-map" });
}

function toggleTreeNode(nodeId) {
  const node = nodeIndex.get(nodeId);
  if (!node) return;

  if (isTreeNodeOpen(node, getTreeOpenContext())) {
    state.expandedNodeIds.delete(nodeId);
    state.collapsedNodeIds.add(nodeId);
  } else {
    state.collapsedNodeIds.delete(nodeId);
    state.expandedNodeIds.add(nodeId);
    recordExpand(nodeId);
  }
  renderMapTree(nodeId);
}

function openPath(nodeId) {
  getNodePath(nodeId).forEach((node) => {
    state.expandedNodeIds.add(node.id);
    state.collapsedNodeIds.delete(node.id);
  });
}

function getActiveNode() {
  return nodeIndex.get(state.activeNodeId) || layerNodes[0];
}

function getVisibleChildren(node) {
  const children = node.children || [];
  if (
    !state.adaptiveSettings.enabled ||
    !state.adaptiveSettings.autoSortTiles ||
    getTotalInteractions() < MIN_INTERACTIONS_FOR_ADAPTIVE_BEHAVIOR
  ) {
    return children;
  }
  return sortNodesAdaptively(children);
}

// Przydział pozycji z gwarancją |pozycja - indeks domyślny| <= MAX_POSITION_SHIFT.
// Dla każdej kolejnej pozycji p:
//   1. jeżeli nieumieszczony węzeł osiągnął granicę (defaultIndex === p - maxShift),
//      musi stanąć teraz - inaczej zsunąłby się dalej niż o maxShift;
//   2. w przeciwnym razie wybierany jest węzeł o najwyższym wyniku spośród tych,
//      których defaultIndex <= p + maxShift (nie awansuje dalej niż o maxShift);
//      remis rozstrzyga kolejność domyślna.
// Wcześniejsza wersja przycinała indeks rankingowy, a potem sortowała ponownie;
// remisy przyciętych indeksów przesuwały węzły o więcej niż maxShift.
function sortNodesAdaptively(nodes, maxShift = MAX_POSITION_SHIFT) {
  const entries = nodes.map((node, index) => ({
    node,
    defaultIndex: index,
    score: calculateAdaptiveScore(node)
  }));
  const placed = new Array(entries.length).fill(false);
  const result = [];

  for (let position = 0; position < entries.length; position += 1) {
    const deadlineIndex = position - maxShift;
    let chosen = -1;

    if (deadlineIndex >= 0 && !placed[deadlineIndex]) {
      chosen = deadlineIndex;
    } else {
      const lastEligible = Math.min(entries.length - 1, position + maxShift);
      for (let index = 0; index <= lastEligible; index += 1) {
        if (placed[index]) continue;
        if (chosen === -1 || entries[index].score > entries[chosen].score) {
          chosen = index;
        }
      }
    }

    placed[chosen] = true;
    result.push(entries[chosen].node);
  }

  return result;
}

// Wynik rośnie z użyciem sekcji. Priorytet systemowy wzmacnia wynik sekcji użytej,
// ale sam niczego nie przestawia: sekcja bez żadnego użycia ma wynik 0, więc kafle
// nieużywane zostają między sobą w kolejności bazowej. Wcześniej priorytet był
// doliczany zawsze i po pięciu odsłonach strony głównej przestawiał 8 z 9 kafli,
// choć użytkownik żadnego nie otworzył (§2 specyfikacji, kryterium K21-03).
function calculateAdaptiveScore(node) {
  const stats = state.adaptiveStats[node.id] || {};
  const now = Date.now();
  const recencyScore = stats.lastVisitedAt ? Math.min(1, 1 / Math.max(1, (now - stats.lastVisitedAt) / 36e5)) : 0;
  const dwellScore = Math.min(1, (stats.dwellTimeMs || 0) / 120000);
  const pinScore = stats.manuallyPinned ? 1 : 0;
  const usageScore =
    (stats.visitCount || 0) * 0.32 +
    (stats.openCount || 0) * 0.24 +
    recencyScore * 0.18 +
    dwellScore * 0.12 +
    pinScore * 1.2;

  if (usageScore === 0) return 0;
  return usageScore + (node.systemPriority || 0) * 0.5;
}

function clampAdaptivePositionShift(defaultIndex, adaptiveIndex, maxShift = MAX_POSITION_SHIFT) {
  if (adaptiveIndex < defaultIndex - maxShift) {
    return defaultIndex - maxShift;
  }
  if (adaptiveIndex > defaultIndex + maxShift) {
    return defaultIndex + maxShift;
  }
  return adaptiveIndex;
}

function getFrequentNodes(limit = 3) {
  return Array.from(nodeIndex.values())
    .filter((node) => {
      const stats = state.adaptiveStats[node.id];
      return stats && ((stats.visitCount || 0) > 1 || (stats.openCount || 0) > 1);
    })
    .sort((a, b) => calculateAdaptiveScore(b) - calculateAdaptiveScore(a))
    .slice(0, limit);
}

function getCurrentSuggestions() {
  if (
    !state.adaptiveSettings.enabled ||
    !state.adaptiveSettings.educationalSuggestionsEnabled ||
    getTotalInteractions() < MIN_INTERACTIONS_FOR_EDUCATIONAL_SUGGESTIONS
  ) {
    return [];
  }

  return getEducationalSuggestions({
    activeNodeId: state.activeNodeId,
    statsMap: state.adaptiveStats,
    relatedRules: relatedNodeRules,
    dismissedSuggestionIds: state.dismissedSuggestions,
    maxSuggestions: MAX_EDUCATIONAL_SUGGESTIONS
  });
}

function getEducationalSuggestions({
  activeNodeId,
  statsMap,
  relatedRules,
  dismissedSuggestionIds,
  maxSuggestions = MAX_EDUCATIONAL_SUGGESTIONS
}) {
  return relatedRules
    .filter((rule) => rule.sourceNodeId === activeNodeId)
    .filter((rule) => !dismissedSuggestionIds.includes(rule.targetNodeId))
    .map((rule) => {
      const targetStats = statsMap[rule.targetNodeId];
      const alreadyVisitedPenalty = targetStats?.visitCount > 2 ? 0.25 : 0;
      const recencyBonus = targetStats?.lastVisitedAt ? 0.05 : 0;
      const confidence = Math.max(0, Math.min(1, rule.weight + recencyBonus - alreadyVisitedPenalty));

      return {
        targetNodeId: rule.targetNodeId,
        label: getNodeLabel(rule.targetNodeId),
        reason: getRelationLabel(rule.relation),
        explanation: rule.explanation,
        confidence
      };
    })
    .filter((suggestion) => suggestion.confidence >= 0.45)
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, maxSuggestions);
}

function getNodeLabel(nodeId) {
  return nodeIndex.get(nodeId)?.label || nodeId;
}

function getRelationLabel(relation) {
  const labels = {
    context: "Pokazuje kontekst",
    "next-step": "Następny kontekst",
    "formal-background": "Tło formalne",
    "practical-action": "Pokazuje praktyczne zastosowanie",
    "supporting-document": "Dokumenty uzupełniające",
    "contact-path": "Ścieżka kontaktu",
    "project-extension": "Rozszerza temat"
  };
  return labels[relation] || "Powiązane z tą sekcją";
}

function dismissEducationalSuggestion(nodeId) {
  state.dismissedSuggestions = Array.from(new Set([...state.dismissedSuggestions, nodeId]));
  saveJson(STORAGE_KEYS.dismissedSuggestions, state.dismissedSuggestions);
  trackUxEvent({ eventType: "suggestion_dismissed", nodeId, sourceContext: "suggestion" });
  render();
}

function recordNodeView(nodeId, sourceContext) {
  const stats = ensureActiveStats(nodeId);
  stats.visitCount += 1;
  stats.lastVisitedAt = Date.now();
  saveJson(STORAGE_KEYS.adaptiveStats, state.adaptiveStats);
  trackUxEvent({
    eventType: "node_view",
    nodeId,
    parentNodeId: parentIndex.get(nodeId),
    depth: getNodePath(nodeId).length,
    sourceContext
  });
}

function recordNodeOpen(nodeId, sourceContext) {
  const stats = ensureActiveStats(nodeId);
  stats.openCount += 1;
  stats.lastOpenedAt = Date.now();
  saveJson(STORAGE_KEYS.adaptiveStats, state.adaptiveStats);
  trackUxEvent({
    eventType: "node_open",
    nodeId,
    parentNodeId: parentIndex.get(nodeId),
    depth: getNodePath(nodeId).length,
    sourceContext
  });
}

function recordExpand(nodeId) {
  const stats = ensureActiveStats(nodeId);
  stats.expandCount += 1;
  saveJson(STORAGE_KEYS.adaptiveStats, state.adaptiveStats);
  trackUxEvent({ eventType: "tile_expand", nodeId, sourceContext: "layer-map" });
}

function flushDwellTime() {
  if (!state.activeNodeId || !state.activeSince) return;
  const elapsed = Date.now() - state.activeSince;
  if (elapsed < 1000) return;

  const stats = ensureActiveStats(state.activeNodeId);
  stats.dwellTimeMs += Math.min(elapsed, 180000);
  saveJson(STORAGE_KEYS.adaptiveStats, state.adaptiveStats);
  addDwellBucket(state.activeNodeId, elapsed);
}

function ensureActiveStats(nodeId) {
  if (!state.adaptiveStats[nodeId]) {
    state.adaptiveStats[nodeId] = {
      nodeId,
      visitCount: 0,
      openCount: 0,
      expandCount: 0,
      dwellTimeMs: 0,
      manuallyPinned: false
    };
  }
  return state.adaptiveStats[nodeId];
}

function getTotalInteractions() {
  return Object.values(state.adaptiveStats).reduce(
    (sum, stats) => sum + (stats.visitCount || 0) + (stats.openCount || 0) + (stats.expandCount || 0),
    0
  );
}

function trackUxEvent(event) {
  if (!state.analyticsSettings.enabled || !ALLOWED_UX_EVENT_TYPES.has(event.eventType)) {
    return;
  }

  ensureAnalyticsAggregate();

  const aggregate = state.analyticsAggregate;
  aggregate.eventCount = (aggregate.eventCount || 0) + 1;
  aggregate.periodBucket = getWeekBucket(new Date());
  aggregate.deviceClass = getDeviceClass();
  aggregate.viewportBucket = getViewportBucket();
  aggregate.demographicCohort = getDemographicCohort();

  const counters = aggregate.counters;
  incrementCounterForEvent(counters, event);
  saveJson(STORAGE_KEYS.analyticsAggregate, aggregate);
}

function ensureAnalyticsAggregate() {
  if (state.analyticsAggregate) {
    return state.analyticsAggregate;
  }

  state.analyticsAggregate = {
    schemaVersion: 1,
    site: "rc-silesia",
    surface: "layer-navigator",
    periodBucket: getWeekBucket(new Date()),
    deviceClass: getDeviceClass(),
    viewportBucket: getViewportBucket(),
    eventCount: 0,
    demographicCohort: getDemographicCohort(),
    counters: {
      nodeViews: {},
      nodeOpens: {},
      tileExpands: {},
      mapOpenCount: 0,
      mapCloseCount: 0,
      backUsedCount: 0,
      homeUsedCount: 0,
      higherUsedCount: 0,
      panelUsedCount: 0,
      suggestionShown: {},
      suggestionOpened: {},
      suggestionDismissed: {},
      deadEnds: {}
    },
    dwellBuckets: {}
  };
  saveJson(STORAGE_KEYS.analyticsAggregate, state.analyticsAggregate);
  ensureSessionId();
  return state.analyticsAggregate;
}

function incrementCounterForEvent(counters, event) {
  if (event.eventType === "node_view" && event.nodeId) {
    incrementRecord(counters.nodeViews, event.nodeId);
  } else if (event.eventType === "node_open" && event.nodeId) {
    incrementRecord(counters.nodeOpens, event.nodeId);
  } else if (event.eventType === "tile_expand" && event.nodeId) {
    incrementRecord(counters.tileExpands, event.nodeId);
  } else if (event.eventType === "map_open") {
    counters.mapOpenCount += 1;
  } else if (event.eventType === "map_close") {
    counters.mapCloseCount += 1;
  } else if (event.eventType === "back_used") {
    counters.backUsedCount += 1;
  } else if (event.eventType === "home_used") {
    counters.homeUsedCount += 1;
  } else if (event.eventType === "higher_used") {
    counters.higherUsedCount += 1;
  } else if (event.eventType === "panel_used") {
    counters.panelUsedCount += 1;
  } else if (event.eventType === "suggestion_shown" && event.nodeId) {
    incrementRecord(counters.suggestionShown, event.nodeId);
  } else if (event.eventType === "suggestion_opened" && event.nodeId) {
    incrementRecord(counters.suggestionOpened, event.nodeId);
  } else if (event.eventType === "suggestion_dismissed" && event.nodeId) {
    incrementRecord(counters.suggestionDismissed, event.nodeId);
  } else if (event.eventType === "dead_end_detected" && event.nodeId) {
    incrementRecord(counters.deadEnds, event.nodeId);
  }
}

function addDwellBucket(nodeId, elapsedMs) {
  if (!state.analyticsSettings.enabled || !state.analyticsAggregate) return;
  const bucket = getDwellBucket(elapsedMs);
  state.analyticsAggregate.dwellBuckets[nodeId] ||= {};
  incrementRecord(state.analyticsAggregate.dwellBuckets[nodeId], bucket);
  saveJson(STORAGE_KEYS.analyticsAggregate, state.analyticsAggregate);
}

function getDemographicCohort() {
  if (!state.demographicSettings.enabled) {
    return undefined;
  }
  return {
    age: state.demographicSettings.ageCohort,
    gender: state.demographicSettings.genderCohort
  };
}

// Agregat ma zawsze kohortę zgodną z bieżącym ustawieniem. Bez tego wycofana albo
// usunięta kohorta zostawała w zapisanym agregacie do następnego zdarzenia (K21-25).
function syncAggregateDemographicCohort() {
  if (!state.analyticsAggregate) return;
  state.analyticsAggregate.demographicCohort = getDemographicCohort();
  saveJson(STORAGE_KEYS.analyticsAggregate, state.analyticsAggregate);
}

function shouldReconfirmDemographics() {
  if (!state.demographicSettings.enabled || !state.demographicSettings.consentedAt) {
    return false;
  }
  const ageDays = (Date.now() - state.demographicSettings.consentedAt) / 86400000;
  return ageDays >= DEMOGRAPHIC_UX_SETTINGS_RECONFIRM_DAYS;
}

function updateAdaptiveSettings(next) {
  state.adaptiveSettings = {
    ...state.adaptiveSettings,
    ...next,
    lastUpdatedAt: Date.now()
  };
  saveJson(STORAGE_KEYS.adaptiveSettings, state.adaptiveSettings);
  render();
}

function updateDemographicSettings(next) {
  state.demographicSettings = {
    ...state.demographicSettings,
    ...next,
    updatedAt: Date.now()
  };
  saveJson(STORAGE_KEYS.demographicSettings, state.demographicSettings);
  syncAggregateDemographicCohort();
  render();
}

function resetLocalAdaptiveData() {
  localStorage.removeItem(STORAGE_KEYS.adaptiveStats);
  localStorage.removeItem(STORAGE_KEYS.adaptiveSettings);
  localStorage.removeItem(STORAGE_KEYS.dismissedSuggestions);
  state.adaptiveStats = {};
  state.dismissedSuggestions = [];
  state.adaptiveSettings = { ...DEFAULT_ADAPTIVE_SETTINGS, lastUpdatedAt: Date.now() };
  ensureActiveStats(state.activeNodeId);
  render();
}

function resetLocalAnonymousAnalyticsData() {
  localStorage.removeItem(STORAGE_KEYS.analyticsAggregate);
  sessionStorage.removeItem(STORAGE_KEYS.analyticsSessionId);
  state.analyticsAggregate = null;
  if (state.analyticsSettings.enabled) {
    ensureAnalyticsAggregate();
  }
  render();
}

function resetDemographicUxSettings() {
  localStorage.removeItem(STORAGE_KEYS.demographicSettings);
  state.demographicSettings = { ...DEFAULT_DEMOGRAPHIC_UX_SETTINGS };
  syncAggregateDemographicCohort();
  render();
}

function getNodePath(nodeId) {
  const path = [];
  let currentId = nodeId;
  while (currentId) {
    const node = nodeIndex.get(currentId);
    if (node) {
      path.unshift(node);
    }
    currentId = parentIndex.get(currentId);
  }
  return path;
}

function incrementRecord(record, key) {
  record[key] = (record[key] || 0) + 1;
}

function getDwellBucket(ms) {
  const seconds = ms / 1000;
  if (seconds < 5) return "0-5s";
  if (seconds < 20) return "5-20s";
  if (seconds < 60) return "20-60s";
  if (seconds < 180) return "1-3m";
  return "3m+";
}

function getDeviceClass() {
  const width = window.innerWidth;
  if (width < 720) return "mobile";
  if (width < 1080) return "tablet";
  return "desktop";
}

function getViewportBucket() {
  const width = window.innerWidth;
  if (width < 720) return "small";
  if (width < 1280) return "medium";
  return "large";
}

function getWeekBucket(date) {
  const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utcDate - yearStart) / 86400000 + 1) / 7);
  return `${utcDate.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function ensureSessionId() {
  if (!sessionStorage.getItem(STORAGE_KEYS.analyticsSessionId)) {
    const randomId =
      globalThis.crypto?.randomUUID?.() ||
      `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem(STORAGE_KEYS.analyticsSessionId, randomId);
  }
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function safeHttpsUrl(value) {
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;
    return url.protocol === "https:" ? url.href : null;
  } catch { return null; }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
