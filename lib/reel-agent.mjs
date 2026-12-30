import { generateResearchRadar } from './ai-engine.mjs';

export const LANG_THEMES = {
  german: {
    name: 'German',
    flagColors: ['#0a0a0a', '#dd0000', '#ffce00'],
    accent: '#facc15',
    secondary: '#dc2626',
    destination: 'GERMANY',
    phrase: '„Ich bin bereit.“',
    meaning: 'I am ready.',
    brollPlan: ['city.mp4', 'money2.mp4', 'office.mp4', 'celebrate.mp4'],
    photos: ['german-bg-1-berlin.jpg', 'german-bg-2-campus.jpg', 'german-bg-3-office.jpg', 'german-bg-4-celebrate.jpg', 'german-bg-5-city.jpg'],
    ladder: ['A1', 'A2', 'B1', 'B2'],
    ctaWord: 'GERMAN'
  },
  french: {
    name: 'French',
    flagColors: ['#0055a4', '#ffffff', '#ef4135'],
    accent: '#facc15',
    secondary: '#2563eb',
    destination: 'CANADA & FRANCE',
    phrase: '« Je suis prêt. »',
    meaning: 'I am ready.',
    brollPlan: ['office.mp4', 'money2.mp4', 'celebrate.mp4'],
    photos: ['reel-bg-5-global.jpg', 'german-bg-2-campus.jpg', 'german-bg-4-celebrate.jpg', 'reel-bg-3-mentor.jpg'],
    ladder: ['A1', 'A2', 'B1', 'B2'],
    ctaWord: 'FRENCH'
  },
  spanish: {
    name: 'Spanish',
    flagColors: ['#aa151b', '#f1bf00', '#aa151b'],
    accent: '#facc15',
    secondary: '#dc2626',
    destination: 'SPAIN & GLOBAL',
    phrase: '« Estoy listo. »',
    meaning: 'I am ready.',
    brollPlan: ['office.mp4', 'celebrate.mp4', 'money2.mp4'],
    photos: ['reel-bg-5-global.jpg', 'german-bg-5-city.jpg', 'reel-bg-2-speaking.jpg', 'reel-bg-4-score.jpg'],
    ladder: ['A1', 'A2', 'B1', 'B2'],
    ctaWord: 'SPANISH'
  },
  japanese: {
    name: 'Japanese',
    flagColors: ['#ffffff', '#bc002d', '#ffffff'],
    accent: '#facc15',
    secondary: '#dc2626',
    destination: 'JAPAN',
    phrase: '「準備できました。」',
    meaning: 'I am ready.',
    brollPlan: ['office.mp4', 'money2.mp4', 'celebrate.mp4'],
    photos: ['reel-bg-5-global.jpg', 'german-bg-5-city.jpg', 'german-bg-3-office.jpg', 'reel-bg-4-score.jpg'],
    ladder: ['N5', 'N4', 'N3', 'N2'],
    ctaWord: 'JAPANESE'
  },
  ielts: {
    name: 'IELTS',
    flagColors: ['#dc2626', '#facc15', '#dc2626'],
    accent: '#facc15',
    secondary: '#dc2626',
    destination: 'UK • CANADA • AUS',
    phrase: '"Speak, don\'t memorize."',
    meaning: 'Daily output wins Band 8.',
    brollPlan: ['office.mp4', 'money2.mp4', 'celebrate.mp4'],
    photos: ['reel-bg-1-hook.jpg', 'reel-bg-2-speaking.jpg', 'reel-bg-3-mentor.jpg', 'reel-bg-4-score.jpg', 'reel-bg-5-global.jpg'],
    ladder: ['6.0', '6.5', '7.5', '8.0+'],
    ctaWord: 'IELTS'
  },
  pte: {
    name: 'PTE',
    flagColors: ['#0284c7', '#facc15', '#22c55e'],
    accent: '#38bdf8',
    secondary: '#22c55e',
    destination: 'AUSTRALIA • UK • NZ',
    phrase: '"Clarity beats speed."',
    meaning: 'Real AI-scoring strategy.',
    brollPlan: ['office.mp4', 'celebrate.mp4', 'money2.mp4'],
    photos: ['reel-bg-1-hook.jpg', 'reel-bg-2-speaking.jpg', 'reel-bg-3-mentor.jpg', 'reel-bg-4-score.jpg'],
    ladder: ['58', '65', '73', '79+'],
    ctaWord: 'PTE'
  },
  english: {
    name: 'Spoken English',
    flagColors: ['#6366f1', '#facc15', '#22c55e'],
    accent: '#facc15',
    secondary: '#6366f1',
    destination: 'GLOBAL CAREERS',
    phrase: '"Own the room."',
    meaning: 'Speak without hesitation.',
    brollPlan: ['office.mp4', 'celebrate.mp4', 'money2.mp4'],
    photos: ['reel-bg-2-speaking.jpg', 'reel-bg-3-mentor.jpg', 'german-bg-3-office.jpg', 'german-bg-4-celebrate.jpg'],
    ladder: ['BASE', 'CLEAR', 'BOLD', 'PRO'],
    ctaWord: 'ENGLISH'
  }
};

