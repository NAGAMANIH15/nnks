export type SectionId =
  | 'home'
  | 'about'
  | 'founder'
  | 'curriculum'
  | 'gallery'
  | 'admissions'
  | 'portal';

export interface NavItem {
  id: SectionId;
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'curriculum', label: 'Curriculum' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'admissions', label: 'Admissions' },
];

export const OFFICIAL_ASSETS = {
  logo: {
    src: '/assets/aistudio/Golden_Nrutya_Noopura_Dancer_Logo_transparent.png',
    alt: 'Nrutya Noopura Kala Shaale official golden trademarked logo featuring the radiant sun, dancer silhouette, and ghungroo bells',
  },
  brochureOutside: {
    src: '/assets/aistudio/1_20261203_135812_0000_04d5fcb0.png',
    alt: 'Nrutya Noopura Kala Shaale official four-panel brochure outside spread covering Cover, About NNKS, Vidushi Nagamani H N, and The First Five Levels',
  },
  brochureInside: {
    src: '/assets/aistudio/2_20261203_135812_0001_d02605b8.png',
    alt: 'Nrutya Noopura Kala Shaale official four-panel brochure inside spread covering The Next Seven Levels, How Students Grow, Level-wise Tuition, and Contact details',
  },
};

export const INSTITUTION_INFO = {
  shortName: 'Nrutya Noopura',
  fullName: 'Nrutya Noopura Kala Shaale',
  discipline: 'Bharatanatyam',
  city: 'Bengaluru',
  tagline: 'A Journey Rooted in Tradition',
  subTagline: '12 Levels · 4 Phases · One Art Form',
  motto: 'Learn · Express · Preserve',
  quote: 'A dedicated space for the study, practice and meaningful propagation of Bharatanatyam.',
  approach:
    'Guru-Shishya parampara, structured practical learning, theory, repertoire development and examination preparation.',
  established: '2021',
  studentCount: '40+',
  udyamNo: 'UDYAM-KR-03-0792702',
  phoneDisplay: '+91 94809 64915',
  phoneHref: 'tel:+919480964915',
  email: 'nrutyanoopurakalashale@gmail.com',
  address:
    '#44, Rushyashrunga Nilaya, 10th Cross, Kamath Layout, Bapagrama, Machohalli, Bengaluru – 560991, Karnataka',
};

export const HERO_MEDIA = {
  src: '/assets/aistudio/_MG_5793_8e1f52ef.JPG',
  alt: 'Bharatanatyam dancer in traditional Krishna-inspired purple and gold silk costume with floral garlands performing on stage at Nrutya Noopura Kala Shaale',
  caption: 'Stage Performance — Classical Abhinaya and Nritta expression on stage.',
};

export const CORE_VALUES = [
  {
    index: '01',
    title: 'Discipline',
    description: 'Consistent daily riyaz and structured progression across every foundational adavu.',
  },
  {
    index: '02',
    title: 'Angashuddhi',
    description: 'Clarity of bodily lines, balanced araimandi posture, and spatial precision.',
  },
  {
    index: '03',
    title: 'Tala-Laya',
    description: 'Command over rhythmic cadence, jatis, and musical accompaniment.',
  },
  {
    index: '04',
    title: 'Abhinaya',
    description: 'Nuanced storytelling grounded in classical Bhava and Rasa aesthetics.',
  },
  {
    index: '05',
    title: 'Sadhana',
    description: 'Patient, lifelong devotion to the art form beyond stage appearances.',
  },
  {
    index: '06',
    title: 'Respect for Tradition',
    description: 'Honoring the Guru-Shishya lineage and classical textual treatises.',
  },
];

