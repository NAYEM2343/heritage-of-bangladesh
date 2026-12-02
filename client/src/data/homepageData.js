/**
 * Verified platform scope & structured editorial preview data for the
 * Heritage of Bangladesh homepage.
 *
 * All numeric platform metrics reflect verified backend database records:
 * 8 Divisions, 64 Districts, 10 Heritage Categories, 5 Seeded Heritage Records.
 * Editorial exhibition plates and craft narratives are clearly marked as
 * sample frontend previews until live API integration.
 */

export const NAVIGATION_LINKS = [
  { id: 'explore', label: 'Explore', to: '/explore' },
  { id: 'discover', label: 'Discover', to: '/discover' },
  { id: 'destinations', label: 'Destinations', to: '/destinations' },
  { id: 'marketplace', label: 'Marketplace', to: '/marketplace' },
  { id: 'community', label: 'Community', to: '/community' },
  { id: 'guides', label: 'Guides', to: '/guides' },
];

export const HERO_DATA = {
  eyebrow: 'ARCHIVE PREVIEW · CULTURAL REPOSITORY OF BANGLADESH',
  title: 'Living Heritage of Sixty-Four Districts',
  banglaSubtitle: 'বাংলার ঐতিহ্য, সংস্কৃতি ও জনপদের জীবন্ত মহাফেজখানা',
  lead: 'A structured digital archive uniting regional architecture, riverine crafts, agricultural heritage, and living traditions across all eight divisions of Bangladesh.',
  primaryCta: {
    label: 'Explore Collections',
    href: '#collections',
  },
  secondaryCta: {
    label: 'Browse Divisions',
    href: '#divisions',
  },
  featuredPlate: {
    plateCode: 'PLATE 01 · ARCHIVE PREVIEW',
    caption: 'Archival Exhibition Plate — Monumental Brickwork & Riverine Heritage',
    alt: 'Archival exhibition plate placeholder for monumental brickwork and riverine heritage of Bangladesh',
  },
};

export const VERIFIED_METRICS = [
  {
    id: 'divisions',
    value: '08',
    label: 'Administrative Divisions',
    note: 'VERIFIED SCOPE',
  },
  {
    id: 'districts',
    value: '64',
    label: 'Historic Districts',
    note: 'COMPLETE COVERAGE',
  },
  {
    id: 'categories',
    value: '10',
    label: 'Heritage Categories',
    note: 'CURATED TAXONOMY',
  },
  {
    id: 'seeded-records',
    value: '05',
    label: 'Seeded Heritage Records',
    note: 'BACKEND SEEDED',
  },
];