export function detectLanguageFromTopic(topic = '', fallback = 'german') {
  const low = topic.toLowerCase();
  if (/german|deutsch|goethe|ausbildung|berlin|munich/.test(low)) return 'german';
  if (/french|francais|français|tef|delf|dalf|paris|crs/.test(low)) return 'french';
  if (/spanish|español|espanol|dele|madrid/.test(low)) return 'spanish';
  if (/japanese|japan|jlpt|kanji|tokyo/.test(low)) return 'japanese';
  if (/ielts|band 7|band 8|cue card/.test(low)) return 'ielts';
  if (/pte|pearson|79\+/.test(low)) return 'pte';
  if (/english|spoken|fluency|interview|grammar/.test(low)) return 'english';
  return LANG_THEMES[fallback] ? fallback : 'german';
}

function cleanJson(text) {
  const trimmed = (text || '').trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const cand = fence ? fence[1].trim() : trimmed;
  const s = cand.indexOf('{');
  const e = cand.lastIndexOf('}');
  return JSON.parse(s !== -1 && e > s ? cand.slice(s, e + 1) : cand);
}

async function callAi(prompt, sys, settings = {}) {
  const keys = settings.aiKeys || {};
  const preferred = settings.aiProvider || (keys.groqApiKey ? 'groq' : keys.geminiApiKey ? 'gemini' : 'builtin');
  const order = [preferred];
  if (preferred !== 'groq' && keys.groqApiKey) order.push('groq');
  if (preferred !== 'gemini' && keys.geminiApiKey) order.push('gemini');

  for (const p of order) {
    try {
      if (p === 'groq' && keys.groqApiKey) {
        const mRes = await fetch('https://api.groq.com/openai/v1/models', {
          headers: { Authorization: `Bearer ${keys.groqApiKey}` }
        });
        let model = 'llama-3.1-8b-instant';
        if (mRes.ok) {
          const md = await mRes.json();
          const ids = (md.data || []).map((x) => x.id).filter((id) => id && !/whisper|tts|guard|embed|vision|audio|playai|compound/i.test(id));
          model = ids.find((id) => /gpt-oss-120b|llama-3\.3|llama-4/i.test(id)) || ids.find((id) => /gpt-oss|qwen|llama/i.test(id)) || ids[0] || model;
        }
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${keys.groqApiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, temperature: 0.85, messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }] })
        });
        if (!res.ok) throw new Error(`Groq ${res.status}`);
        const d = await res.json();
        return { text: d?.choices?.[0]?.message?.content || '', providerUsed: `groq:${model}` };
      }
      if (p === 'gemini' && keys.geminiApiKey) {
        const model = keys.geminiModel || 'gemini-2.0-flash';
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keys.geminiApiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.85 } })
        });
        if (!res.ok) throw new Error(`Gemini ${res.status}`);
        const d = await res.json();
        return { text: d?.candidates?.[0]?.content?.parts?.[0]?.text || '', providerUsed: `gemini:${model}` };
      }
    } catch (err) {
      console.warn(`[reel-agent] ${p} skipped:`, err.message);
    }
  }
  return null;
}