export const FOUNDER_PROFILE = {
  name: 'Vidushi Nagamani H N',
  title: 'Founder, Artistic Director & Guru',
  role: 'Dancer, teacher, choreographer, researcher & entrepreneur',
  portraitSrc: '/assets/aistudio/_MG_3815_e0109ac3.JPG',
  portraitAlt:
    'Vidushi Nagamani H N, Founder, Artistic Director & Guru of Nrutya Noopura Kala Shaale, in a magenta and gold silk saree',
  portraitCaption:
    'Fig. 02 — Vidushi Nagamani H N, Founder, Artistic Director & Guru of Nrutya Noopura Kala Shaale.',
  lineageGroups: [
    {
      heading: 'Lineage & Classical Training',
      items: [
        '22+ years of dedicated Bharatanatyam practice',
        'Foundational training under Guru Vidushi Smt. Geeta Rani',
        '13 years of junior, senior and Rangapravesha training under Guru Vidushi Smt. Komala Raghavendra',
        'Vidwath training under Guru Vidushi Smt. Subha Dhananjay',
        'Workshops under Dr. Janaki Rangarajan',
        'Perini Natyam under Abhinayasri Dr. C. Sathyapriya',
        'Chari and Karana training, including ongoing study under Dr. Sujatha Mohan',
      ],
    },
    {
      heading: 'Scholarship & Creative Practice',
      items: [
        'Creative practice includes Chitra Natyam, choreography, costume planning and stage makeup',
        'Vidwath completed in 2024',
        'Currently pursuing MA in Bharatanatyam',
        'Research focus: Natyashastra, Rasa & Bhava theory, and Karana studies',
      ],
    },
  ],
};

export interface CurriculumLevel {
  number: string;
  name: string;
  meaning?: string;
}

export interface CurriculumPhase {
  id: string;
  phaseNumber: string;
  title: string;
  bracketLabel: string;
  summary: string;
  repertoire: string[];
  levels: CurriculumLevel[];
}

export const CURRICULUM_PHASES: CurriculumPhase[] = [
  {
    id: 'phase-1',
    phaseNumber: 'Phase I',
    title: 'Foundation',
    bracketLabel: 'The First Five Levels',
    summary:
      'Establishing bodily alignment, basic adavus, rhythmic awareness, and reverence for the studio space.',
    repertoire: ['Posture', 'Adavus', 'Alarippu', 'Jatiswaram'],
    levels: [
      { number: '01', name: 'Moolika', meaning: 'The Root' },
      { number: '02', name: 'Ankura', meaning: 'The Sprout' },
      { number: '03', name: 'Pallava', meaning: 'The Tender Leaf' },
    ],
  },
  {
    id: 'phase-2',
    phaseNumber: 'Phase II',
    title: 'Awakening',
    bracketLabel: 'The First Five Levels',
    summary:
      'Connecting foundational movement vocabularies into expressive korvais, mudra grammar, and introductory solo repertoire.',
    repertoire: ['Shabdam', 'Abhinaya', 'Introductory Varnam', 'Gati Bheda'],
    levels: [
      { number: '04', name: 'Mukula', meaning: 'The Blossoming Bud' },
      { number: '05', name: 'Vikas', meaning: 'The Unfolding' },
    ],
  },
  {
    id: 'phase-3',
    phaseNumber: 'Phase III',
    title: 'Mastery',
    bracketLabel: 'The Next Seven Levels',
    summary:
      'Deepening rhythmic complexity, emotive Abhinaya depth, and sustained classical repertoire stamina.',
    repertoire: ['Varnam', 'Padam / Ashtapadi / Devaranama', 'Tillana'],
    levels: [
      { number: '06', name: 'Laya', meaning: 'Rhythmic Cadence' },
      { number: '07', name: 'Rasa', meaning: 'Aesthetic Essence' },
      { number: '08', name: 'Tejas', meaning: 'Artistic Radiance' },
    ],
  },
  {
    id: 'phase-4',
    phaseNumber: 'Phase IV',
    title: 'Scholar-Artist',
    bracketLabel: 'The Next Seven Levels',
    summary:
      'Integrating Natyashastra scholarship, Karanas, choreography, teaching methodology, and mentoring.',
    repertoire: ['Karanas', 'Choreography', 'Teaching methodology', 'Advanced solo repertoire', 'Mentoring'],
    levels: [
      { number: '09', name: 'Prabha', meaning: 'Illumination' },
      { number: '10', name: 'Karanika', meaning: 'Karana & Movement' },
      { number: '11', name: 'Visharada', meaning: 'Scholarly Depth' },
      { number: '12', name: 'Noopura', meaning: 'Complete Artist' },
    ],
  },
];

export const REPERTOIRE_TRACKS = [
  {
    title: 'The First Five Levels (Phases I & II)',
    items: 'Posture · Adavus · Alarippu · Jatiswaram · Shabdam · Abhinaya · Introductory Varnam · Gati Bheda',
  },
  {
    title: 'The Next Seven Levels (Phases III & IV)',
    items: 'Varnam · Padam / Ashtapadi / Devaranama · Tillana · Karanas · Choreography · Teaching methodology · Advanced solo repertoire · Mentoring',
  },
];

