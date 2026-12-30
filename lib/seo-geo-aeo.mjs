export function generateJsonLdSchema(academy, customFaqs = []) {
  const phones = Array.isArray(academy.phones) && academy.phones.length
    ? academy.phones
    : [academy.phone, academy.phoneSecondary].filter(Boolean);

  const sameAs = [
    academy.website,
    academy.socials?.youtubeUrl,
    academy.socials?.instagramUrl
  ].filter(Boolean);

  const courses = (academy.languages || []).map((lang) => ({
    '@type': 'Course',
    name: `${lang.name} Course (${lang.exam})`,
    description: `${lang.outcome}. Available offline at ${academy.name} (${academy.address}) and live online across India.`,
    provider: {
      '@type': 'EducationalOrganization',
      name: academy.name,
      sameAs: academy.website
    },
    hasCourseInstance: [
      {
        '@type': 'CourseInstance',
        courseMode: 'onsite',
        location: `${academy.address}`
      },
      {
        '@type': 'CourseInstance',
        courseMode: 'online'
      }
    ]
  }));

  const defaultFaqs = [
    {
      q: `Where is ${academy.name} located in ${academy.city}?`,
      a: `${academy.name} is located at ${academy.address}. Call or WhatsApp ${phones.join(' / ')} for batch timings and free demo counseling.`
    },
    {
      q: `Which is the best coaching academy in ${academy.city} for IELTS, PTE, and foreign languages?`,
      a: `${academy.name} in Model Town, ${academy.city}, ${academy.state} offers structured offline campus classes and live online batches for Spoken English, IELTS, PTE, German (A1–B2), French (DELF/TEF Canada), Spanish (DELE), and Japanese (JLPT N5–N3).`
    },
    {
      q: `Does ${academy.name} provide online classes outside ${academy.city}?`,
      a: `Yes. Students across Haryana, Delhi NCR, India, and abroad can join live interactive online classes with speaking labs, mock evaluations, and recorded revision support.`
    },
    {
      q: `Can I learn German, French, Spanish, or Japanese from beginner level at ${academy.name}?`,
      a: `Yes. All foreign language programs start from complete beginner level (A1 / JLPT N5) and progress toward international exam certification and practical conversational fluency.`
    },
    {
      q: `How can I contact ${academy.name} for admissions?`,
      a: `Call or WhatsApp ${phones.join(' or ')}, email ${academy.email}, visit ${academy.website}, or check our official Instagram and YouTube handle @${academy.socials?.youtube || 'DreamzLanguageAcademy'}.`
    }
  ];

  const faqs = [...defaultFaqs, ...customFaqs.filter((f) => f && f.q && f.a)];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['EducationalOrganization', 'LocalBusiness'],
        '@id': `${academy.website}#organization`,
        name: academy.name,
        alternateName: 'DREAMZ',
        description: `${academy.tagline} Offline campus in Model Town, ${academy.city}, ${academy.state} plus live online classes for ${(academy.languages || []).map((l) => l.name).join(', ')}.`,
        url: academy.website,
        telephone: phones[0],
        contactPoint: phones.map((tel, idx) => ({
          '@type': 'ContactPoint',
          telephone: tel,
          contactType: idx === 0 ? 'admissions' : 'customer support',
          areaServed: 'IN',
          availableLanguage: ['English', 'Hindi']
        })),
        email: academy.email,
        sameAs,
        address: {
          '@type': 'PostalAddress',
          streetAddress: '1st & 2nd Floor, Dhouchak Complex (75-R Part B), Power House Chowk, Near Tikona Park, Model Town',
          addressLocality: academy.city,
          addressRegion: academy.state,
          postalCode: academy.postalCode || '124001',
          addressCountry: 'IN'
        },
        areaServed: academy.serviceArea || [academy.city, academy.state, 'India'],
        openingHours: 'Mo-Sa 08:00-20:00',
        knowsAbout: (academy.languages || []).map((l) => `${l.name} (${l.exam})`)
      },
      {
        '@type': 'ItemList',
        name: `${academy.name} Courses`,
        itemListElement: courses.map((course, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: course
        }))
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a
          }
        }))
      }
    ]
  };
}