export async function planReelStoryboard({ topic = '', languageId = '', academy, settings = {} }) {
  const chosenLang = languageId
    ? (LANG_THEMES[languageId] ? languageId : detectLanguageFromTopic(languageId, 'german'))
    : detectLanguageFromTopic(topic, 'german');
  const theme = LANG_THEMES[chosenLang];

  // If no topic provided, auto-research a punchy angle!
  const radar = generateResearchRadar(academy, chosenLang);
  const researchedTopic = topic?.trim() || radar[0]?.topic || `Why ${theme.name} unlocks global careers faster than you think`;

  const sys = `You are an elite viral short-form video director (Iman Gadzhi / Ali Abdaal / Alex Hormozi pacing) for ${academy.name} (ALWAYS spell DREAMZ with a Z) at Model Town, Rohtak & Live Online India.
Write a FAST, punchy, scroll-stopping 40–50 second vertical Reel/Short script (10 beats total) for ${theme.name}.
CRITICAL RULES:
- Start with a sharp curiosity-gap hook (NEVER start with "Stop scrolling" or "Hello guys").
- NEVER put phone numbers in the narration text! Phone numbers & address appear ONLY on screen in the outro.
- End narration smoothly with: "Comment ${theme.ctaWord} below for a free demo class, or visit dreamzpower.com."
- Keep each beat's narration SHORT (6–13 words max so visual cuts happen every 2.5–3.5 seconds!).
Return STRICT valid JSON only:
{
  "title": "Viral Short title #Shorts",
  "hookReason": "Why this stops the scroll",
  "captionPost": "Ready-to-post YouTube/Instagram caption with hashtags",
  "beats": [
    {
      "badge": "2-3 word uppercase badge",
      "headline": "Short bold headline (3-6 words)",
      "highlight": "1-2 word highlight inside headline",
      "subline": "Optional short punchy subtext",
      "visualType": "hook|stat|strike|reveal|cards|split|ladder|phrase|global|cta",
      "statValue": "optional big stat like 90% or €0",
      "narration": "6-13 spoken words for this beat"
    }
  ]
}`;

  const prompt = `Language: ${theme.name}\nTopic: "${researchedTopic}"\nDestination/Outcome vibe: ${theme.destination}\nSignature phrase: ${theme.phrase} (${theme.meaning})\nGenerate 10 tight cinematic beats.`;

  let plan = null;
  let providerUsed = 'builtin_director ($0)';

  const ai = await callAi(prompt, sys, settings);
  if (ai?.text) {
    try {
      const parsed = cleanJson(ai.text);
      if (Array.isArray(parsed.beats) && parsed.beats.length >= 6) {
        plan = parsed;
        providerUsed = ai.providerUsed;
      }
    } catch (err) {
      console.warn('[reel-agent] JSON parse fallback:', err.message);
    }
  }

  if (!plan) {
    plan = {
      title: `${theme.name}: ${researchedTopic.slice(0, 62)} #Shorts`,
      hookReason: 'Contrasts a bold expectation with the hidden bottleneck most Indian students overlook.',
      captionPost: `${researchedTopic}\n\nDREAMZ Language Academy — Model Town, Rohtak & Live Online India.\nComment "${theme.ctaWord}" for a free demo!\n📞 +91-8519000086 | +91-8708303603\n🌐 www.dreamzpower.com\n\n#${theme.name.replace(/\s+/g, '')} #DREAMZLanguageAcademy #Rohtak #StudyAbroad #Shorts`,
      beats: [
        { badge: `${theme.name.toUpperCase()} REALITY`, headline: theme.name === 'German' ? 'Germany is €0 tuition.' : researchedTopic.slice(0, 34), highlight: theme.name === 'German' ? '€0 tuition.' : theme.name, subline: 'So why do most miss out?', visualType: 'hook', narration: theme.name === 'German' ? 'Germany has zero euro tuition fees. So why do ninety percent miss out?' : `${researchedTopic}. Let's fix that in forty seconds.` },
        { badge: 'THE HARD TRUTH', headline: 'Not grades. Not luck.', highlight: 'Not luck.', statValue: '90%', visualType: 'stat', narration: 'It is not your grades, and it is not your luck.' },
        { badge: 'SKIP THE DEBT', headline: 'Stop overpaying loans.', highlight: 'overpaying', statValue: '₹40L', visualType: 'strike', narration: 'You do not need massive loans or months of useless theory.' },
        { badge: 'THE REAL KEY', headline: `${theme.name} opens doors.`, highlight: theme.name, subline: theme.destination, visualType: 'reveal', narration: `The real advantage is mastering ${theme.name} for real-world speaking.` },
        { badge: 'LIFE & CAREERS', headline: 'Work, earn & grow.', highlight: 'Work, earn', visualType: 'cards', narration: `Global universities, better careers, and earning in a stronger economy.` },
        { badge: 'BIGGEST MISTAKE', headline: 'Apps ≠ live fluency.', highlight: 'live fluency.', visualType: 'split', narration: 'Random app streaks will not save you in a real speaking exam.' },
        { badge: 'YOUR LADDER', headline: `${theme.ladder[0]} → ${theme.ladder[3]} roadmap.`, highlight: theme.ladder[3], visualType: 'ladder', narration: `Follow a clear ladder from ${theme.ladder[0]} all the way to ${theme.ladder[3]}.` },
        { badge: 'SAY THIS TODAY', headline: theme.phrase, highlight: '', subline: theme.meaning, visualType: 'phrase', narration: `Say this out loud right now. ${theme.meaning}` },
        { badge: 'ROHTAK → GLOBAL', headline: 'Campus & Live Online.', highlight: 'Live Online.', visualType: 'global', narration: 'Join Dreamz Language Academy in Model Town, Rohtak, or live online across India.' },
        { badge: `FREE ${theme.name.toUpperCase()} DEMO`, headline: 'Your Dreams. Our Passion.', highlight: '', visualType: 'cta', narration: `Comment ${theme.ctaWord} below for a free demo class, or visit dreamzpower.com.` }
      ]
    };
  }

  // Enforce NO spoken phone numbers in any narration beat!
  plan.beats = plan.beats.map((b, i) => ({
    index: i,
    ...b,
    narration: String(b.narration || '').replace(/\b8519000086\b|\b8708303603\b/g, '').trim(),
    brollHint: theme.brollPlan[i % theme.brollPlan.length] || null,
    photoHint: theme.photos[i % theme.photos.length] || 'reel-bg-5-global.jpg'
  }));

  const safeTopicArg = researchedTopic.replace(/"/g, "'");
  const cliCommand = `cd /Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine && npm run agent -- --lang=${chosenLang} --topic="${safeTopicArg}"`;

  return {
    languageId: chosenLang,
    languageName: theme.name,
    topic: researchedTopic,
    providerUsed,
    theme,
    ...plan,
    fullScript: plan.beats.map((b) => b.narration).join(' '),
    cliCommand,
    cliUploadCommand: `${cliCommand} --upload`
  };
}
