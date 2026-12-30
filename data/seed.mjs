import { DEFAULT_ACADEMY } from '../lib/academy.mjs';
import { buildXIntentUrl } from '../lib/connectors.mjs';
import { analyzeSeoGeoAeo } from '../lib/seo-geo-aeo.mjs';

export function createSeedData() {
  const now = Date.now();
  const inHours = (h) => new Date(now + h * 3600_000).toISOString();
  const hoursAgo = (h) => new Date(now - h * 3600_000).toISOString();

  const gbpSample = `Looking for the best IELTS coaching in Model Town, Rohtak or live online IELTS classes in India? At DREAMZ Language Academy (1st & 2nd Floor, Dhouchak Complex 75-R Part B, Power House Chowk, Near Tikona Park, Model Town, Rohtak, Haryana 124001), we help students target Band 7.5–8.5 through daily speaking labs, writing feedback, and timed mock exams.\n\nCan beginners join? Yes! We assess your current English level first and place you in a small batch — offline at our Rohtak campus or live online pan-India.\n\nCall or WhatsApp +91-8519000086 / +91-8708303603 or visit https://www.dreamzpower.com to book your free demo at DREAMZ Language Academy today!`;

  return {
    academy: DEFAULT_ACADEMY,
    settings: {
      aiProvider: process.env.VERCEL ? 'builtin' : 'ollama',
      aiKeys: {
        geminiApiKey: '',
        geminiModel: 'gemini-2.0-flash',
        groqApiKey: '',
        groqModel: 'llama-3.3-70b-versatile',
        ollamaUrl: 'http://localhost:11434',
        ollamaModel: 'qwen2.5:7b'
      },
      liveMode: false,
      schedulerEnabled: true,
      autoDraftReplies: true,
      connectors: {
        googleClientId: '',
        googleClientSecret: '',
        googleRedirectUri: '',
        includeGbpScope: false,
        googleTokenExpiresAt: 0,
        youtubeAccessToken: '',
        youtubeRefreshToken: '',
        youtubeChannelId: '',
        linkedinAccessToken: '',
        linkedinPersonUrn: '',
        linkedinOrgUrn: '',
        xPersonalAccessToken: '',
        xCompanyAccessToken: '',
        gbpAccessToken: '',
        gbpAccountId: '',
        gbpLocationId: ''
      }
    },
    contentQueue: [
      {
        id: 'cnt_li_1',
        platform: 'linkedin_personal',
        languageId: 'ielts',
        title: '[LI Personal] Why IELTS Band 6.5 plateaus happen',
        body: `Unpopular opinion from running DREAMZ Language Academy in Model Town, Rohtak:\n\nMost students don't fail IELTS because their English is weak.\nThey fail because their coaching treats speaking like a memory exam.\n\nHanding out 50 cue-card scripts creates robotic answers.\nExaminers spot it in 10 seconds.\n\nHere's what actually jumps students from 6.0 → 7.5+:\n→ Unscripted 2-minute drills daily\n→ Exact hesitation & pronunciation audits\n→ Realistic mock pressure every week\n\nSame rule in our Rohtak campus AND our live online India batches.\n\nDo memorized templates help or hurt? Be honest. 👇\n\n#IELTS #Rohtak #StudyAbroad #DREAMZLanguageAcademy`,
        status: 'scheduled',
        scheduledFor: inHours(3),
        createdAt: hoursAgo(2),
        intentUrl: null
      },
      {
        id: 'cnt_x_1',
        platform: 'x_personal',
        languageId: 'english',
        title: '[X Personal] Fluency vs Grammar myth',
        body: `Hot take: Knowing 100 grammar rules and freezing in a job interview is worse than speaking simple, clear English with confidence.\n\nStop studying English silently like history.\nOpen your mouth. Get corrected. Repeat.\n\n— DREAMZ Language Academy`,
        status: 'scheduled',
        scheduledFor: inHours(5),
        createdAt: hoursAgo(1),
        intentUrl: buildXIntentUrl(`Hot take: Knowing 100 grammar rules and freezing in a job interview is worse than speaking simple, clear English with confidence.\n\nStop studying English silently like history.\nOpen your mouth. Get corrected. Repeat.\n\n— DREAMZ Language Academy`)
      },
      {
        id: 'cnt_xc_1',
        platform: 'x_company',
        languageId: 'german',
        title: '[X Company] German A1→B2 roadmap tip',
        body: `Thinking about Germany (Study / Ausbildung / Tech)?\n\nDon't rush Goethe A1 in 3 weeks and hope B1 magically works.\nMaster articles (der/die/das) + speaking rhythm early.\n\nOffline in Rohtak + Live Online • DREAMZ Language Academy • 8519000086 #German`,
        status: 'draft',
        scheduledFor: inHours(8),
        createdAt: hoursAgo(4),
        intentUrl: buildXIntentUrl(`Thinking about Germany (Study / Ausbildung / Tech)?\n\nDon't rush Goethe A1 in 3 weeks and hope B1 magically works.\nMaster articles (der/die/das) + speaking rhythm early.\n\nOffline in Rohtak + Live Online • DREAMZ Language Academy • 8519000086 #German`)
      },
      {
        id: 'cnt_gbp_1',
        platform: 'gbp',
        postType: 'STANDARD',
        languageId: 'ielts',
        title: '[GBP SEO/GEO] Best IELTS Coaching in Model Town, Rohtak & Online',
        body: gbpSample,
        status: 'scheduled',
        scheduledFor: inHours(4),
        createdAt: hoursAgo(3),
        seoAudit: analyzeSeoGeoAeo(gbpSample, DEFAULT_ACADEMY, 'ielts')
      },
      {
        id: 'cnt_ytl_1',
        platform: 'youtube_long',
        languageId: 'japanese',
        title: 'Japanese JLPT N5 to Job in Japan: Real Roadmap (DREAMZ Rohtak & Online)',
        body: `[00:00–00:35 HOOK] Everyone watches anime and thinks learning Japanese takes 5 years. Here is the real JLPT N5 → N3 timeline.\n\n[00:35–03:00 SCRIPT ORDER] Hiragana (7 days) → Katakana (5 days) → Core Kanji + daily audio.\n\n[03:00–07:00 CAREERS] Tech jobs, engineering roles, scholarships, and why speaking beats textbook reading.\n\n[07:00–08:30 CTA] Join DREAMZ Language Academy offline in Model Town, Rohtak or live online. Call 8519000086 / 8708303603.`,
        description: `Complete Japanese JLPT N5–N3 roadmap by DREAMZ Language Academy (@DreamzLanguageAcademy).\nCampus: 1st & 2nd Floor, Dhouchak Complex (75-R Part B), Power House Chowk, Near Tikona Park, Model Town, Rohtak, Haryana 124001\nCall / WhatsApp: +91-8519000086 | +91-8708303603\nWebsite: https://www.dreamzpower.com`,
        tags: ['JLPT N5', 'Japanese classes Rohtak', 'learn Japanese online India', 'DREAMZ Language Academy', 'DreamzLanguageAcademy'],
        pinnedComment: `Want to study or work in Japan? Comment "JAPAN" + your background! Call/WhatsApp 8519000086 or 8708303603 for batch details.`,
        status: 'draft',
        scheduledFor: inHours(24),
        createdAt: hoursAgo(6)
      },
      {
        id: 'cnt_yts_1',
        platform: 'youtube_short',
        languageId: 'pte',
        title: 'PTE Speaking Mistake Killing Your 79+ Score! #Shorts',
        body: `[0–2s HOOK] "Stop speaking like a robot on PTE Read Aloud!"\n[2–18s FIX] Natural speed + clear stress beats fake hyper-fast mumbling.\n[18–35s DEMO] Show 1 bad example vs 1 clean example.\n[35–42s CTA] Comment your PTE target score — DREAMZ Language Academy (@DreamzLanguageAcademy).`,
        description: `Fix your PTE Speaking score fast! #Shorts #PTE #Rohtak #DREAMZLanguageAcademy\nCall: 8519000086 / 8708303603`,
        tags: ['Shorts', 'PTE', 'PTE 79', 'PTE coaching Rohtak', 'DREAMZ Language Academy'],
        pinnedComment: `PTE Academic or PTE Core? Comment below!`,
        status: 'scheduled',
        scheduledFor: inHours(6),
        createdAt: hoursAgo(2)
      }
    ],
    linkedinTargets: [
      {
        id: 'li_t_1',
        company: 'Large Test-Prep / EdTech Chains',
        postTopic: '"Our AI app guarantees Band 8 fluency in 15 days with zero live classes."',
        targetUrl: 'https://www.linkedin.com/feed/',
        style: 'contrarian',
        languageId: 'ielts',
        status: 'ready',
        generatedComment: `Bold claim — until a student freezes 40 seconds into a real IELTS Speaking Part 2 cue card. Apps are awesome for drills, terrible for fixing nervous pauses and real human follow-ups. Show us unedited Band 8 speaking transformations from app-only users and I'll gladly change my mind.`,
        createdAt: hoursAgo(3)
      },
      {
        id: 'li_t_2',
        company: 'Corporate HR / Recruiting Firms',
        postTopic: '"Fresh graduates have great technical skills but fail interviews on communication."',
        targetUrl: 'https://www.linkedin.com/feed/',
        style: 'myth_buster',
        languageId: 'english',
        status: 'ready',
        generatedComment: `100% real — we see sharp engineers and grads from Haryana hit this wall every week. Wild part? Colleges give them 4 years of theory and maybe 4 minutes of evaluated spoken English. Until communication is trained out loud like a lab subject, this gap keeps getting wider.`,
        createdAt: hoursAgo(1)
      },
      {
        id: 'li_t_3',
        company: 'Global Mobility / Germany Hiring Consultants',
        postTopic: '"Indians can land great German tech/nursing jobs knowing only basic A1."',
        targetUrl: 'https://www.linkedin.com/feed/',
        style: 'contrarian',
        languageId: 'german',
        status: 'ready',
        generatedComment: `Landing the visa is step 1 — surviving day-to-day teams, rent contracts, and patient/client calls is where A1 reality hits hard. Pushing B1/B2 early saves candidates months of stress (and companies huge churn). Shortcuts look cheap right up until onboarding.`,
        createdAt: hoursAgo(5)
      }
    ],
    commentsInbox: [
      {
        id: 'cmt_1',
        platform: 'youtube',
        author: 'Aarav Hooda',
        videoOrLocation: 'IELTS Band 7.5 Strategy (@DreamzLanguageAcademy)',
        text: 'Sir do you have evening online batch for IELTS? What are the fees and demo timing?',
        intent: 'HOT_LEAD',
        languageId: 'ielts',
        status: 'pending',
        externalId: 'yt_cmt_demo_1',
        draftReply: 'Hey Aarav! Yes — DREAMZ Language Academy runs live evening online IELTS batches as well as offline classes in Model Town, Rohtak. Call or WhatsApp +91-8519000086 / +91-8708303603 for a free demo & batch timings!',
        createdAt: hoursAgo(1)
      },
      {
        id: 'cmt_2',
        platform: 'youtube',
        author: 'Sneha Malik',
        videoOrLocation: 'German A1 to B2 Roadmap #Shorts',
        text: 'Can I start German from scratch if I am working full-time? Is B1 really hard?',
        intent: 'QUESTION',
        languageId: 'german',
        status: 'pending',
        externalId: 'yt_cmt_demo_2',
        draftReply: 'Great question, Sneha! Yes, many working professionals start from zero (A1) with us in live online batches at DREAMZ Language Academy. B1 feels manageable when you build daily speaking habits early. When are you planning to start?',
        createdAt: hoursAgo(2)
      },
      {
        id: 'cmt_3',
        platform: 'gbp',
        author: 'Rohit Deswal',
        videoOrLocation: 'DREAMZ Language Academy — GBP Review (5★)',
        text: 'Best spoken English and IELTS coaching in Rohtak! Trainers actually correct every speaking mistake instead of just giving PDFs.',
        intent: 'PRAISE',
        languageId: 'ielts',
        status: 'pending',
        externalId: 'gbp_rev_demo_1',
        draftReply: 'Thank you so much, Rohit! We appreciate your trust in DREAMZ Language Academy, Model Town, Rohtak. Active speaking feedback is exactly what we focus on across our offline and live online batches. Wishing you the very best!',
        createdAt: hoursAgo(4)
      },
      {
        id: 'cmt_4',
        platform: 'x',
        author: '@studyabroad_hr',
        videoOrLocation: 'X Mention — French TEF Canada',
        text: 'Wait — does TEF Canada coaching work online or do you need offline classes in Rohtak?',
        intent: 'HOT_LEAD',
        languageId: 'french',
        status: 'pending',
        externalId: 'x_rep_demo_1',
        draftReply: 'Works brilliantly both ways! Our live online TEF Canada batch covers daily speaking/listening drills — exact same curriculum as our Model Town, Rohtak campus. Call/WhatsApp 8519000086 for a free level check!',
        createdAt: hoursAgo(2)
      }
    ],
    customFaqs: [
      {
        id: 'faq_1',
        q: 'Does DREAMZ Language Academy teach German, French, Spanish, and Japanese in Rohtak?',
        a: 'Yes. Alongside Spoken English, IELTS, and PTE, DREAMZ Language Academy runs structured beginner-to-advanced batches for German (A1–B2), French (DELF/TEF Canada), Spanish (DELE), and Japanese (JLPT N5–N3) both offline in Model Town, Rohtak and live online.'
      }
    ],
    logs: [
      {
        id: 'log_seed_1',
        timestamp: hoursAgo(1),
        level: 'info',
        scope: 'system',
        message: 'DREAMZ Language Academy Automation Engine configured with local Ollama (qwen2.5:7b) + $0 Built-in fallback.'
      },
      {
        id: 'log_seed_2',
        timestamp: hoursAgo(1),
        level: 'info',
        scope: 'seo-geo',
        message: 'Verified Model Town Rohtak address (Dhouchak Complex 75-R Part B), phones (8519000086 / 8708303603), and all 7 course schemas.'
      }
    ]
  };
}