export const FEATURED_COLLECTIONS = {
  eyebrow: 'SAMPLE EXHIBITION · CURATED ARCHIVE PREVIEWS',
  title: 'Archival Plates & Regional Domains',
  description:
    'Selected heritage categories prepared for the sixty-four district catalog. Exhibition photography is being curated alongside upcoming database records.',
  leadPlate: {
    id: 'terracotta-architecture',
    plateNumber: 'PLATE 01',
    statusTag: 'SAMPLE EXHIBITION ENTRY',
    category: 'Architecture & Monuments',
    title: 'Terracotta Sanctuaries & Baked-Clay Reliefs',
    banglaTitle: 'পোড়ামাটির ফলক ও স্থাপত্য',
    summary:
      'Ornate burnt-clay plaques, curved cornices, and brick masonry traditions shaped by Bengal’s alluvial river basins.',
    regionLabel: 'Rajshahi, Bogura & Dinajpur Axis',
    aspectRatio: '4/3',
    alt: 'Archival plate placeholder representing terracotta sanctuaries and baked-clay architectural reliefs',
  },
  secondaryPlates: [
    {
      id: 'riverine-archaeology',
      plateNumber: 'PLATE 02',
      statusTag: 'SAMPLE EXHIBITION ENTRY',
      category: 'History & Landmarks',
      title: 'Brick Citadels & Sultanate Mosques',
      banglaTitle: 'ইটের দুর্গ ও ঐতিহাসিক মসজিদ',
      summary:
        'Multi-domed prayer halls, fortified river ports, and archaeological mounds preserved along ancient deltaic channels.',
      regionLabel: 'Bagerhat, Narayanganj & Naogaon',
      aspectRatio: '4/3',
      alt: 'Archival plate placeholder representing brick citadels and multi-domed historic mosques',
    },
    {
      id: 'handloom-textiles',
      plateNumber: 'PLATE 03',
      statusTag: 'SAMPLE EXHIBITION ENTRY',
      category: 'Living Crafts',
      title: 'Handloom Muslin & Fine Silk Weaves',
      banglaTitle: 'তাঁতশিল্প ও মসলিন ঐতিহ্য',
      summary:
        'Pit-loom craftsmanship passed down through weaver households across riverbanks and northern silk centers.',
      regionLabel: 'Narayanganj, Tangail & Rajshahi',
      aspectRatio: '4/3',
      alt: 'Archival plate placeholder representing handloom muslin and regional silk weaving traditions',
    },
  ],
  staggeredPlates: [
    {
      id: 'culinary-harvests',
      plateNumber: 'PLATE 04',
      statusTag: 'ARCHIVE PREVIEW',
      category: 'Agriculture & Traditional Food',
      title: 'Seasonal Harvests, Mangoes & Pitha',
      banglaTitle: 'কৃষি ঐতিহ্য ও গ্রামীণ পিঠা',
      summary:
        'Regional rice cultivars, orchard fruits, winter date-palm jaggery, and ceremonial sweetmeats.',
      regionLabel: 'Chapainawabganj, Bogura & Barishal',
      aspectRatio: '3/4',
      alt: 'Archival plate placeholder representing seasonal harvests, orchard fruits, and traditional pitha',
    },
    {
      id: 'folk-music',
      plateNumber: 'PLATE 05',
      statusTag: 'ARCHIVE PREVIEW',
      category: 'Culture & Music',
      title: 'Baul Songs, Bhatiali & Dotara Ballads',
      banglaTitle: 'বাউল, ভাটিয়ালি ও লোকসংগীত',
      summary:
        'Oral poetry and river-borne melodies carried across akhras, boatmen crossings, and seasonal fairs.',
      regionLabel: 'Kushtia, Sunamganj & Mymensingh',
      aspectRatio: '3/4',
      alt: 'Archival plate placeholder representing Baul folk music, Bhatiali songs, and dotara traditions',
    },
    {
      id: 'wetland-ecosystems',
      plateNumber: 'PLATE 06',
      statusTag: 'ARCHIVE PREVIEW',
      category: 'Natural Landscapes',
      title: 'Mangrove Channels, Haors & Hill Forests',
      banglaTitle: 'সুন্দরবন, হাওর ও পাহাড়ি প্রকৃতি',
      summary:
        'Tidal mangrove creeks, monsoon haor basins, and misty eastern hill ranges sustaining local livelihoods.',
      regionLabel: 'Khulna, Sylhet & Rangamati',
      aspectRatio: '3/4',
      alt: 'Archival plate placeholder representing mangrove channels, haor wetlands, and hill forests',
    },
  ],
};

