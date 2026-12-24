import type { Locale } from "./config";

export type FlagshipChapter = {
  num: string;
  tab: string;
  meta: string;
  heading: string;
  desc: string;
  cardTitle: string;
  cardMeta: string;
  cardPill: string;
  href: string;
  image: string;
};

export type FlagshipSubpageKey =
  | "discover"
  | "explore"
  | "groups"
  | "messages"
  | "connections"
  | "profile"
  | "safety";

export type FlagshipSubpageItem = {
  key: FlagshipSubpageKey;
  tab: string;
  href: string;
  image: string;
  badge: string;
  kicker: string;
  title: string;
  desc: string;
  highlights: readonly [readonly [string, string], readonly [string, string], readonly [string, string], readonly [string, string]];
};

export type FlagshipLandingCopy = {
  hudTag: string;
  hudTitle: string;
  hudSession: string;
  hudLoc: string;
  hudGoing: string;
  hudPaceLabel: string;
  hudFitLabel: string;
  hudTimeLabel: string;
  wfBadge: string;
  wfTitle: string;
  wfSub: string;
  wfFloat1: string;
  wfFloat2: string;
  pDiscover: string;
  pOptIn: string;
  pRadar: string;
  pDist: string;
  pConnect: string;
  pSessions: string;
  pOpen: string;
  pTonight: string;
  pSessionName: string;
  pSessionMeta: string;
  pSquad: string;
  pSpotsOpen: string;
  pSpotsFull: string;
  pReserve: string;
  pConfirmed: string;
  pMessages: string;
  pOnline: string;
  chat1: string;
  chatYou: string;
  chatJustNow: string;
  chat2: string;
  chat3: string;
  qr1: string;
  qr2: string;
  fDiscover: string;
  fGroups: string;
  fMessages: string;
  exBadge: string;
  exTitle: string;
  exSub: string;
  openSectionCta: string;
  bBadge: string;
  bTitle: string;
  b1Kicker: string;
  b1Title: string;
  b1Desc: string;
  b1Msg1Author: string;
  b1Msg1Text: string;
  b1Unread: string;
  b1Msg2Author: string;
  b1Msg2Text: string;
  b1Live: string;
  b2Kicker: string;
  b2Title: string;
  b2Desc: string;
  b2StatNum: string;
  b2StatSuffix: string;
  b3Kicker: string;
  b3Title: string;
  b3Desc: string;
  b4Kicker: string;
  b4Title: string;
  b4Desc: string;
  safetyBadges: readonly [string, string, string, string];
  closeTitleStart: string;
  closeTitleAccent: string;
  closeSub: string;
  closeCta: string;
  chapters: readonly [
    FlagshipChapter,
    FlagshipChapter,
    FlagshipChapter,
    FlagshipChapter,
    FlagshipChapter,
  ];
  subpages: readonly FlagshipSubpageItem[];
};