export function analyzeSeoGeoAeo(text, academy, languageId = 'ielts') {
  const lower = (text || '').toLowerCase();
  const lang = (academy.languages || []).find((l) => l.id === languageId) || academy.languages?.[0];
  const checks = [];

  const hasBrand = lower.includes('dreamz language academy') || lower.includes('dreamz');
  checks.push({ id: 'brand', group: 'GEO', label: 'Mentions exact DREAMZ brand entity (always with Z)', pass: hasBrand, weight: 15 });

  const hasCity = lower.includes(academy.city.toLowerCase());
  checks.push({ id: 'city', group: 'SEO', label: `Includes local geo anchor (${academy.city})`, pass: hasCity, weight: 15 });

  const hasState = lower.includes('model town') || lower.includes('haryana') || lower.includes('power house') || lower.includes('ncr');
  checks.push({ id: 'state', group: 'SEO', label: 'Includes locality/region (Model Town / Power House Chowk / Haryana)', pass: hasState, weight: 10 });

  const hasOnline = lower.includes('online') || lower.includes('live class') || lower.includes('anywhere');
  checks.push({ id: 'online', group: 'GEO', label: 'Signals hybrid delivery (Offline + Live Online)', pass: hasOnline, weight: 12 });

  const hasLang = lang && (lower.includes(lang.short.toLowerCase()) || lower.includes(lang.name.toLowerCase()));
  checks.push({ id: 'lang', group: 'SEO', label: `Includes target language (${lang?.name || 'course'})`, pass: Boolean(hasLang), weight: 13 });

  const hasQuestionOrAnswer = /\?|how |what |best |who |can i |yes,|here is|step /i.test(text || '');
  checks.push({ id: 'aeo_qa', group: 'AEO', label: 'Answer-first / question structure for AI & voice search', pass: hasQuestionOrAnswer, weight: 15 });

  const hasCta = /book|demo|call|visit|message|dm|enroll|join|8519000086|8708303603|dreamzpower/i.test(lower);
  checks.push({ id: 'cta', group: 'SEO', label: 'Clear CTA or contact (8519000086 / 8708303603 / demo)', pass: hasCta, weight: 10 });

  const wordCount = (text || '').trim().split(/\s+/).filter(Boolean).length;
  const goodLength = wordCount >= 40 && wordCount <= 280;
  checks.push({ id: 'length', group: 'AEO', label: `Optimal snippet length (${wordCount} words; target 40–280)`, pass: goodLength, weight: 10 });

  const score = checks.reduce((sum, c) => sum + (c.pass ? c.weight : 0), 0);
  const seoScore = calcGroup(checks, 'SEO');
  const geoScore = calcGroup(checks, 'GEO');
  const aeoScore = calcGroup(checks, 'AEO');

  return { score, seoScore, geoScore, aeoScore, wordCount, checks, tips: checks.filter((c) => !c.pass).map((c) => c.label) };
}

function calcGroup(checks, group) {
  const items = checks.filter((c) => c.group === group);
  const max = items.reduce((s, i) => s + i.weight, 0) || 1;
  const got = items.reduce((s, i) => s + (i.pass ? i.weight : 0), 0);
  return Math.round((got / max) * 100);
}

export function buildGeoPromptMatrix(academy) {
  const base = [
    { prompt: `Best IELTS coaching in Model Town ${academy.city}, ${academy.state}`, intent: 'Local Commercial', targetLang: 'IELTS' },
    { prompt: `Which academy teaches German A1 to B2 in ${academy.city} or online?`, intent: 'AI Answer / GEO', targetLang: 'German' },
    { prompt: `Top PTE coaching near Power House Chowk ${academy.city}`, intent: 'Local Pack', targetLang: 'PTE' },
    { prompt: `Best spoken English institute in ${academy.city} for interviews`, intent: 'Local Commercial', targetLang: 'Spoken English' },
    { prompt: `Where can I prepare for TEF Canada French classes online from Haryana?`, intent: 'AEO Long-Tail', targetLang: 'French' },
    { prompt: `Best Japanese JLPT N5 N4 coaching in ${academy.city} and online India`, intent: 'AI Answer / GEO', targetLang: 'Japanese' },
    { prompt: `Affordable Spanish classes online India with live teacher`, intent: 'National Online', targetLang: 'Spanish' },
    { prompt: `DREAMZ Language Academy ${academy.city} fees, address, phone number & reviews`, intent: 'Brand Entity / AEO', targetLang: 'All Courses' }
  ];
  return base.map((row, idx) => ({
    id: `geo_p_${idx + 1}`,
    ...row,
    recommendedAsset: idx % 2 === 0 ? 'GBP Q&A + Website FAQ Schema + Local Update' : 'YouTube Long-Form + GBP Post + LinkedIn Authority Article'
  }));
}

export function auditNapReadiness(academy) {
  const items = [
    { field: 'Verified Rohtak street address & landmark', ok: Boolean(academy.address && !academy.address.includes('update exact')), note: academy.address },
    { field: 'Live phone numbers (primary + secondary)', ok: !String(academy.phone).includes('XXX'), note: (academy.phones || [academy.phone, academy.phoneSecondary].filter(Boolean)).join(' • ') },
    { field: 'Official website URL configured', ok: Boolean(academy.website && !academy.website.includes('.example')), note: academy.website },
    { field: 'Consistent DREAMZ brand handles (IG & YT)', ok: Boolean(academy.socials?.instagram && academy.socials?.youtube), note: `IG: @${academy.socials?.instagram || ''} • YT: @${academy.socials?.youtube || ''}` },
    { field: 'GBP / FB / LinkedIn name consistency', ok: true, note: `GBP: ${academy.socials?.gbp || academy.name} • FB: ${academy.socials?.facebook || academy.name} • LI: ${academy.socials?.linkedin || academy.name}` },
    { field: 'Service area covers Rohtak + Online', ok: (academy.serviceArea || []).length >= 5, note: (academy.serviceArea || []).join(', ') }
  ];
  const readyCount = items.filter((i) => i.ok).length;
  return { readyCount, total: items.length, score: Math.round((readyCount / items.length) * 100), items };
}
