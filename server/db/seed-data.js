// Contenu de reference du site SONATUR (releve du 19/12/2026).
// Les champs image/pdf contiennent un nom de fichier present dans server/seed-assets/images.

import { DEFAULT_PAYMENT_SETTINGS, DEFAULT_PAYMENT_METHODS } from '../src/payment-defaults.js';

export const paymentMethods = DEFAULT_PAYMENT_METHODS;

export const settings = {
  site: {
    name: 'SONATUR',
    fullName: "Société Nationale d'Aménagement des Terrains Urbains",
    baseline: 'Bâtir dans un cadre sécurisé',
    description:
      "Société d'État créée en 1997, la SONATUR acquiert, aménage et commercialise des parcelles viabilisées et développe des projets immobiliers structurants au Burkina Faso.",
    surveyUrl: 'https://forms.office.com/r/d9B3pk0sup',
    videoUrl: 'https://youtu.be/TG6Wd15tEoQ',
    logoUrl: 'logo-sonatur.png',
  },
  home: {
    missionImage: 'produit-parcelle-1.png',
    visionImage: 'chantier-1.jpg',
    qualityImage: 'galerie-18.jpg',
    productImages: {
      parcelles: 'voirie-1.jpg',
      'maisons-residences': 'dafra-2.jpg',
      'plateaux-residentiels': 'dafra-2.jpg',
      'plateaux-bureaux': 'zafara-8.jpg',
    },
  },
  contact: {
    address: '9F4M+X6Q, Av. Kwame Nkrumah, Koulouba, Ouagadougou',
    phoneMain: '+226 25 30 17 73',
    phoneAlt: '+226 25 30 17 74',
    phoneCommercial: '+226 70 70 27 40',
    phoneCommercial2: '+226 70 67 00 97',
    tollFree: '80 00 13 84',
    whatsapp: '+22670702740',
    email: 'sonatur@sonatur.bf',
    emailAlt: 'contact@sonatur.bf',
    hours: 'Lundi au vendredi : 08h00 - 16h00',
    mapUrl: 'https://maps.app.goo.gl/XkbBFWajyXGHo72f9',
    mapEmbed: 'https://www.google.com/maps?q=SONATUR%2C%20Avenue%20Kwame%20Nkrumah%2C%20Ouagadougou&output=embed',
  },
  socials: {
    facebook: 'https://www.facebook.com/SonaturOfficiel',
    youtube: 'https://www.youtube.com/@SonaturOfficiel',
    x: 'https://x.com/SonaturBF',
  },
  hero: {
    slides: [
      {
        title: 'Bâtir dans un cadre sécurisé',
        subtitle:
          "Des parcelles viabilisées et des projets immobiliers modernes pour améliorer le cadre de vie des populations au Burkina Faso.",
        image: 'voirie-1.jpg',
        ctaLabel: 'Découvrir nos réalisations',
        ctaLink: '/realisations',
      },
      {
        title: 'Parcelles viabilisées',
        subtitle:
          'Retrouvez les sites SONATUR de Ouagadougou, Bobo-Dioulasso, Ouahigouya, Dédougou, Orodara, Garango, Tougan, Ziniaré et Silmiougou.',
        image: 'site-web.jpg',
        ctaLabel: 'Voir les parcelles',
        ctaLink: '/parcelles-viabilisees',
      },
      {
        title: 'Résidences DAFRA',
        subtitle:
          "66 villas F4 extensibles R+1 à Bindougousso, Bobo-Dioulasso. À partir de 49 080 000 F CFA TTC, paiement échelonné sur 24 mois.",
        image: 'dafra-2.jpg',
        ctaLabel: 'Découvrir les Résidences DAFRA',
        ctaLink: '/actualites/la-commercialisation-des-villas-des-residences-dafra-est-officiellement-ouverte',
      },
      {
        title: 'ZAFARA PLAZZA',
        subtitle:
          'Un complexe immobilier moderne porté par la SONATUR et Reliance West Africa à Ouaga 2000.',
        image: 'zafara-8.jpg',
        ctaLabel: 'En savoir plus',
        ctaLink: '/actualites/complexe-immobilier-zafara-plazza',
      },
    ],
  },
  stats: [
    { value: '1997', label: 'Année de création de la SONATUR' },
    { value: '16', label: 'Sites aménagés à travers le pays' },
    { value: '500', label: 'Titres fonciers remis à Silmiougou et Ziniaré' },
    { value: 'ISO 9001', label: 'Certifiée en mars 2026' },
  ],
  payments: DEFAULT_PAYMENT_SETTINGS,
};