const EN_COPY: FlagshipLandingCopy = {
  hudTag: "Live morning session",
  hudTitle: "Every workout feels stronger when you don’t train alone.",
  hudSession: "Sunrise Track 10K",
  hudLoc: "1.2 km away · Open Squad",
  hudGoing: "4 / 6 Going",
  hudPaceLabel: "Pace /km",
  hudFitLabel: "Level fit",
  hudTimeLabel: "Tomorrow",
  wfBadge: "Connected experience",
  wfTitle: "From first match to game time.",
  wfSub: "Discover compatible partners nearby, lock in your spot in a session, and coordinate seamlessly in real-time group chat.",
  wfFloat1: "96% Level & Pace Fit",
  wfFloat2: "Live Team Messaging",
  pDiscover: "Discover Partners",
  pOptIn: "Opt-in Radar",
  pRadar: "12 athletes within 5 km",
  pDist: "1.4 km away · Verified",
  pConnect: "Connect & Invite",
  pSessions: "Groups & Sessions",
  pOpen: "Open RSVP",
  pTonight: "Tonight · 19:30",
  pSessionName: "Sunset Glass Padel 2v2",
  pSessionMeta: "Panoramic Court 3 · Intermediate+",
  pSquad: "Squad Status",
  pSpotsOpen: "3 / 4",
  pSpotsFull: "4 / 4 ✓",
  pReserve: "Reserve Last Spot",
  pConfirmed: "Spot Confirmed · Open Chat",
  pMessages: "Direct & Group Chat",
  pOnline: "3 Online",
  chat1: "Court 3 is booked! Warmup 15 min early?",
  chatYou: "You · 18:12",
  chatJustNow: "You · Just now",
  chat2: "Count me in! Just locked the 4th spot.",
  chat3: "All 4 confirmed — see you at 19:15!",
  qr1: "On my way!",
  qr2: "Bringing extra water",
  fDiscover: "Discover",
  fGroups: "Groups & Sessions",
  fMessages: "Messages",
  exBadge: "Every part of Athleza",
  exTitle: "One seamless platform from discovery to post-session chat.",
  exSub: "Explore every area of the platform — fast, cohesive, and tailored to real athletes.",
  openSectionCta: "Open section",
  bBadge: "Designed for real sports",
  bTitle: "Everything you need. Nothing in the way.",
  b1Kicker: "Real-time messaging",
  b1Title: "Direct chat & live session rooms that keep everyone synced.",
  b1Desc: "No bouncing between scattered chat apps — message partners directly, confirm court bookings, and coordinate inside every group.",
  b1Msg1Author: "Camille L.",
  b1Msg1Text: "“Warmup at Court 3?”",
  b1Unread: "2 new",
  b1Msg2Author: "Dawn Swim Crew",
  b1Msg2Text: "“Lane 4 reserved 07:00”",
  b1Live: "Live",
  b2Kicker: "One athletic passport",
  b2Title: "Switch seamlessly across 40+ sports in one profile.",
  b2Desc: "Set distinct skill levels for running, swimming, padel, alpine ski, cycling, and more — across 8 languages including full RTL.",
  b2StatNum: "40+",
  b2StatSuffix: "sports · 100% free",
  b3Kicker: "Groups & sessions",
  b3Title: "Recurring clubs & weekend adventures.",
  b3Desc: "Create open or private clubs, publish session RSVPs, and share updates with your crew.",
  b4Kicker: "Safety & privacy first",
  b4Title: "Always in your control. Private by default.",
  b4Desc: "Your map visibility is strictly opt-in, exact coordinates are never exposed, and every athlete has instant block and report tools.",
  safetyBadges: [
    "Opt-in Map Visibility",
    "Instant Block & Report",
    "GDPR EU Hosted",
    "8 Languages & RTL",
  ],
  closeTitleStart: "Your next crew is ",
  closeTitleAccent: "already warming up.",
  closeSub: "Join Athleza free today — find local partners, join open groups, and turn solo training into a shared habit.",
  closeCta: "Create your free account",
  chapters: [
    {
      num: "01 / 05 · RUNNING",
      tab: "Running",
      meta: "Pace-matched",
      heading: "Run together at dawn.",
      desc: "Match with runners in your neighborhood by target pace, distance, and weekly rhythm — zero guesswork before lacing up.",
      cardTitle: "Sunrise Track Interval Squad",
      cardMeta: "4 athletes confirmed · Intermediate · 4:45 /km",
      cardPill: "Join Run",
      href: "/register",
      image: "/images/landing/running.jpg",
    },
    {
      num: "02 / 05 · SWIMMING",
      tab: "Swimming",
      meta: "Discover",
      heading: "Share lanes, push every lap.",
      desc: "Discover swimmers at your exact pace in local pools and aquatic clubs, with instant mutual match approval.",
      cardTitle: "Morning Freestyle Lane Club",
      cardMeta: "4 swimmers confirmed · 1:45 /100m · Olympic Pool",
      cardPill: "Discover Swimmers",
      href: "/discover",
      image: "/images/landing/swimming.jpg",
    },
    {
      num: "03 / 05 · PADEL & TENNIS",
      tab: "Padel & Tennis",
      meta: "Explore",
      heading: "Never miss a fourth for padel.",
      desc: "Browse open public courts and doubles games near you, filter by real skill level, and fill the last spot in seconds.",
      cardTitle: "Sunset Glass Court Doubles (2v2)",
      cardMeta: "3 / 4 confirmed · Level 4.0+ · 1 spot left",
      cardPill: "Explore Courts",
      href: "/explore",
      image: "/images/landing/padel.jpg",
    },
    {
      num: "04 / 05 · ALPINE SKI",
      tab: "Alpine Ski",
      meta: "Groups",
      heading: "Carve weekends with your crew.",
      desc: "Create recurring alpine ski, trail, or climbing groups with built-in RSVPs, route notes, and shared session posts.",
      cardTitle: "Alpine Dawn Carve Crew",
      cardMeta: "3 skiers confirmed · All-mountain · Sat 07:30",
      cardPill: "Browse Groups",
      href: "/groups",
      image: "/images/landing/ski.jpg",
    },
    {
      num: "05 / 05 · CYCLING & CHAT",
      tab: "Cycling & Chat",
      meta: "Messages",
      heading: "Chat, ride & train as one crew.",
      desc: "Coordinate rides, runs, and post-session plans directly inside real-time direct and group messaging — all in one place.",
      cardTitle: "Waterfront Cycling & Run Peloton",
      cardMeta: "5 athletes active · Live Group Chat Open",
      cardPill: "Open Messages",
      href: "/messages",
      image: "/images/landing/community.jpg",
    },
  ],
  subpages: [
    {
      key: "discover",
      tab: "Discover",
      href: "/discover",
      image: "/images/landing/swimming.jpg",
      badge: "Opt-in Map · Smart Skill Matching",
      kicker: "DISCOVER PARTNERS",
      title: "Smart Partner Radar & Filtered Discovery",
      desc: "Filter by sport, level, and distance to find verified athletes near you — with an optional opt-in map layer that always keeps your exact address private.",
      highlights: [
        ["FILTERS", "Sport, skill level & schedule chips"],
        ["MATCHING", "Mutual approval before messaging"],
        ["MAP", "Strictly opt-in approximate radius"],
        ["SPEED", "Instant filter updates on desktop & mobile"],
      ],
    },
    {
      key: "explore",
      tab: "Explore",
      href: "/explore",
      image: "/images/landing/padel.jpg",
      badge: "Open Without Login · Live Public Groups",
      kicker: "EXPLORE DIRECTORY",
      title: "Browse Open Public Groups & Sessions",
      desc: "Inspect live local clubs and open sessions before creating an account — see real sports, cities, and member counts upfront.",
      highlights: [
        ["OPEN ACCESS", "Preview live sessions before signup"],
        ["40+ SPORTS", "Running, swimming, padel, ski & more"],
        ["LOCAL FOCUS", "Curated by city & real schedule"],
        ["ONE CLICK", "Jump straight into joining a crew"],
      ],
    },
    {
      key: "groups",
      tab: "Groups",
      href: "/groups",
      image: "/images/landing/ski.jpg",
      badge: "Recurring Sessions · Community Feed",
      kicker: "GROUPS & CLUBS",
      title: "Clubs, RSVPs & Shared Group Feeds",
      desc: "Organize recurring workouts, track confirmed attendees, post route updates, and comment together inside each sport group.",
      highlights: [
        ["RSVPS", "Live spot count & instant confirmation"],
        ["POSTS", "Share photos, routes & session recaps"],
        ["COMMENTS", "Threaded discussion for every event"],
        ["MANAGEMENT", "Public or private club controls"],
      ],
    },
    {
      key: "messages",
      tab: "Messages",
      href: "/messages",
      image: "/images/landing/community.jpg",
      badge: "Direct Chat · Group Session Rooms",
      kicker: "MESSAGES",
      title: "Real-Time Direct & Group Messaging",
      desc: "Clean split-view inbox for 1-to-1 partner chats and group session rooms — stay coordinated on court numbers, weather, and warmup times.",
      highlights: [
        ["REALTIME", "Instant message delivery & sync"],
        ["SPLIT INBOX", "Effortless thread switching"],
        ["MOBILE READY", "Smooth full-screen chat view"],
        ["CONTROLS", "Mute, block & report right in chat"],
      ],
    },
    {
      key: "connections",
      tab: "Connections",
      href: "/connections",
      image: "/images/landing/running.jpg",
      badge: "Mutual Approvals · Trusted Crew",
      kicker: "CONNECTIONS",
      title: "Your Trusted Sports Network",
      desc: "Review incoming partner requests, browse your active training partners by sport, and start a direct message in one tap.",
      highlights: [
        ["REQUESTS", "Accept or decline cleanly in 1 tap"],
        ["PARTNERS", "Filter friends by shared sport"],
        ["SHORTCUTS", "Jump straight to direct messages"],
        ["TRUST", "Built around mutual real-world matches"],
      ],
    },
    {
      key: "profile",
      tab: "Athlete Profile",
      href: "/profile",
      image: "/images/landing/running.jpg",
      badge: "Multi-Sport Passport · Skill Levels",
      kicker: "ATHLETE PROFILE",
      title: "Your Multi-Sport Athlete Passport",
      desc: "Set independent skill ratings for every sport you practice, share your weekly availability, and manage your public card cleanly.",
      highlights: [
        ["MULTI-SPORT", "Separate level per sport discipline"],
        ["SCHEDULE", "Morning, evening & weekend tags"],
        ["PRIVACY", "Toggle map visibility in one switch"],
        ["IDENTITY", "Clean shareable athlete card"],
      ],
    },
    {
      key: "safety",
      tab: "Safety & Privacy",
      href: "/safety",
      image: "/images/landing/swimming.jpg",
      badge: "EU Hosted · Privacy by Default",
      kicker: "SAFETY & PRIVACY",
      title: "Built Around Safety, Trust & GDPR",
      desc: "Clear community guidelines, opt-in map visibility, approximate radius only, instant blocking/reporting, and full GDPR EU hosting.",
      highlights: [
        ["OPT-IN MAP", "Hidden until you choose to appear"],
        ["MODERATION", "Fast reporting & instant blocking"],
        ["EU HOSTING", "GDPR-compliant EU infrastructure"],
        ["LANGUAGES", "8 languages with full RTL support"],
      ],
    },
  ],
};