export const DIVISIONS_DATA = [
  {
    id: 'dhaka',
    name: 'Dhaka',
    banglaName: 'ঢাকা বিভাগ',
    subtitle: 'Central Delta & Riverine Capitals',
    overview:
      'Anchored along the Buriganga, Shitalakshya, and Padma rivers, the central division preserves historic river ports, Mughal and Sultanate monuments, and renowned handloom weaving centers.',
    districts: [
      {
        code: '01',
        name: 'Dhaka',
        banglaName: 'ঢাকা',
        focus: 'Historic riverfront quarters, colonial-era civic landmarks, and culinary heritage',
        status: 'District Archive',
      },
      {
        code: '02',
        name: 'Narayanganj',
        banglaName: 'নারায়ণগঞ্জ',
        focus: 'Sonargaon river-port heritage, Panam streetscape, and Jamdani weaving',
        status: 'Explorer Ready',
      },
      {
        code: '03',
        name: 'Tangail',
        banglaName: 'টাঙ্গাইল',
        focus: 'Handloom saree ateliers, historic zamindari estates, and sal forest tracts',
        status: 'District Archive',
      },
      {
        code: '04',
        name: 'Munshiganj',
        banglaName: 'মুন্সীগঞ্জ',
        focus: 'Bikrampur archaeological heritage, river confluence architecture, and wooden boats',
        status: 'Explorer Ready',
      },
    ],
  },
  {
    id: 'chattogram',
    name: 'Chattogram',
    banglaName: 'চট্টগ্রাম বিভাগ',
    subtitle: 'Maritime Coast, Hills & Indigenous Crafts',
    overview:
      'Spanning the Bay of Bengal coastline, ancient monastery sites in the Lalmai hills, and forested valleys of the Chittagong Hill Tracts.',
    districts: [
      {
        code: '01',
        name: 'Chattogram',
        banglaName: 'চট্টগ্রাম',
        focus: 'Maritime port history, hill shrines, and coastal boatbuilding traditions',
        status: 'District Archive',
      },
      {
        code: '02',
        name: "Cox's Bazar",
        banglaName: 'কক্সবাজার',
        focus: 'Natural coastal shoreline, Rakhine weaving, and maritime fishing communities',
        status: 'Explorer Ready',
      },
      {
        code: '03',
        name: 'Cumilla',
        banglaName: 'কুমিল্লা',
        focus: 'Mainamati brick viharas, khadi hand-spun textiles, and traditional sweets',
        status: 'District Archive',
      },
      {
        code: '04',
        name: 'Rangamati',
        banglaName: 'রাঙামাটি',
        focus: 'Kaptai lake valleys, backstrap-loom weaving, and hill community festivals',
        status: 'Explorer Ready',
      },
    ],
  },
  {
    id: 'rajshahi',
    name: 'Rajshahi',
    banglaName: 'রাজশাহী বিভাগ',
    subtitle: 'Varendra Terracotta & Silk Heritage',
    overview:
      'Set across the ancient Varendra tract and Padma plains, noted for early Buddhist and medieval brick monuments, silk weaving, and seasonal orchard harvests.',
    districts: [
      {
        code: '01',
        name: 'Rajshahi',
        banglaName: 'রাজশাহী',
        focus: 'Silk weaving guilds, Puthia temple complexes, and Padma riverbanks',
        status: 'District Archive',
      },
      {
        code: '02',
        name: 'Bogura',
        banglaName: 'বগুড়া',
        focus: 'Mahasthangarh citadel remains, Karatoya valley ruins, and artisanal curd',
        status: 'Explorer Ready',
      },
      {
        code: '03',
        name: 'Naogaon',
        banglaName: 'নওগাঁ',
        focus: 'Paharpur monastic courtyard, terracotta plaques, and Barind rice fields',
        status: 'District Archive',
      },
      {
        code: '04',
        name: 'Pabna',
        banglaName: 'পাবনা',
        focus: 'Handloom textiles, historic terracotta temples, and dairy traditions',
        status: 'Explorer Ready',
      },
    ],
  },
  {
    id: 'khulna',
    name: 'Khulna',
    banglaName: 'খুলনা বিভাগ',
    subtitle: 'Mangrove Estuary & Mystic Ballads',
    overview:
      'Defined by the tidal creeks of the Sundarbans, brick mosque architecture of the southern delta, and the literary and musical legacy of western Bengal.',
    districts: [
      {
        code: '01',
        name: 'Khulna',
        banglaName: 'খুলনা',
        focus: 'Sundarbans gateway, Rupsha river trade, and honey-collecting traditions',
        status: 'District Archive',
      },
      {
        code: '02',
        name: 'Bagerhat',
        banglaName: 'বাগেরহাট',
        focus: 'Historic mosque city brickwork, carved mihrabs, and tidal canal heritage',
        status: 'Explorer Ready',
      },
      {
        code: '03',
        name: 'Jashore',
        banglaName: 'যশোর',
        focus: 'Date-palm jaggery harvests, Nakshi Kantha stitching, and flower cultivation',
        status: 'District Archive',
      },
      {
        code: '04',
        name: 'Satkhira',
        banglaName: 'সাতক্ষীরা',
        focus: 'Mangrove honey craft, clay-pottery villages, and southern delta shrines',
        status: 'Explorer Ready',
      },
    ],
  },
  {
    id: 'sylhet',
    name: 'Sylhet',
    banglaName: 'সিলেট বিভাগ',
    subtitle: 'Haor Wetlands & Tea-Terraced Valleys',
    overview:
      'Shaped by the Surma and Kushiyara basins, expansive seasonal haor wetlands, stone-strewn hill streams, and centuries-old cane and mat weaving.',
    districts: [
      {
        code: '01',
        name: 'Sylhet',
        banglaName: 'সিলেট',
        focus: 'Shrine architecture, stone-bedded hill rivers, and Manipuri dance & weaving',
        status: 'District Archive',
      },
      {
        code: '02',
        name: 'Moulvibazar',
        banglaName: 'মৌলভীবাজার',
        focus: 'Highland tea gardens, Lawachara forest trails, and Monipuri handlooms',
        status: 'Explorer Ready',
      },
      {
        code: '03',
        name: 'Sunamganj',
        banglaName: 'সুনামগঞ্জ',
        focus: 'Tanguar Haor wetlands, limestone hills, and mystic folk song heritage',
        status: 'District Archive',
      },
      {
        code: '04',
        name: 'Habiganj',
        banglaName: 'হবিগঞ্জ',
        focus: 'Shitalpati reed-mat weaving, Rema-Kalenga woodland, and historic estates',
        status: 'Explorer Ready',
      },
    ],
  },
  {
    id: 'barishal',
    name: 'Barishal',
    banglaName: 'বরিশাল বিভাগ',
    subtitle: 'Tidal Canals & Floating Markets',
    overview:
      'Interlaced with rivers, backwater canals, and orchard islands where daily life, boatbuilding, and seasonal produce markets move with the tide.',
    districts: [
      {
        code: '01',
        name: 'Barishal',
        banglaName: 'বরিশাল',
        focus: 'Kirtankhola riverways, floating guava bazaars, and historic canal towns',
        status: 'District Archive',
      },
      {
        code: '02',
        name: 'Bhola',
        banglaName: 'ভোলা',
        focus: 'Estuarine island landscapes, Meghna river fisheries, and coastal embankments',
        status: 'Explorer Ready',
      },
      {
        code: '03',
        name: 'Patuakhali',
        banglaName: 'পটুয়াখালী',
        focus: 'Kuakata coastal horizons, Rakhine heritage settlements, and mangrove belts',
        status: 'District Archive',
      },
      {
        code: '04',
        name: 'Jhalokati',
        banglaName: 'ঝালকাঠি',
        focus: 'Floating hog-plum and guava canal markets and traditional boat carpentry',
        status: 'Explorer Ready',
      },
    ],
  },
  {
    id: 'rangpur',
    name: 'Rangpur',
    banglaName: 'রংপুর বিভাগ',
    subtitle: 'Northern Plains, Terracotta & Folk Theatre',
    overview:
      'Covering the Teesta and Karatoya plains, preserving intricate late-medieval terracotta temples, Shataranji floor weaving, and Bhawaiya folk songs.',
    districts: [
      {
        code: '01',
        name: 'Rangpur',
        banglaName: 'রংপুর',
        focus: 'Shataranji cotton rug weaving, Tajhat heritage estate, and Bhawaiya music',
        status: 'District Archive',
      },
      {
        code: '02',
        name: 'Dinajpur',
        banglaName: 'দিনাজপুর',
        focus: 'Kantanagar terracotta facade, Ramsagar water tank, and aromatic rice',
        status: 'Explorer Ready',
      },
      {
        code: '03',
        name: 'Kurigram',
        banglaName: 'কুড়িগ্রাম',
        focus: 'Brahmaputra char riverlands, Bhawaiya folk ballads, and bamboo crafts',
        status: 'District Archive',
      },
      {
        code: '04',
        name: 'Thakurgaon',
        banglaName: 'ঠাকুরগাঁও',
        focus: 'Ancient brick temple foundations, rural harvest festivals, and orchard crops',
        status: 'Explorer Ready',
      },
    ],
  },
  {
    id: 'mymensingh',
    name: 'Mymensingh',
    banglaName: 'ময়মনসিংহ বিভাগ',
    subtitle: 'Brahmaputra Ballads & Garo Foothills',
    overview:
      'Set along the Old Brahmaputra basin and northern foothills, home to epic folk ballads, Garo and Hajong cultural traditions, and Nakshi Kantha embroidery.',
    districts: [
      {
        code: '01',
        name: 'Mymensingh',
        banglaName: 'ময়মনসিংহ',
        focus: 'Shashi Lodge heritage architecture, Brahmaputra ghats, and folk ballads',
        status: 'District Archive',
      },
      {
        code: '02',
        name: 'Netrokona',
        banglaName: 'নেত্রকোণা',
        focus: 'Susang Durgapur ceramic clay hills, Garo traditions, and haor edges',
        status: 'Explorer Ready',
      },
      {
        code: '03',
        name: 'Jamalpur',
        banglaName: 'জামালপুর',
        focus: 'Nakshi Kantha embroidery guilds, hand-stitched textiles, and river crafts',
        status: 'District Archive',
      },
      {
        code: '04',
        name: 'Sherpur',
        banglaName: 'শেরপুর',
        focus: 'Garo hill foothills, Madhutila forests, and heritage rice varieties',
        status: 'Explorer Ready',
      },
    ],
  },
];