export const pages = [
  {
    slug: 'presentation',
    title: 'Présentation',
    subtitle: "Qui sommes-nous ?",
    intro: "La Société Nationale d'Aménagement des Terrains Urbains, bras technique de l'État burkinabè en matière d'aménagement urbain.",
    image: 'site-amenage-2.jpg',
    pdf: null,
    body: [
      "Créée par décret n°97-426/PRES/PM/MIHU du 13 octobre 1997, la Société Nationale d'Aménagement des Terrains Urbains (SONATUR) est une Société d'État dont le capital social, initialement fixé à dix millions (10 000 000) de francs CFA, a été porté à trois milliards (3 000 000 000) de francs CFA le 18 octobre 2000. Son capital est entièrement détenu par l'État burkinabè.",
      "La création de la SONATUR répond à la volonté du Gouvernement de renforcer la mise en œuvre de sa politique en matière d'habitat et d'aménagement urbain, de favoriser l'intervention du secteur privé dans le domaine immobilier et de contribuer à l'amélioration du cadre de vie des populations.",
      "Bras technique de l'État dans le domaine de l'aménagement urbain, la SONATUR a pour principale mission d'acquérir, d'aménager et de commercialiser des parcelles viabilisées, tout en contribuant au développement de projets immobiliers structurants. Elle participe ainsi à la mise à disposition d'espaces aménagés et de solutions immobilières répondant aux besoins des populations, des entreprises et des institutions.",
      "Dans le cadre de son Plan stratégique de développement 2022-2026, la SONATUR s'est engagée dans une dynamique de modernisation et de transformation visant notamment à renforcer son positionnement en tant qu'aménageur-développeur immobilier, tout en consolidant ses missions traditionnelles. Cette dynamique s'accompagne du développement de nouveaux produits et projets immobiliers, ainsi que du renforcement de son identité institutionnelle et de la qualité de son service.",
      "Soucieuse de placer la satisfaction de ses clients au cœur de son action, la SONATUR s'est également engagée dans une démarche permanente d'amélioration de ses processus et de ses prestations. Cette démarche a abouti, en mars 2026, à l'obtention de la certification ISO 9001:2015, consacrant la conformité de son système de management de la qualité aux exigences de cette norme internationale.",
      "À travers cette certification, la SONATUR réaffirme son engagement à améliorer continuellement ses services, à mieux prendre en compte les attentes de toutes les parties intéressées et à renforcer la confiance de ses clients et partenaires.",
      "Forte de son expérience, de son ancrage institutionnel et de sa nouvelle dynamique de transformation, la SONATUR poursuit sa mission avec l'ambition de contribuer durablement à un aménagement urbain maîtrisé, au développement immobilier et à l'amélioration du cadre de vie au Burkina Faso.",
    ],
  },
  {
    slug: 'mot-du-dg',
    title: 'Mot du Directeur Général',
    subtitle: 'Camarade Boureima OUATTARA, Directeur Général de la SONATUR',
    intro: "Chers internautes, la SONATUR est heureuse de mettre à votre disposition cette plateforme web, outil de communication et de partage d'informations sur ses activités.",
    image: 'photo-dg.jpg',
    pdf: null,
    body: [
      "Chers internautes,",
      "La Société Nationale d'Aménagement des Terrains Urbains (SONATUR), soucieuse de répondre aux besoins sans cesse croissants d'informations de sa clientèle et des populations, est heureuse de mettre à votre disposition cette plateforme web. Il s'agit d'un important outil de communication qui se veut être un canal de diffusion et de partage d'informations sur les activités de la société. Il entend aussi promouvoir l'image de marque de la SONATUR en tant que Société d'État qui prône les valeurs sociales inhérentes aux Burkinabè.",
      "En ma qualité de Directeur Général, je me réjouis de l'existence de ce site web qui s'inscrit dans un ambitieux programme de modernisation des services offerts par la SONATUR.",
      "Il me plaît alors de rappeler ici que depuis sa création, la SONATUR travaille au profit des populations pour planifier, développer et gérer les terrains urbains. Répondre aux attentes des populations est notre principale mission.",
      "Pour ce faire, nous voulons continuer de mettre à la disposition des Burkinabè des cadres de vie sécurisés qui correspondent à leurs besoins actuels et qui respectent l'environnement.",
      "Aujourd'hui, forte de ses vingt-cinq ans dans l'aménagement urbain, la SONATUR est résolument engagée dans une démarche de transparence et de collaboration.",
      "La mutation structurelle actuelle suite à l'adoption de son plan stratégique de développement qui court jusqu'à l'horizon 2026 renforce notre conviction que l'institution doit se doter d'instruments efficients pour mieux réaliser la politique gouvernementale en matière d'aménagement urbain.",
      "Le défi majeur de la SONATUR est, d'une part, d'aménager des parcelles pour bâtir des logements décents à travers une planification urbaine futuriste et maîtrisée et, d'autre part, d'accroître sa viabilité et de générer des performances économiques et financières conformément à la mission à lui assignée par le gouvernement.",
      "À cet effet, la SONATUR va passer de son statut actuel de lotisseur à celui d'acteur qui réalise des modèles d'aménagement urbain plus innovants. En outre, elle entend développer des partenariats B to B structurés et équilibrés, tout en garantissant une gouvernance vertueuse.",
      "En définitive, ce site web est conçu pour être une fenêtre ouverte sur nos activités, nos projets et nos ambitions. Vous y trouverez donc des informations détaillées sur la vie de la SONATUR, ses projets en cours, les opportunités d'investissement et des ressources utiles.",
      "À travers ce portail, nous souhaitons également instaurer un dialogue constructif avec vous, chers citoyens, partenaires et investisseurs. N'hésitez donc pas à nous contacter via les différents moyens mis à votre disposition sur ce site. Ensemble, nous pouvons bâtir des espaces urbains plus prospères et inclusifs.",
      "Nous prenons l'engagement de mettre à jour régulièrement les données du site et nous espérons vos visites régulières afin de découvrir nos projets et de vous engager avec nous dans cette noble mission d'aménagement du territoire. Nous comptons sur vos précieux avis, suggestions et préoccupations pour améliorer et mieux vous servir.",
      "Ce site web est le vôtre. Faites-en bon usage !",
      "Directeur Général de la SONATUR",
      'Camarade Boureima OUATTARA',
    ],
  },
  {
    slug: 'qualite',
    title: 'Politique qualité',
    subtitle: 'Un système de management de la qualité conforme à la norme ISO 9001:2015',
    intro: "La SONATUR s'engage à améliorer continuellement ses services et à renforcer la confiance de ses clients et partenaires.",
    image: 'galerie-18.jpg',
    pdf: 'politique-qualite.pdf',
    body: [
      "Créée en 1997, la Société Nationale d'Aménagement des Terrains Urbains (SONATUR) a pour mission l'aménagement et la commercialisation de parcelles viabilisées. L'adoption de notre Plan Stratégique de Développement 2022-2026 a ancré notre vision vers la consolidation de notre position actuelle dans le domaine de l'aménagement tout en intégrant progressivement le développement immobilier.",
      "Pour soutenir cette vision et répondre aux défis que représente la forte demande dans le secteur immobilier, nous avons défini les axes stratégiques suivants :",
      "Abandonner la logique actuelle de lotissement en faveur de modèles d'aménagement urbain plus innovants à adapter aux évolutions du marché.",
      "Intégrer l'activité de développement immobilier, de manière progressive et partielle, et développer des partenariats B to B structurés et équilibrés.",
      "Refondre les moyens, les capacités, les politiques, les processus opérationnels et le dispositif de gouvernance de la SONATUR.",
      "Les objectifs qualité afférents aux axes stratégiques seront révisés périodiquement lors de nos revues de direction en tenant compte de l'évolution de notre contexte et des exigences applicables.",
      "Aussi, je m'engage à mettre à disposition les ressources afin que notre système de management de la qualité (SMQ) soit conforme et qu'il contribue efficacement à l'amélioration continue de nos performances et à la réalisation de notre vision.",
      "J'exhorte par conséquent tout le personnel à s'approprier cette politique qualité et à s'impliquer sans réserve pour assurer la satisfaction de nos clients et la confiance de nos parties prenantes.",
    ],
  },
  {
    slug: 'politique-rse',
    title: 'Politique RSE',
    subtitle: 'Responsabilité sociétale des entreprises',
    intro: "Depuis sa création en 1997, la SONATUR intègre des pratiques responsables et durables dans sa mission d'aménagement et de commercialisation de parcelles viabilisées.",
    image: 'galerie-20.jpg',
    pdf: null,
    body: [
      "Depuis sa création en 1997, la Société Nationale d'Aménagement des Terrains Urbains (SONATUR) s'est engagée à répondre aux besoins de la société tout en intégrant des pratiques responsables et durables. Notre mission d'aménagement et de commercialisation de parcelles viabilisées s'enrichit aujourd'hui de nouveaux engagements sociaux, environnementaux et économiques dans le cadre de notre stratégie de développement.",
      "Pour promouvoir un développement durable et contribuer positivement à la société, nous avons défini les axes stratégiques suivants :",
      "Préserver l'environnement : nous privilégions des pratiques écoresponsables dans nos processus d'aménagement, en minimisant notre impact environnemental. La SONATUR s'engage à adopter des techniques d'aménagement respectueuses de l'environnement, à optimiser la gestion des ressources naturelles et à promouvoir l'efficacité énergétique dans l'ensemble de ses activités.",
      "Favoriser le bien-être social : nous nous engageons à offrir un cadre de travail équitable et respectueux de chaque collaborateur. Nous investissons dans le bien-être de notre personnel et nous encourageons son développement professionnel à travers des formations régulières. Par ailleurs, nous collaborons étroitement avec les communautés locales, contribuant ainsi à leur développement social et économique.",
      "Développer des partenariats responsables : nous privilégions des collaborations basées sur la transparence, l'éthique et le respect mutuel avec nos partenaires commerciaux. La SONATUR promeut des partenariats équilibrés et structurés afin de maximiser la valeur pour toutes les parties prenantes.",
      "Assurer la conformité et l'amélioration continue : nous nous engageons à respecter les réglementations applicables et les standards internationaux en matière de RSE. Nos objectifs sont périodiquement révisés pour nous adapter aux évolutions du secteur et aux attentes de nos parties prenantes.",
      "Transparence et éthique : notre gouvernance repose sur des principes de transparence, d'éthique et de responsabilité. Nous nous efforçons de maintenir des relations de confiance avec nos clients, partenaires et actionnaires, et nous agissons avec intégrité dans toutes nos interactions.",
      "La SONATUR s'engage ainsi à allouer les ressources nécessaires pour que notre politique RSE soit pleinement intégrée à notre stratégie globale et qu'elle contribue efficacement à la création de valeur pour l'ensemble de nos parties prenantes. J'invite l'ensemble de nos collaborateurs à adhérer à cette politique RSE et à contribuer activement à notre vision de croissance durable et responsable.",
    ],
  },
];