const FR_COPY: FlagshipLandingCopy = {
  hudTag: "Session matinale en cours",
  hudTitle: "Chaque entraînement est plus fort quand on ne s’entraîne pas seul.",
  hudSession: "Run Piste 10K · Aube",
  hudLoc: "À 1,2 km · Groupe ouvert",
  hudGoing: "4 / 6 Inscrits",
  hudPaceLabel: "Allure /km",
  hudFitLabel: "Niveau",
  hudTimeLabel: "Demain",
  wfBadge: "Expérience connectée",
  wfTitle: "Du premier match au terrain.",
  wfSub: "Découvrez des partenaires compatibles autour de vous, réservez votre place et échangez en temps réel dans la messagerie.",
  wfFloat1: "96% Compatibilité Niveau",
  wfFloat2: "Messagerie de groupe active",
  pDiscover: "Découvrir",
  pOptIn: "Radar Opt-in",
  pRadar: "12 sportifs dans 5 km",
  pDist: "À 1,4 km · Profil vérifié",
  pConnect: "Se connecter & Inviter",
  pSessions: "Groupes & Sessions",
  pOpen: "Inscription libre",
  pTonight: "Ce soir · 19h30",
  pSessionName: "Padel Double 2v2 · Sunset",
  pSessionMeta: "Court Panoramique 3 · Intermédiaire+",
  pSquad: "Places",
  pSpotsOpen: "3 / 4",
  pSpotsFull: "4 / 4 ✓",
  pReserve: "Réserver la dernière place",
  pConfirmed: "Place confirmée · Ouvrir le chat",
  pMessages: "Messages directs & groupes",
  pOnline: "3 en ligne",
  chat1: "Court 3 réservé ! Échauffement 15 min avant ?",
  chatYou: "Vous · 18:12",
  chatJustNow: "Vous · À l’instant",
  chat2: "Parfait ! Je viens de prendre la 4e place.",
  chat3: "Complet à 4 — à tout à l’heure à 19h15 !",
  qr1: "J’arrive !",
  qr2: "J’apporte de l’eau",
  fDiscover: "Découvrir",
  fGroups: "Groupes & Sessions",
  fMessages: "Messages",
  exBadge: "Chaque espace d’Athleza",
  exTitle: "Une plateforme fluide de la découverte jusqu’au chat.",
  exSub: "Parcourez chaque rubrique de l’application — rapide, cohérente et pensée pour la pratique réelle.",
  openSectionCta: "Ouvrir la page",
  bBadge: "Conçu pour le vrai sport",
  bTitle: "Tout l’essentiel. Rien de superflu.",
  b1Kicker: "Messagerie temps réel",
  b1Title: "Chat direct et salons de session pour rester synchronisés.",
  b1Desc: "Plus besoin de jongler entre plusieurs applis : écrivez à vos partenaires, confirmez le terrain et coordonnez chaque sortie.",
  b1Msg1Author: "Camille L.",
  b1Msg1Text: "« Échauffement Court 3 ? »",
  b1Unread: "2 nouveaux",
  b1Msg2Author: "Club Natation",
  b1Msg2Text: "« Ligne 4 réservée 07h00 »",
  b1Live: "Actif",
  b2Kicker: "Passeport multisport",
  b2Title: "Passez librement entre 40+ sports sur un seul profil.",
  b2Desc: "Définissez votre niveau par discipline (course, natation, padel, ski, vélo…) en 8 langues dont le RTL complet.",
  b2StatNum: "40+",
  b2StatSuffix: "sports · 100% gratuit",
  b3Kicker: "Groupes & sorties",
  b3Title: "Clubs réguliers & sorties du week-end.",
  b3Desc: "Créez des clubs ouverts ou privés, gérez les inscriptions et partagez vos sorties.",
  b4Kicker: "Sécurité & confidentialité",
  b4Title: "Toujours sous votre contrôle. Privé par défaut.",
  b4Desc: "Visibilité carte strictement opt-in, aucune adresse exacte exposée, et outils de blocage/signalement immédiats.",
  safetyBadges: [
    "Carte Opt-in",
    "Blocage & Signalement",
    "Hébergé UE RGPD",
    "8 Langues & RTL",
  ],
  closeTitleStart: "Votre prochaine équipe ",
  closeTitleAccent: "s’échauffe déjà.",
  closeSub: "Rejoignez Athleza gratuitement dès aujourd’hui et transformez vos entraînements solos en rendez-vous partagés.",
  closeCta: "Créer mon compte gratuit",
  chapters: [
    {
      num: "01 / 05 · COURSE",
      tab: "Course",
      meta: "Allure adaptée",
      heading: "Courez ensemble dès l’aube.",
      desc: "Trouvez des coureurs autour de vous selon votre allure cible, distance et rythme hebdomadaire.",
      cardTitle: "Fractionné Piste Matinal",
      cardMeta: "4 athlètes confirmés · Intermédiaire · 4:45 /km",
      cardPill: "Rejoindre",
      href: "/register",
      image: "/images/landing/running.jpg",
    },
    {
      num: "02 / 05 · NATATION",
      tab: "Natation",
      meta: "Découvrir",
      heading: "Partagez la ligne d’eau.",
      desc: "Découvrez des nageurs à votre rythme dans les piscines locales avec validation mutuelle.",
      cardTitle: "Club Crawl Matinal",
      cardMeta: "4 nageurs confirmés · 1:45 /100m · Piscine Olympique",
      cardPill: "Découvrir",
      href: "/discover",
      image: "/images/landing/swimming.jpg",
    },
    {
      num: "03 / 05 · PADEL & TENNIS",
      tab: "Padel & Tennis",
      meta: "Explorer",
      heading: "Ne manquez plus jamais un 4e joueur.",
      desc: "Explorez les terrains et parties ouvertes près de chez vous par niveau réel et complétez le match en un clic.",
      cardTitle: "Double Padel Panoramique (2v2)",
      cardMeta: "3 / 4 confirmés · Niveau 4.0+ · 1 place libre",
      cardPill: "Explorer",
      href: "/explore",
      image: "/images/landing/padel.jpg",
    },
    {
      num: "04 / 05 · SKI ALPIN",
      tab: "Ski Alpin",
      meta: "Groupes",
      heading: "Partez en montagne en groupe.",
      desc: "Créez des sorties ski, trail ou escalade avec suivi des inscrits, itinéraires et fil de discussion.",
      cardTitle: "Équipe Ski Aube Alpine",
      cardMeta: "3 skieurs confirmés · All-mountain · Sam 07h30",
      cardPill: "Voir les groupes",
      href: "/groups",
      image: "/images/landing/ski.jpg",
    },
    {
      num: "05 / 05 · VÉLO & CHAT",
      tab: "Vélo & Chat",
      meta: "Messages",
      heading: "Roulez, échangez, progressez ensemble.",
      desc: "Coordonnez vos sorties vélo, running et rendez-vous directement dans la messagerie temps réel.",
      cardTitle: "Peloton Bord de Mer & Run",
      cardMeta: "5 sportifs actifs · Chat de groupe ouvert",
      cardPill: "Ouvrir les messages",
      href: "/messages",
      image: "/images/landing/community.jpg",
    },
  ],
  subpages: [
    {
      key: "discover",
      tab: "Découvrir",
      href: "/discover",
      image: "/images/landing/swimming.jpg",
      badge: "Carte Opt-in · Matching par niveau",
      kicker: "DÉCOUVRIR",
      title: "Radar Sportif & Recherche Filtrée",
      desc: "Filtrez par sport, niveau et distance pour trouver des partenaires vérifiés près de chez vous, avec carte opt-in respectueuse de votre vie privée.",
      highlights: [
        ["FILTRES", "Sport, niveau et disponibilités"],
        ["MATCHING", "Validation mutuelle avant échange"],
        ["CARTE", "Rayon approximatif strictement opt-in"],
        ["FLUIDITÉ", "Rapide sur ordinateur et mobile"],
      ],
    },
    {
      key: "explore",
      tab: "Explorer",
      href: "/explore",
      image: "/images/landing/padel.jpg",
      badge: "Ouvert sans compte · Groupes publics",
      kicker: "EXPLORER",
      title: "Annuaire Public des Groupes & Sessions",
      desc: "Consultez les clubs et sorties ouvertes avant même de créer un compte : disciplines, villes et places disponibles en direct.",
      highlights: [
        ["ACCÈS LIBRE", "Aperçu public avant inscription"],
        ["40+ SPORTS", "Course, natation, padel, ski…"],
        ["LOCAL", "Classé par ville et horaire"],
        ["SIMPLE", "Rejoignez un groupe en 1 clic"],
      ],
    },
    {
      key: "groups",
      tab: "Groupes",
      href: "/groups",
      image: "/images/landing/ski.jpg",
      badge: "Sorties régulières · Fil de club",
      kicker: "GROUPES",
      title: "Clubs, Inscriptions & Fil Communautaire",
      desc: "Organisez vos entraînements récurrents, suivez les participants confirmés et discutez directement autour de chaque sortie.",
      highlights: [
        ["INSCRIPTIONS", "Compteur de places en direct"],
        ["PUBLICATIONS", "Photos, parcours et retours"],
        ["COMMENTAIRES", "Fils clairs pour chaque session"],
        ["GESTION", "Clubs publics ou privés"],
      ],
    },
    {
      key: "messages",
      tab: "Messages",
      href: "/messages",
      image: "/images/landing/community.jpg",
      badge: "Chat direct · Salons de groupe",
      kicker: "MESSAGES",
      title: "Messagerie Directe & Salons de Groupe",
      desc: "Boîte de réception claire à deux colonnes pour coordonner horaires, terrains et échauffements en temps réel.",
      highlights: [
        ["TEMPS RÉEL", "Envoi instantané synchronisé"],
        ["VUE SCINDÉE", "Changement de fil sans latence"],
        ["MOBILE", "Navigation fluide plein écran"],
        ["SÉCURITÉ", "Blocage & signalement intégrés"],
      ],
    },
    {
      key: "connections",
      tab: "Connexions",
      href: "/connections",
      image: "/images/landing/running.jpg",
      badge: "Réseau vérifié · Demandes",
      kicker: "CONNEXIONS",
      title: "Votre Réseau de Partenaires Sportifs",
      desc: "Gérez vos demandes entrantes, retrouvez vos partenaires par sport partagé et lancez un message direct immédiatement.",
      highlights: [
        ["DEMANDES", "Accepter ou refuser en 1 geste"],
        ["PARTENAIRES", "Tri par sport en commun"],
        ["ACCÈS RAPIDE", "Raccourci direct vers le chat"],
        ["CONFIANCE", "Basé sur des échanges mutuels"],
      ],
    },
    {
      key: "profile",
      tab: "Profil Sportif",
      href: "/profile",
      image: "/images/landing/running.jpg",
      badge: "Passeport Multisport · Niveaux",
      kicker: "PROFIL SPORTIF",
      title: "Votre Passeport Athlète Multisport",
      desc: "Renseignez un niveau distinct pour chaque sport pratiqué, vos créneaux préférés et vos réglages de confidentialité.",
      highlights: [
        ["MULTISPORT", "Un niveau par discipline"],
        ["CRÉNEAUX", "Matin, soir et week-end"],
        ["CARTE", "Activation/désactivation en 1 clic"],
        ["IDENTITÉ", "Carte sportive claire et moderne"],
      ],
    },
    {
      key: "safety",
      tab: "Sécurité",
      href: "/safety",
      image: "/images/landing/swimming.jpg",
      badge: "Hébergé en UE · Privé par défaut",
      kicker: "SÉCURITÉ & RGPD",
      title: "Confiance, Confidentialité & Contrôle",
      desc: "Règles communautaires claires, carte opt-in, localisation approximative uniquement, blocage instantané et hébergement UE RGPD.",
      highlights: [
        ["CARTE OPT-IN", "Masquée tant que vous ne l’activez pas"],
        ["MODÉRATION", "Signalement rapide & blocage"],
        ["UE / RGPD", "Données hébergées en Europe"],
        ["LANGUES", "8 langues dont RTL complet"],
      ],
    },
  ],
};