export const GROWTH_AREAS = [
  { title: 'Nritta & Angashuddhi', detail: 'Pure rhythmic movement with geometric clarity.' },
  { title: 'Abhinaya & Rasa', detail: 'Expressive interpretation rooted in classical aesthetics.' },
  { title: 'Tala & Laya', detail: 'Internalized rhythmic precision and nattuvangam literacy.' },
  {
    title: 'Theory & Textual Study',
    detail: 'Structured study of Natyashastra, Abhinaya Darpana, and Tala-Laya.',
  },
  { title: 'Natyashastra', detail: 'Foundational treatise inquiry including Chari and Karana frameworks.' },
  { title: 'Examination Guidance', detail: 'Focused preparation for Karnataka State Examination tiers.' },
];

export const CHINTANA_INITIATIVE = {
  title: 'Nrutya Noopura Chintana',
  description:
    'Our dedicated knowledge-sharing and research initiative. We are actively developing comprehensive Bharatanatyam textbooks, scholarly essays, and examination resources to support our students’ academic and artistic growth.',
  blogLabel: 'Nrutya Noopura Chintana Blog',
  blogUrl: 'https://nrutyanoopurachintana.blogspot.com',
  featuredArticleTitle: 'Why is Lord Shiva known as Lord of Dance?',
  featuredArticleUrl:
    'https://nrutyanoopurachintana.blogspot.com/2026/07/why-is-lord-shiva-known-as-lord-of-dance.html?m=1',
  imageSrc: '/src/assets/images/gallery_chintana_manuscripts_1796291545711.jpg',
  imageAlt:
    'Archival Bharatanatyam mudra illustration notebooks, classical treatise volume, and brass nattuvangam cymbals',
  imageCaption: 'Fig. 05 — Nrutya Noopura Chintana study manuscripts, mudra plates, and nattuvangam.',
};

export type GalleryCategory = 'all' | 'brochure' | 'performances' | 'costume' | 'research';

export interface GalleryPlate {
  id: string;
  plateNumber: string;
  category: Exclude<GalleryCategory, 'all'>;
  categoryLabel: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  caption: string;
  attribution: string;
  fitMode?: 'cover' | 'contain';
}