export const sites = [
  { code: 'A', name: 'Ouaga 2000 - Site A', sort: 1 },
  { code: 'AA', name: 'Ouaga 2000 - Site AA', sort: 2 },
  { code: 'BA', name: 'Bassinko - Site BA', sort: 3 },
  { code: 'D1', name: 'Dédougou - Site D1', sort: 4 },
  { code: 'G', name: 'Cissin 2020 - Site G', sort: 5 },
  { code: 'O', name: 'Ouahigouya - Site O', sort: 6 },
  { code: 'O2', name: 'Ouahigouya - Site O2', sort: 7 },
  { code: 'OR', name: 'Orodara - Site OR', sort: 8 },
  { code: 'R', name: 'Bobo 2010 - Site R', sort: 9 },
  { code: 'SLM', name: 'Silmiougou', sort: 10 },
  { code: 'T', name: 'Garango - Site T', sort: 11 },
  { code: 'T1', name: 'Tougan - Site T1', sort: 12 },
  { code: 'ZI', name: 'Ziniaré - Site ZI', sort: 13 },
];

export const products = [
  { type: 'parcelles', slug: 'ouaga-2000-site-a', title: 'Parcelles viabilisées — Ouaga 2000 (Site A)', site: 'A', location: 'Ouagadougou, Ouaga 2000', image: 'voirie-1.jpg', description: "Parcelles viabilisées d'habitation et de commerce dans le quartier moderne de Ouaga 2000, avec voiries, réseaux d'eau et d'électricité." },
  { type: 'parcelles', slug: 'ouaga-2000-site-aa', title: 'Parcelles viabilisées — Ouaga 2000 (Site AA)', site: 'AA', location: 'Ouagadougou, Ouaga 2000', image: 'voirie-2.jpg', description: "Parcelles aménagées dans l'extension de Ouaga 2000, un cadre de vie moderne et sécurisé avec des infrastructures de qualité." },
  { type: 'parcelles', slug: 'bassinko-site-ba', title: 'Parcelles viabilisées — Bassinko (Site BA)', site: 'BA', location: 'Ouagadougou, Bassinko', image: 'site-web.jpg', description: "Parcelles viabilisées et parcelles commerciales stratégiquement situées à Bassinko pour stimuler l'économie locale." },
  { type: 'parcelles', slug: 'dedougou-site-d1', title: 'Parcelles viabilisées — Dédougou (Site D1)', site: 'D1', location: 'Dédougou', image: 'terrain-1.jpg', description: "Parcelles aménagées à Dédougou pour répondre aux besoins croissants de la population dans une logique durable." },
  { type: 'parcelles', slug: 'cissin-2020-site-g', title: 'Parcelles viabilisées — Cissin 2020 (Site G)', site: 'G', location: 'Ouagadougou, Cissin 2020', image: 'paysage-2.jpg', description: "Parcelles viabilisées dans un projet d'urbanisation moderne, avec des infrastructures adaptées aux besoins contemporains." },
  { type: 'parcelles', slug: 'ouahigouya-site-o', title: 'Parcelles viabilisées — Ouahigouya (Site O)', site: 'O', location: 'Ouahigouya', image: 'galerie-01.jpg', description: "Parcelles aménagées à Ouahigouya, avec des infrastructures modernes et des espaces verts pour un cadre de vie agréable." },
  { type: 'parcelles', slug: 'ouahigouya-site-o2', title: 'Parcelles viabilisées — Ouahigouya (Site O2)', site: 'O2', location: 'Ouahigouya', image: 'galerie-02.jpg', description: "Nouvelles parcelles viabilisées sur le site O2 de Ouahigouya, destinées à l'habitat et au commerce." },
  { type: 'parcelles', slug: 'orodara-site-or', title: 'Parcelles viabilisées — Orodara (Site OR)', site: 'OR', location: 'Orodara', image: 'galerie-03.jpg', description: "Parcelles aménagées à Orodara pour accompagner l'essor urbain de la ville." },
  { type: 'parcelles', slug: 'bobo-2010-site-r', title: 'Parcelles viabilisées — Bobo 2010 (Site R)', site: 'R', location: 'Bobo-Dioulasso, Bobo 2010', image: 'dafra-2.jpg', description: "Parcelles viabilisées du projet Bobo 2010, qui modernise l'urbanisme de Bobo-Dioulasso avec des infrastructures de qualité." },
  { type: 'parcelles', slug: 'silmiougou', title: 'Parcelles viabilisées — Silmiougou', site: 'SLM', location: 'Ouagadougou, Silmiougou', image: 'galerie-04.jpg', description: "Parcelles viabilisées sur le site de Silmiougou, un aménagement d'envergure avec voiries et assainissement." },
  { type: 'parcelles', slug: 'garango-site-t', title: 'Parcelles viabilisées — Garango (Site T)', site: 'T', location: 'Garango', image: 'galerie-05.jpg', description: "Parcelles aménagées à Garango, avec des équipements publics favorisant un cadre de vie agréable." },
  { type: 'parcelles', slug: 'tougan-site-t1', title: 'Parcelles viabilisées — Tougan (Site T1)', site: 'T1', location: 'Tougan', image: 'galerie-06.jpg', description: "Parcelles issues des initiatives d'urbanisation de Tougan qui améliorent les infrastructures et les services." },
  { type: 'parcelles', slug: 'ziniare-site-zi', title: 'Parcelles viabilisées — Ziniaré (Site ZI)', site: 'ZI', location: 'Ziniaré', image: 'galerie-07.jpg', description: "Parcelles du site de Ziniaré, un projet d'aménagement qui améliore l'habitat et les infrastructures." },
  {
    type: 'maisons-residences',
    slug: 'residences-dafra-villa-f4',
    title: 'Villa F4 extensible R+1 — Résidences DAFRA',
    site: 'DAFRA',
    location: 'Bindougousso, Bobo-Dioulasso',
    image: 'dafra-2.jpg',
    price: 'À partir de 49 080 000 F CFA TTC',
    surface: 'F4 extensible R+1',
    status: 'Commercialisation ouverte',
    features: ['66 villas et duplex', 'Villa F4 extensible R+1', 'Paiement échelonné sur 24 mois'],
    description: "Les Résidences DAFRA vous ouvrent les portes d'un cadre de vie d'exception à Bindougousso, secteur 31 à Bobo-Dioulasso : villas F4 extensibles en R+1, à partir de 49 080 000 F CFA TTC, avec paiement échelonné sur 24 mois.",
  },
];