const FA_COPY: FlagshipLandingCopy = {
  hudTag: "جلسه فعال صبحگاهی",
  hudTitle: "هر تمرین وقتی تنها نیستی، پرانرژی‌تر و مداوم‌تر است.",
  hudSession: "دویدن ۱۰ کیلومتر طلوع",
  hudLoc: "فاصله ۱.۲ کیلومتر · گروه باز",
  hudGoing: "۴ از ۶ نفر",
  hudPaceLabel: "سرعت /km",
  hudFitLabel: "تطابق سطح",
  hudTimeLabel: "فردا",
  wfBadge: "تجربه یکپارچه",
  wfTitle: "از اولین مچ تا لحظه شروع تمرین.",
  wfSub: "ورزشکاران هم‌سطح اطرافت را پیدا کن، جایت را در جلسه رزرو کن و مستقیم داخل چت زنده گروهی هماهنگ شو.",
  wfFloat1: "۹۶٪ تطابق سطح و سرعت",
  wfFloat2: "چت گروهی زنده فعال",
  pDiscover: "کشف هم‌تمرین",
  pOptIn: "رادار اختیاری",
  pRadar: "۱۲ ورزشکار در شعاع ۵ کیلومتر",
  pDist: "۱.۴ کیلومتر · پروفایل تاییدشده",
  pConnect: "اتصال و دعوت به تمرین",
  pSessions: "گروه‌ها و جلسات",
  pOpen: "رزرو باز",
  pTonight: "امشب · ۱۹:۳۰",
  pSessionName: "پدل دونفره غروب (2v2)",
  pSessionMeta: "زمین شیشه‌ای ۳ · سطح متوسط به بالا",
  pSquad: "وضعیت تیم",
  pSpotsOpen: "۳ از ۴ نفر",
  pSpotsFull: "۴ از ۴ تکمیل ✓",
  pReserve: "رزرو آخرین جای خالی",
  pConfirmed: "ظرفیت تکمیل شد · ورود به چت",
  pMessages: "پیام‌ها و چت گروهی",
  pOnline: "۳ نفر آنلاین",
  chat1: "زمین ۳ رزرو شد! ۱۵ دقیقه زودتر برای گرم کردن بیاییم؟",
  chatYou: "تو · ۱۸:۱۲",
  chatJustNow: "تو · همین الان",
  chat2: "حتماً! الان جای چهارم رو رزرو کردم.",
  chat3: "عالی شد — ۴ نفر تکمیلیم، ۱۹:۱۵ می‌بینمتون!",
  qr1: "تو راهم!",
  qr2: "آب اضافه میارم",
  fDiscover: "کشف هم‌تمرین",
  fGroups: "گروه‌ها و جلسات",
  fMessages: "پیام‌ها",
  exBadge: "تمام بخش‌های Athleza",
  exTitle: "یک پلتفرم یکپارچه از کشف هم‌تمرین تا چت بعد از بازی.",
  exSub: "هر بخش از سایت را ببین — سریع، هماهنگ و ساخته‌شده برای ورزشکاران واقعی.",
  openSectionCta: "باز کردن بخش",
  bBadge: "ساخته‌شده برای ورزش واقعی",
  bTitle: "هرچه لازم داری، بدون شلوغی اضافه.",
  b1Kicker: "پیام‌رسانی زنده",
  b1Title: "چت مستقیم و روم‌های گروهی که همه را هماهنگ نگه می‌دارد.",
  b1Desc: "دیگر نیازی به جابه‌جایی بین پیام‌رسان‌های پراکنده نیست — مستقیم به هم‌تمرین‌ها پیام بده، زمین را هماهنگ کن و داخل گروه در ارتباط بمان.",
  b1Msg1Author: "کامیل",
  b1Msg1Text: "«گرم کردن زمین ۳؟»",
  b1Unread: "۲ جدید",
  b1Msg2Author: "تیم شنای صبح",
  b1Msg2Text: "«لاین ۴ برای ۰۷:۰۰ رزرو شد»",
  b1Live: "زنده",
  b2Kicker: "یک پاسپورت ورزشی",
  b2Title: "بیش از ۴۰ رشته ورزشی در یک پروفایل یکپارچه.",
  b2Desc: "برای دویدن، شنا، پدل، اسکی، دوچرخه‌سواری و ده‌ها رشته دیگر سطح جداگانه ثبت کن — با پشتیبانی کامل از ۸ زبان و فارسی RTL.",
  b2StatNum: "+۴۰",
  b2StatSuffix: "رشته ورزشی · ۱۰۰٪ رایگان",
  b3Kicker: "گروه‌ها و جلسات",
  b3Title: "باشگاه‌های هفتگی و برنامه‌های آخر هفته.",
  b3Desc: "گروه باز یا خصوصی بساز، حضور و غیاب جلسات را مدیریت کن و گزارش تمرین‌ها را به اشتراک بگذار.",
  b4Kicker: "امنیت و حریم خصوصی در اولویت",
  b4Title: "همه‌چیز تحت کنترل تو؛ به‌صورت پیش‌فرض خصوصی.",
  b4Desc: "نمایش روی نقشه کاملاً اختیاری است، آدرس دقیق هرگز نمایش داده نمی‌شود و ابزار بلاک و گزارش آنی همیشه در دسترس است.",
  safetyBadges: [
    "نقشه اختیاری (Opt-in)",
    "بلاک و گزارش آنی",
    "میزبانی اروپا (GDPR)",
    "۸ زبان و فارسی RTL",
  ],
  closeTitleStart: "تیم بعدی تو ",
  closeTitleAccent: "همین الان در حال گرم کردن است.",
  closeSub: "امروز رایگان عضو Athleza شو — هم‌تمرین محلی پیدا کن، وارد گروه‌های باز شو و تمرین را به یک عادت مشترک تبدیل کن.",
  closeCta: "ساخت حساب رایگان",
  chapters: [
    {
      num: "۰۱ از ۰۵ · دویدن",
      tab: "دویدن",
      meta: "هم‌سرعت",
      heading: "با طلوع آفتاب کنار هم بدو.",
      desc: "بر اساس سرعت هدف، مسافت و برنامه هفتگی با دوندگان محله خودت مچ شو — بدون حدس و گمان قبل از تمرین.",
      cardTitle: "تیم اینتروال پیست صبحگاهی",
      cardMeta: "۴ دونده تاییدشده · سطح متوسط · سرعت ۴:۴۵ /km",
      cardPill: "عضویت در تمرین",
      href: "/register",
      image: "/images/landing/running.jpg",
    },
    {
      num: "۰۲ از ۰۵ · شنا",
      tab: "شنا",
      meta: "کشف هم‌تمرین",
      heading: "در یک لاین، هم‌ریتم شنا کن.",
      desc: "شناگران هم‌سرعتت را در استخرها و باشگاه‌های اطرافت پیدا کن و با تایید دوطرفه هم‌تمرین شو.",
      cardTitle: "کلاب کرال صبحگاهی",
      cardMeta: "۴ شناگر تاییدشده · ۱:۴۵ در ۱۰۰ متر · استخر المپیک",
      cardPill: "کشف شناگران",
      href: "/discover",
      image: "/images/landing/swimming.jpg",
    },
    {
      num: "۰۳ از ۰۵ · پدل و تنیس",
      tab: "پدل و تنیس",
      meta: "کاوش زمین‌ها",
      heading: "هیچ‌وقت برای نفر چهارم پدل معطل نشو.",
      desc: "بازی‌های دونفره باز اطرافت را بر اساس سطح واقعی فیلتر کن و آخرین جای خالی را در چند ثانیه پر کن.",
      cardTitle: "پدل دونفره زمین شیشه‌ای (2v2)",
      cardMeta: "۳ از ۴ تاییدشده · سطح 4.0+ · ۱ جای خالی",
      cardPill: "کاوش زمین‌ها",
      href: "/explore",
      image: "/images/landing/padel.jpg",
    },
    {
      num: "۰۴ از ۰۵ · اسکی آلپاین",
      tab: "اسکی آلپاین",
      meta: "گروه‌ها",
      heading: "آخر هفته‌ها با تیم خودت پیست را فتح کن.",
      desc: "گروه‌های منظم اسکی، تریل و کوهنوردی بساز؛ با مدیریت RSVP، جزئیات مسیر و پست‌های گروهی.",
      cardTitle: "تیم کاروینگ صبحگاهی آلپ",
      cardMeta: "۳ اسکی‌باز تاییدشده · شنبه ۰۷:۳۰",
      cardPill: "مشاهده گروه‌ها",
      href: "/groups",
      image: "/images/landing/ski.jpg",
    },
    {
      num: "۰۵ از ۰۵ · دوچرخه و چت",
      tab: "دوچرخه و چت",
      meta: "پیام‌ها",
      heading: "هماهنگ شو، رکاب بزن و با تیم رشد کن.",
      desc: "مسیر دوچرخه‌سواری، دویدن و قرارهای بعد از تمرین را مستقیم در چت زنده گروهی و خصوصی هماهنگ کن.",
      cardTitle: "تیم دوچرخه‌سواری و دویدن ساحلی",
      cardMeta: "۵ ورزشکار فعال · چت گروهی باز است",
      cardPill: "ورود به پیام‌ها",
      href: "/messages",
      image: "/images/landing/community.jpg",
    },
  ],
  subpages: [
    {
      key: "discover",
      tab: "کشف هم‌تمرین",
      href: "/discover",
      image: "/images/landing/swimming.jpg",
      badge: "نقشه اختیاری · مچ هوشمند سطح",
      kicker: "کشف هم‌تمرین",
      title: "رادار هوشمند و فیلتر دقیق ورزشکاران",
      desc: "بر اساس رشته، سطح مهارت و فاصله، هم‌تمرین‌های تاییدشده اطرافت را پیدا کن؛ با نقشه کاملاً اختیاری که آدرس دقیق تو را محفوظ نگه می‌دارد.",
      highlights: [
        ["فیلترها", "رشته ورزشی، سطح مهارت و زمان آزاد"],
        ["مچ دوطرفه", "تایید متقابل قبل از شروع گفتگو"],
        ["نقشه امن", "شعاع تقریبی و کاملاً اختیاری"],
        ["سرعت بالا", "فیلتر لحظه‌ای در دسکتاپ و موبایل"],
      ],
    },
    {
      key: "explore",
      tab: "کاوش باز",
      href: "/explore",
      image: "/images/landing/padel.jpg",
      badge: "باز بدون نیاز به ورود · گروه‌های زنده",
      kicker: "کاوش عمومی",
      title: "مرور گروه‌ها و جلسات باز قبل از ثبت‌نام",
      desc: "قبل از ساخت حساب، گروه‌های فعال، شهرها، رشته‌های ورزشی و تعداد اعضای واقعی هر جلسه را ببین.",
      highlights: [
        ["دسترسی باز", "مشاهده جلسات زنده بدون ثبت‌نام"],
        ["+۴۰ ورزش", "دویدن، شنا، پدل، اسکی و بیشتر"],
        ["محلی و دقیق", "دسته‌بندی‌شده بر اساس شهر و برنامه"],
        ["ورود سریع", "پیوستن به گروه تنها با یک کلیک"],
      ],
    },
    {
      key: "groups",
      tab: "گروه‌ها",
      href: "/groups",
      image: "/images/landing/ski.jpg",
      badge: "جلسات منظم · فید گروهی",
      kicker: "گروه‌ها و باشگاه‌ها",
      title: "باشگاه‌ها، RSVP و فید مشترک تمرین‌ها",
      desc: "تمرین‌های هفتگی بساز، ظرفیت تاییدشده‌ها را ببین، گزارش مسیر بگذار و زیر هر جلسه با اعضا گفتگو کن.",
      highlights: [
        ["مدیریت حضور", "شمارشگر زنده ظرفیت جلسه"],
        ["پست‌ها", "اشتراک عکس، مسیر و گزارش تمرین"],
        ["نظرات", "گفتگوی منظم زیر هر پست و برنامه"],
        ["کنترل کامل", "ساخت گروه عمومی یا خصوصی"],
      ],
    },
    {
      key: "messages",
      tab: "پیام‌ها",
      href: "/messages",
      image: "/images/landing/community.jpg",
      badge: "چت مستقیم · روم جلسات گروهی",
      kicker: "پیام‌ها",
      title: "پیام‌رسانی زنده خصوصی و گروهی",
      desc: "صندوق پیام تمیز دو‌ستونه برای چت با هم‌تمرین‌ها و روم‌های گروهی — برای هماهنگی شماره زمین، ساعت و وضعیت هوا.",
      highlights: [
        ["زنده و آنی", "ارسال و همگام‌سازی لحظه‌ای پیام"],
        ["نمای دو‌ستونه", "جابه‌جایی سریع بین گفتگوها"],
        ["موبایل‌محور", "تجربه تمام‌صفحه روان در موبایل"],
        ["کنترل امنیت", "بی‌صدا کردن، بلاک و گزارش در چت"],
      ],
    },
    {
      key: "connections",
      tab: "ارتباط‌ها",
      href: "/connections",
      image: "/images/landing/running.jpg",
      badge: "تایید متقابل · تیم مورد اعتماد",
      kicker: "ارتباط‌ها",
      title: "شبکه هم‌تمرین‌های مورد اعتماد تو",
      desc: "درخواست‌های جدید را مدیریت کن، هم‌تمرین‌هایت را بر اساس ورزش مشترک ببین و با یک کلیک پیام مستقیم بفرست.",
      highlights: [
        ["درخواست‌ها", "تایید یا رد سریع با یک کلیک"],
        ["هم‌تمرین‌ها", "فیلتر دوستان بر اساس رشته مشترک"],
        ["میانبر چت", "شروع مستقیم گفتگو از هر کارت"],
        ["اعتماد واقعی", "ساخته‌شده بر پایه ارتباط دوطرفه"],
      ],
    },
    {
      key: "profile",
      tab: "پروفایل ورزشی",
      href: "/profile",
      image: "/images/landing/running.jpg",
      badge: "پاسپورت چندورزشی · سطح مهارت",
      kicker: "پروفایل ورزشی",
      title: "پاسپورت شخصی چندورزشی تو",
      desc: "برای هر ورزشی که انجام می‌دهی سطح جداگانه تعیین کن، زمان‌های آزادت را مشخص کن و کارت ورزشی‌ات را با افتخار نشان بده.",
      highlights: [
        ["چندورزشی", "سطح مهارت مستقل برای هر رشته"],
        ["زمان‌بندی", "برچسب صبح، عصر و آخر هفته"],
        ["حریم خصوصی", "تغییر وضعیت نقشه با یک دکمه"],
        ["هویت برند", "کارت پروفایل شیک و خوانا"],
      ],
    },
    {
      key: "safety",
      tab: "امنیت و حریم خصوصی",
      href: "/safety",
      image: "/images/landing/swimming.jpg",
      badge: "میزبانی اروپا · پیش‌فرض خصوصی",
      kicker: "امنیت و حریم خصوصی",
      title: "طراحی‌شده با اولویت امنیت، اعتماد و GDPR",
      desc: "قوانین شفاف کامیونیتی، نقشه اختیاری، نمایش فقط شعاع تقریبی، بلاک و گزارش فوری و میزبانی استاندارد اروپا.",
      highlights: [
        ["نقشه اختیاری", "مخفی تا وقتی خودت فعالش کنی"],
        ["نظارت سریع", "گزارش فوری و بلاک لحظه‌ای"],
        ["استاندارد اروپا", "زیرساخت منطبق با GDPR"],
        ["چندزبانه", "پشتیبانی کامل از ۸ زبان و RTL"],
      ],
    },
  ],
};

const FLAGSHIP_BY_LOCALE: Record<Locale, FlagshipLandingCopy> = {
  en: EN_COPY,
  fr: FR_COPY,
  fa: FA_COPY,
  es: EN_COPY,
  pt: EN_COPY,
  ar: EN_COPY,
  hi: EN_COPY,
  zh: EN_COPY,
};

export function getFlagshipLandingCopy(locale: Locale): FlagshipLandingCopy {
  return FLAGSHIP_BY_LOCALE[locale] ?? EN_COPY;
}