export const GALLERY_PLATES: GalleryPlate[] = [
  {
    id: 'brochure-outside-spread',
    plateNumber: 'Plate 01',
    category: 'brochure',
    categoryLabel: 'Official Brochure',
    title: 'Institutional Brochure — Front & Lineage Spread',
    description:
      'Official four-panel brochure featuring the trademarked NNKS crest, institutional vision and approach, Vidushi Nagamani H N’s portrait and lineage, and The First Five Levels.',
    imageSrc: OFFICIAL_ASSETS.brochureOutside.src,
    imageAlt: OFFICIAL_ASSETS.brochureOutside.alt,
    caption: 'Official Brochure Spread I — Cover, About NNKS, Founder Profile & Phases I–II.',
    attribution: 'NNKS Official Print Edition',
    fitMode: 'contain',
  },
  {
    id: 'brochure-inside-spread',
    plateNumber: 'Plate 02',
    category: 'brochure',
    categoryLabel: 'Official Brochure',
    title: 'Institutional Brochure — Curriculum & Tuition Spread',
    description:
      'Official four-panel inside spread detailing Phases III–IV, student growth pillars, level-wise monthly tuition brackets, weekly schedules, stage performances, and Bengaluru contact details.',
    imageSrc: OFFICIAL_ASSETS.brochureInside.src,
    imageAlt: OFFICIAL_ASSETS.brochureInside.alt,
    caption: 'Official Brochure Spread II — Phases III–IV, Growth Areas, Tuition & Contact.',
    attribution: 'NNKS Official Print Edition',
    fitMode: 'contain',
  },
  {
    id: 'official-trademark-crest',
    plateNumber: 'Plate 03',
    category: 'brochure',
    categoryLabel: 'Official Crest (TM)',
    title: 'Nrutya Noopura Kala Shaale — Official Trademarked Emblem',
    description:
      'The registered golden emblem uniting the radiant solar motif, classical Bharatanatyam dancer silhouette, and paired ghungroo ankle bells.',
    imageSrc: OFFICIAL_ASSETS.logo.src,
    imageAlt: OFFICIAL_ASSETS.logo.alt,
    caption: 'Official Trademarked Crest — Nrutya Noopura Kala Shaale (TM).',
    attribution: 'Registered Visual Identity',
    fitMode: 'contain',
  },
  {
    id: 'student-performances',
    plateNumber: 'Plate 04',
    category: 'performances',
    categoryLabel: 'Student Performances',
    title: 'Studio Sadhana & Stage Milestones',
    description:
      'Capturing the grace and milestones of our 40+ students, from foundational Moolika steps through senior Rangapravesha repertoire.',
    imageSrc: '/src/assets/images/gallery_student_arangetram_1796291544606.jpg',
    imageAlt:
      'Bharatanatyam students in cotton practice sarees executing synchronized classical steps in a sunlit Bengaluru dance studio',
    caption: 'Fig. 03 — Morning adavu practice and synchronized posture alignment in the Bengaluru studio.',
    attribution: 'NNKS Student Cohort · Bengaluru',
    fitMode: 'cover',
  },
  {
    id: 'janu-arts-costume',
    plateNumber: 'Plate 05',
    category: 'costume',
    categoryLabel: 'Costume & Makeup',
    title: 'Janu Arts · Costume & Stage Craft',
    description:
      'Traditional Kanjeevaram costume tailoring, temple Kemp ornamentation, and classical stage makeup guidance curated under the Janu Arts creative identity.',
    imageSrc: '/src/assets/images/gallery_janu_arts_costume_1796291543932.jpg',
    imageAlt:
      'Folded crimson and gold Bharatanatyam silk pleats with Kemp temple jewelry and brass salangai ankle bells on travertine',
    caption: 'Fig. 04 — Crimson zari pleats, Kemp temple ornaments, and brass salangai curated via Janu Arts.',
    attribution: 'Janu Arts Creative Identity',
    fitMode: 'cover',
  },
  {
    id: 'chintana-research',
    plateNumber: 'Plate 06',
    category: 'research',
    categoryLabel: 'Research & Textbooks',
    title: 'Nrutya Noopura Chintana Archives',
    description:
      'A glimpse into the development of proprietary study materials, mudra diagrams, and structured theory guides for the Karnataka State Examination system.',
    imageSrc: '/src/assets/images/gallery_chintana_manuscripts_1796291545711.jpg',
    imageAlt:
      'Hand-drawn mudra reference notebooks alongside Abhinaya Darpana and brass cymbals on a teak table',
    caption: 'Fig. 05 — Proprietary textbook drafts, mudra taxonomy, and Karnataka examination study guides.',
    attribution: 'Nrutya Noopura Chintana',
    fitMode: 'cover',
  },
];

export interface TuitionBracket {
  levels: string;
  phaseHint: string;
  monthlyFee: number;
  monthlyFeeFormatted: string;
}

export const TUITION_BRACKETS: TuitionBracket[] = [
  { levels: 'Levels 1–2', phaseHint: 'Moolika · Ankura', monthlyFee: 600, monthlyFeeFormatted: '₹600' },
  { levels: 'Levels 3–4', phaseHint: 'Pallava · Mukula', monthlyFee: 800, monthlyFeeFormatted: '₹800' },
  { levels: 'Levels 5–6', phaseHint: 'Vikas · Laya', monthlyFee: 1200, monthlyFeeFormatted: '₹1,200' },
  { levels: 'Levels 7–8', phaseHint: 'Rasa · Tejas', monthlyFee: 1500, monthlyFeeFormatted: '₹1,500' },
  { levels: 'Levels 9–10', phaseHint: 'Prabha · Karanika', monthlyFee: 1800, monthlyFeeFormatted: '₹1,800' },
  { levels: 'Levels 11–12', phaseHint: 'Visharada · Noopura', monthlyFee: 2000, monthlyFeeFormatted: '₹2,000' },
];

export const ONLINE_ONE_ON_ONE = {
  batchName: 'Online One-on-One',
  startingFee: 2500,
  startingFeeFormatted: '₹2,500',
  scopeHint: 'Personalized live 1:1 sessions',
  note: 'Flexible schedule · Levels 1–12 & Exam Prep',
};

export const WEEKLY_COMBINATIONS = [
  'Wednesday + Saturday',
  'Sunday + Wednesday',
  'Saturday + Sunday',
  'Online One-on-One',
];

export const ADMISSION_NOTES = [
  'One-time admission ₹800.',
  'Online One-on-One batch starts from ₹2,500/month.',
  'Fee review every two years (not an automatic increase).',
  'The fee increases at each successive two-level bracket.',
  'Exam fees, costumes, jewellery and special workshops charged separately.',
];