export const projects = [
  // Réalisations
  { type: 'realises', slug: 'ouaga-2000-ancien', title: 'Ouaga 2000 Ancien', location: 'Ouagadougou', category: 'Ouagadougou', image: 'site-web.jpg', description: "Ouaga 2000 est un quartier moderne conçu pour répondre aux besoins urbains croissants. Il allie confort et accessibilité, offrant un cadre de vie agréable." },
  { type: 'realises', slug: 'ouaga-2000-extension', title: 'Ouaga 2000 Extension', location: 'Ouagadougou', category: 'Ouagadougou', image: 'voirie-1.jpg', description: "L'extension de Ouaga 2000 a été développée pour accueillir une population grandissante, avec des infrastructures modernes. Ce projet renforce l'attractivité de la ville tout en respectant l'urbanisme durable." },
  { type: 'realises', slug: 'ouaga-2000-extension-sud', title: 'Ouaga 2000 Extension Sud', location: 'Ouagadougou', category: 'Ouagadougou', image: 'voirie-2.jpg', description: "L'extension sud de Ouaga 2000 propose des parcelles viabilisées dans un environnement paisible, idéal pour les familles. Ce développement améliore l'habitat urbain." },
  { type: 'realises', slug: 'cissin-secteur-16', title: 'Cissin — secteur 16', location: 'Ouagadougou', category: 'Ouagadougou', image: 'galerie-02.jpg', description: "Le secteur 16 de Cissin offre des logements de qualité et des infrastructures de proximité. Ce quartier est en pleine expansion." },
  { type: 'realises', slug: 'saaba-nioko1', title: 'Saaba (Nioko 1)', location: 'Saaba', category: 'Ouagadougou', image: 'galerie-03.jpg', description: "Saaba, avec son projet Nioko 1, se distingue par son aménagement harmonieux et ses équipements modernes. Ce développement améliore la qualité de vie des habitants." },
  { type: 'realises', slug: 'nagrin-secteur-16', title: 'Nagrin — secteur 16', location: 'Ouagadougou', category: 'Ouagadougou', image: 'galerie-04.jpg', description: "Le secteur 16 de Nagrin est un exemple de développement urbain réussi, combinant espaces résidentiels et équipements publics. Ce projet contribue à l'économie de la région." },
  { type: 'realises', slug: 'loumbila', title: 'Loumbila', location: 'Loumbila', category: 'Ouagadougou', image: 'galerie-05.jpg', description: "Loumbila favorise l'accès à des logements abordables tout en intégrant des espaces verts. Ce développement crée un cadre de vie agréable pour ses futurs habitants." },
  { type: 'realises', slug: 'cissin-2020', title: 'Cissin 2020', location: 'Ouagadougou', category: 'Ouagadougou', image: 'paysage-2.jpg', description: "Cissin 2020 représente une initiative d'urbanisation moderne, avec des infrastructures adaptées aux besoins contemporains. Ce projet est un modèle de développement durable." },
  { type: 'realises', slug: 'bassinko-parcelles-commerciales', title: 'Bassinko (parcelles commerciales)', location: 'Ouagadougou', category: 'Ouagadougou', image: 'galerie-06.jpg', description: "Le projet de Bassinko offre des parcelles commerciales stratégiquement situées pour stimuler l'économie locale." },
  { type: 'realises', slug: 'bobo-2010', title: 'Bobo 2010', location: 'Bobo-Dioulasso', category: 'Province', image: 'dafra-2.jpg', description: "Bobo 2010 est un projet ambitieux qui modernise l'urbanisme de Bobo-Dioulasso. Ce développement intègre des infrastructures modernes pour améliorer la qualité de vie." },
  { type: 'realises', slug: 'garango', title: 'Garango', location: 'Garango', category: 'Province', image: 'galerie-07.jpg', description: "Garango se distingue par son aménagement réfléchi et ses équipements publics, favorisant un cadre de vie agréable. Ce projet contribue à l'essor économique de la région." },
  { type: 'realises', slug: 'sapaaga', title: 'Sapaaga', location: 'Ouagadougou', category: 'Province', image: 'galerie-01.jpg', description: "Sapaaga met l'accent sur l'accessibilité et le bien-être des résidents. Les infrastructures modernes et les espaces verts en font un lieu de vie privilégié." },
  { type: 'realises', slug: 'ouahigouya', title: 'Ouahigouya', location: 'Ouahigouya', category: 'Province', image: 'terrain-1.jpg', description: "L'aménagement de Ouahigouya met l'accent sur l'accessibilité et le bien-être des résidents, avec des infrastructures modernes et des espaces verts." },
  { type: 'realises', slug: 'dedougou', title: 'Dédougou', location: 'Dédougou', category: 'Province', image: 'produit-parcelle-1.png', description: "Dédougou se transforme avec des projets d'aménagement qui répondent aux besoins croissants de sa population. Ce développement s'inscrit dans une logique de durabilité." },
  { type: 'realises', slug: 'tougan', title: 'Tougan', location: 'Tougan', category: 'Province', image: 'zafara-10.jpg', description: "Tougan se développe grâce à des initiatives d'urbanisation qui améliorent les infrastructures et les services. Ce projet crée un cadre de vie attractif pour ses habitants." },

  // Projets en cours
  { type: 'en-cours', slug: 'residences-dafra', title: 'Résidences DAFRA', location: 'Bindougousso, Bobo-Dioulasso', image: 'dafra-2.jpg', description: "66 villas F4 extensibles en R+1 à Bindougousso (secteur 31, Bobo-Dioulasso), à partir de 49 080 000 F CFA TTC avec un paiement échelonné sur 24 mois. La commercialisation est ouverte." },
  { type: 'en-cours', slug: 'cite-ecologique-de-cissin', title: 'Cité Écologique de Cissin', location: 'Ouagadougou, Cissin', image: 'galerie-24.jpg', description: "Projet immobilier innovant de 1,3 hectare sur le site de Cissin 2020. Les travaux concernent 22 triplex, dont un logement témoin." },
  { type: 'en-cours', slug: 'amenagement-de-silmiougou', title: 'Aménagement du site de Silmiougou', location: 'Ouagadougou, Silmiougou', image: 'site-web.jpg', description: "Travaux de voirie et d'assainissement en cours sur le site de Silmiougou, avec un taux global d'exécution de 66,67 %, et des actions de responsabilité sociétale pour les populations riveraines." },
  { type: 'en-cours', slug: 'zafara-plazza', title: 'Complexe immobilier ZAFARA PLAZZA', location: 'Ouagadougou, Ouaga 2000', image: 'zafara-9.jpg', description: "Complexe urbain issu d'un partenariat public-privé entre la SONATUR et Reliance West Africa : hôtel cinq étoiles, immeubles de bureaux, logements haut standing, commerces et salle polyvalente." },

  // Projets à venir
  { type: 'a-venir', slug: 'site-de-ziniare', title: 'Site de Ziniaré', location: 'Ziniaré', image: 'voirie-1.jpg', description: "Un projet d'aménagement en cours pour améliorer l'habitat et les infrastructures." },
  { type: 'a-venir', slug: 'site-de-bobo', title: 'Site de Bobo', location: 'Bobo-Dioulasso', image: 'dafra-4.jpg', description: "Initiatives pour la construction de logements modernes et d'espaces commerciaux." },
  { type: 'a-venir', slug: 'site-de-silmiougou', title: 'Site de Silmiougou', location: 'Ouagadougou', image: 'site-web.jpg', description: "Développement de nouvelles parcelles viabilisées pour répondre à la demande croissante." },
  { type: 'a-venir', slug: 'site-de-saaba', title: 'Site de Saaba', location: 'Saaba', image: 'voirie-2.jpg', description: "Aménagement prévu pour créer un cadre de vie agréable et accessible." },
  { type: 'a-venir', slug: 'siege-social-sonatur-ouaga-2000', title: 'Immeuble devant abriter le siège social de la SONATUR à Ouaga 2000', location: 'Ouagadougou, Ouaga 2000', image: 'zafara-8.jpg', description: "Construction d'un immeuble moderne qui servira de siège social à la SONATUR. Ce bâtiment sera un symbole de l'engagement de la SONATUR envers le développement urbain durable." },
  { type: 'a-venir', slug: 'projet-immobilier-cissin-2020', title: 'Projet immobilier sur le site SONATUR de Cissin 2020', location: 'Ouagadougou, Cissin 2020', image: 'paysage-2.jpg', description: "Complexe résidentiel innovant intégrant des logements modernes et des infrastructures de qualité, conçu pour les familles et les professionnels." },
  { type: 'a-venir', slug: 'projet-immobilier-direction-regionale-bobo', title: 'Projet immobilier sur le site de la Direction Régionale de la SONATUR à Bobo-Dioulasso', location: 'Bobo-Dioulasso', image: 'chantier-1.jpg', description: "Ce projet comprendra des espaces de bureaux et des installations modernes, contribuant à dynamiser l'économie locale et à améliorer les services offerts aux citoyens." },

  // Réserves foncières
  { type: 'reserves', slug: 'zone-influence-aeroport-de-donsin', title: "Zone d'influence Aéroport de Donsin", location: 'Donsin', image: 'terrain-1.jpg', description: "La SONATUR développe une zone d'influence autour de l'Aéroport de Donsin pour en faire un pôle économique. Ce projet soutiendra l'urbanisation durable." },
  { type: 'reserves', slug: 'douze-capitales-regionales', title: 'Douze (12) capitales régionales', location: 'Burkina Faso', image: 'produit-parcelle-1.png', description: "La SONATUR gère des réserves foncières dans douze capitales régionales pour assurer un aménagement urbain efficace. Ces réserves répondent aux besoins en habitat et infrastructures." },
];