export const CULTURAL_STORIES = {
  eyebrow: 'LIVING CRAFTS · SAMPLE EXHIBITION FOLIOS',
  title: 'Hands That Carry Memory',
  lead: 'Across looms and courtyards, regional artisans preserve tactile knowledge passed down through patient rhythm and natural materials.',
  stories: [
    {
      id: 'jamdani-weaving',
      folioNumber: 'FOLIO 01 · SAMPLE EXHIBITION ENTRY',
      craftName: 'Jamdani Weaving',
      banglaTitle: 'জামদানি বয়নশিল্প',
      eyebrow: 'SHITALAKSHYA BASIN · HANDLOOM ARCHIVE',
      narrative:
        'Woven on traditional pit looms using fine cotton yarns, Jamdani motifs are inserted directly into the warp by hand with a bamboo or tamarind-wood needle—producing geometric florals that appear suspended within sheer cloth.',
      meta: [
        { label: 'Region', value: 'Narayanganj & Dhaka Basin' },
        { label: 'Medium', value: 'Handspun Cotton & Discontinuous Weft' },
      ],
      plateCode: 'FOLIO PLATE 01',
      alt: 'Archival plate placeholder illustrating Jamdani handloom weaving along the Shitalakshya basin',
      mediaPosition: 'left',
    },
    {
      id: 'nakshi-kantha',
      folioNumber: 'FOLIO 02 · SAMPLE EXHIBITION ENTRY',
      craftName: 'Nakshi Kantha Embroidery',
      banglaTitle: 'নকশী কাঁথা সূচিশিল্প',
      eyebrow: 'RURAL COURTYARDS · TEXTILE FOLKLORE',
      narrative:
        'Layered from reclaimed cotton saris and joined with rhythmic running stitches, Nakshi Kantha quilts carry lotus medallions, river waves, trees of life, and everyday village stories stitched thread by thread.',
      meta: [
        { label: 'Region', value: 'Jamalpur, Jashore & Rajshahi' },
        { label: 'Medium', value: 'Layered Cotton & Running Stitch' },
      ],
      plateCode: 'FOLIO PLATE 02',
      alt: 'Archival plate placeholder illustrating Nakshi Kantha embroidered cotton textiles',
      mediaPosition: 'right',
    },
  ],
};

export const FOOTER_INFO = {
  brandTitle: 'HERITAGE OF BANGLADESH',
  brandSubtitle: 'বাংলাদেশের ঐতিহ্য',
  mission:
    'A unified digital archive documenting regional culture, sixty-four historic districts, living crafts, and sustainable community travel across Bangladesh.',
  projectDetails: [
    { label: 'Scope', value: '8 Divisions · 64 Districts · 10 Categories' },
    { label: 'Archive Status', value: '5 Seeded Records in Backend · API Integration Upcoming' },
    { label: 'Repository', value: 'CSE346.6 ISD Lab · Heritage Platform' },
  ],
  colophonLeft: 'Archival Editorial Identity · Heritage of Bangladesh',
  colophonRight: 'Sample Exhibition Preview · Verified Platform Scope',
};