export const gallery = [
  // Chantiers
  { title: 'Site SONATUR — zone en cours d’aménagement', category: 'Chantiers', image: 'galerie-01.jpg' },
  { title: 'Visite de chantier sur site', category: 'Chantiers', image: 'galerie-02.jpg' },
  { title: 'Travaux de voirie', category: 'Chantiers', image: 'galerie-03.jpg' },
  { title: 'Tranchées d’assainissement', category: 'Chantiers', image: 'galerie-04.jpg' },
  { title: 'Terrassement et nivellement', category: 'Chantiers', image: 'galerie-05.jpg' },
  { title: 'Ouvrages en béton', category: 'Chantiers', image: 'galerie-06.jpg' },
  { title: 'Arrosage des voiries', category: 'Chantiers', image: 'galerie-07.jpg' },
  { title: 'Résidences DAFRA — villas R+1', category: 'Chantiers', image: 'dafra-2.jpg' },
  { title: 'Résidences DAFRA — vue aérienne', category: 'Chantiers', image: 'dafra-4.jpg' },
  { title: 'Résidences DAFRA — perspective', category: 'Chantiers', image: 'dafra-3.jpg' },
  { title: 'ZAFARA PLAZZA — vue aérienne du complexe', category: 'Chantiers', image: 'zafara-9.jpg' },
  { title: 'ZAFARA PLAZZA — siège social de la SONATUR', category: 'Chantiers', image: 'zafara-8.jpg' },
  { title: 'Villa moderne SONATUR', category: 'Chantiers', image: 'chantier-2.jpg' },
  { title: 'Immeuble moderne', category: 'Chantiers', image: 'chantier-1.jpg' },
  { title: 'Villas SONATUR', category: 'Chantiers', image: 'galerie-24.jpg' },

  // Cérémonies
  { title: 'Cérémonie de pose de la première pierre — Cité SONATUR de Bindougousso', category: 'Cérémonies', image: 'dafra-1.jpg' },
  { title: 'Cérémonie officielle de pose de la première pierre', category: 'Cérémonies', image: 'dafra-5.jpg' },
  { title: 'Allocution lors de la cérémonie', category: 'Cérémonies', image: 'dafra-6.jpg' },
  { title: 'Prise de parole du Directeur Général', category: 'Cérémonies', image: 'dafra-7.jpg' },
  { title: 'Public lors de la cérémonie', category: 'Cérémonies', image: 'dafra-8.jpg' },
  { title: 'Participants à la cérémonie de Bindougousso', category: 'Cérémonies', image: 'dafra-9.jpg' },
  { title: 'Invités à la cérémonie de Bindougousso', category: 'Cérémonies', image: 'dafra-10.jpg' },
  { title: 'Pose de la première pierre de ZAFARA PLAZZA', category: 'Cérémonies', image: 'zafara-2.jpg' },
  { title: 'Assistance à la cérémonie ZAFARA PLAZZA', category: 'Cérémonies', image: 'zafara-3.jpg' },
  { title: 'Invités à la cérémonie ZAFARA PLAZZA', category: 'Cérémonies', image: 'zafara-4.jpg' },
  { title: 'Partenariat SONATUR — Reliance West Africa', category: 'Cérémonies', image: 'zafara-5.jpg' },
  { title: 'Remise de titres fonciers à Silmiougou et Ziniaré', category: 'Cérémonies', image: 'remise-titres-1.jpg' },
  { title: 'Cérémonie de remise des titres fonciers', category: 'Cérémonies', image: 'remise-titres-2.jpg' },
  { title: 'Visite du Ministre de la Construction de la Patrie', category: 'Cérémonies', image: 'visite-ministre.jpg' },
  { title: 'Visite de terrain Ministre de la Construction', category: 'Cérémonies', image: 'actus-visite.png' },

  // Activités
  { title: 'Siège de la SONATUR à Ouagadougou', category: 'Activités', image: 'site-amenage-2.jpg' },
  { title: 'Vue aérienne d’un site SONATUR', category: 'Activités', image: 'site-web.jpg' },
  { title: 'Visite de terrain', category: 'Activités', image: 'produit-parcelle-1.png' },
  { title: 'Équipe de chantier', category: 'Activités', image: 'galerie-08.jpg' },
  { title: 'Personnel sur site', category: 'Activités', image: 'galerie-09.jpg' },
  { title: 'Équipe SONATUR', category: 'Activités', image: 'galerie-10.jpg' },
  { title: 'Séance de travail avec les populations', category: 'Activités', image: 'galerie-11.jpg' },
  { title: 'Travaux sur le terrain', category: 'Activités', image: 'galerie-12.jpg' },
  { title: 'Équipes en action', category: 'Activités', image: 'galerie-13.jpg' },
  { title: 'Réunion avec les parties prenantes', category: 'Activités', image: 'galerie-14.jpg' },
  { title: 'Réunion de travail SONATUR', category: 'Activités', image: 'galerie-23.jpg' },
  { title: 'Réunion SONATUR — SONABEL', category: 'Activités', image: 'electrification-1.jpg' },
  { title: 'Échanges SONATUR — SONABEL', category: 'Activités', image: 'electrification-2.jpg' },
  { title: 'Directeur Général au travail', category: 'Activités', image: 'galerie-21.jpg' },

  // Autres
  { title: 'Politique Qualité', category: 'Autres', image: 'galerie-18.jpg' },
  { title: 'Politique RSE', category: 'Autres', image: 'galerie-20.jpg' },
  { title: 'Perspectives d’aménagement', category: 'Autres', image: 'zafara-10.jpg' },
  { title: 'Aménagement urbain', category: 'Autres', image: 'voirie-1.jpg' },
  { title: 'Parcelles viabilisées', category: 'Autres', image: 'voirie-2.jpg' },
  { title: 'Entretien avec le Directeur Général', category: 'Autres', image: 'dg-interview-1.jpg' },
];

export const offers = [
  {
    type: 'appels-offres',
    title: "Avis de manifestation d'intérêt pour la constitution d'une base de données Fournisseurs/Prestataires au profit de la SONATUR pour l'année 2024",
    reference: 'AMI-2024-001',
    description: "La SONATUR invite les fournisseurs et prestataires intéressés à manifester leur intérêt en vue de la constitution de sa base de données pour l'année 2024.",
    file: null,
    status: 'Cloture',
    published_at: '2024-01-15T09:00:00Z',
  },
];

export const dossiers = [
  {
    dossier_number: 'SNT-2023-00125', holder_name: 'OUEDRAOGO Salif', identity_number: 'B12345678', site_code: 'A', section: '12', lot: '05', parcel_number: 'A-12-05',
    title_status: 'Titre foncier disponible',
    title_steps: [
      { label: 'Souscription enregistrée', done: true, date: '2023-03-12' },
      { label: 'Paiement intégral', done: true, date: '2023-11-04' },
      { label: 'Dossier transmis aux services fonciers', done: true, date: '2024-01-20' },
      { label: 'Titre foncier établi et remis', done: true, date: '2024-09-14' },
    ],
    balance: 0,
  },
  {
    dossier_number: 'SNT-2024-00231', holder_name: 'SAWADOGO Awa', identity_number: 'B23456789', site_code: 'G', section: '04', lot: '12', parcel_number: 'G-04-12',
    title_status: 'En cours de traitement',
    title_steps: [
      { label: 'Souscription enregistrée', done: true, date: '2024-02-08' },
      { label: 'Paiement intégral', done: true, date: '2024-06-21' },
      { label: 'Dossier transmis aux services fonciers', done: true, date: '2024-08-02' },
      { label: 'Titre foncier en cours d’établissement', done: false, date: null },
    ],
    balance: 0,
  },
  {
    dossier_number: 'SNT-2024-00387', holder_name: 'KABORE Idrissa', identity_number: 'B34567890', site_code: 'R', section: '07', lot: '09', parcel_number: 'R-07-09',
    title_status: 'En cours de traitement',
    title_steps: [
      { label: 'Souscription enregistrée', done: true, date: '2024-04-17' },
      { label: 'Paiement intégral', done: true, date: '2024-09-30' },
      { label: 'Dossier transmis aux services fonciers', done: false, date: null },
      { label: 'Titre foncier en cours d’établissement', done: false, date: null },
    ],
    balance: 0,
  },
  {
    dossier_number: 'SNT-2025-00412', holder_name: 'TRAORE Mariam', identity_number: 'B45678901', site_code: 'ZI', section: '02', lot: '18', parcel_number: 'ZI-02-18',
    title_status: 'Dossier en cours — paiement partiel',
    title_steps: [
      { label: 'Souscription enregistrée', done: true, date: '2025-03-05' },
      { label: 'Paiement partiel (70 %)', done: true, date: '2025-05-19' },
      { label: 'Paiement intégral', done: false, date: null },
      { label: 'Titre foncier en cours d’établissement', done: false, date: null },
    ],
    balance: 1350000,
  },
  {
    dossier_number: 'SNT-2025-00568', holder_name: 'ZONGO Paul', identity_number: 'B56789012', site_code: 'O', section: '05', lot: '03', parcel_number: 'O-05-03',
    title_status: 'En cours de traitement',
    title_steps: [
      { label: 'Souscription enregistrée', done: true, date: '2025-07-22' },
      { label: 'Paiement intégral', done: true, date: '2025-10-10' },
      { label: 'Dossier transmis aux services fonciers', done: true, date: '2025-11-06' },
      { label: 'Titre foncier en cours d’établissement', done: false, date: null },
    ],
    balance: 0,
  },
];
