import { analyzeSeoGeoAeo } from './seo-geo-aeo.mjs';
import { buildXIntentUrl } from './connectors.mjs';

function pickLang(academy, languageId) {
  return (academy.languages || []).find((l) => l.id === languageId) || academy.languages?.[0];
}

function cleanJson(text) {
  const trimmed = (text || '').trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    return JSON.parse(candidate.slice(start, end + 1));
  }
  return JSON.parse(candidate);
}

let cachedGroqModel = null;

async function pickGroqModel(apiKey, preferred) {
  if (preferred && preferred !== 'llama-3.3-70b-versatile') return preferred;
  if (cachedGroqModel) return cachedGroqModel;
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` }
    });
    if (res.ok) {
      const data = await res.json();
      const models = (data?.data || [])
        .map((m) => m.id)
        .filter((id) => id && !/whisper|tts|guard|embed|vision|audio|playai|compound/i.test(id));
      const ranked =
        models.find((id) => /llama-3\.3|llama-4|llama3-70b|llama-3\.1-70b/i.test(id)) ||
        models.find((id) => /qwen.*(32b|72b|14b|7b)|deepseek|gpt-oss/i.test(id)) ||
        models.find((id) => /llama|gemma|mixtral/i.test(id)) ||
        models[0];
      if (ranked) {
        cachedGroqModel = ranked;
        return ranked;
      }
    }
  } catch {
    // Fallback below
  }
  return 'llama-3.1-8b-instant';
}

async function callExternalLlm(prompt, systemPrompt, settings = {}) {
  const preferred = settings.aiProvider || 'ollama';
  const keys = settings.aiKeys || {};

  // Build resilient free-tier fallback chain so a 402/429 never breaks generation
  const order = [preferred];
  if (preferred === 'gemini' && keys.groqApiKey) order.push('groq');
  if (preferred === 'groq' && keys.geminiApiKey) order.push('gemini');

  let lastErr = null;
  for (const provider of order) {
    try {
      if (provider === 'gemini' && keys.geminiApiKey) {
        const model = keys.geminiModel || 'gemini-2.0-flash';
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keys.geminiApiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.8 }
          })
        });
        if (!res.ok) throw new Error(`Gemini API ${res.status}: ${(await res.text()).slice(0, 180)}`);
        const data = await res.json();
        const out = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!out) throw new Error('Gemini returned empty text.');
        return { text: out, providerUsed: `gemini:${model}` };
      }

      if (provider === 'groq' && keys.groqApiKey) {
        const model = await pickGroqModel(keys.groqApiKey, keys.groqModel);
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${keys.groqApiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model,
            temperature: 0.8,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: prompt }
            ]
          })
        });
        if (!res.ok) throw new Error(`Groq API ${res.status}: ${(await res.text()).slice(0, 180)}`);
        const data = await res.json();
        const out = data?.choices?.[0]?.message?.content;
        if (!out) throw new Error('Groq returned empty text.');
        return { text: out, providerUsed: `groq:${model}` };
      }

      if (provider === 'ollama') {
        const baseUrl = (keys.ollamaUrl || 'http://localhost:11434').replace(/\/$/, '');
        const model = keys.ollamaModel || 'qwen2.5:7b';
        const res = await fetch(`${baseUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(20_000),
          body: JSON.stringify({
            model,
            stream: false,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: prompt }
            ]
          })
        });
        if (!res.ok) throw new Error(`Ollama ${res.status}: ${(await res.text()).slice(0, 180)}`);
        const data = await res.json();
        const out = data?.message?.content;
        if (!out) throw new Error('Ollama returned empty text.');
        return { text: out, providerUsed: `ollama:${model}` };
      }
    } catch (err) {
      lastErr = err;
      console.warn(`[ai-engine] ${provider} failed, trying next:`, err.message);
    }
  }

  if (lastErr) throw lastErr;
  return null;
}

export function getAiStatus(settings = {}) {
  const provider = settings.aiProvider || 'ollama';
  const keys = settings.aiKeys || {};
  return {
    activeProvider: provider,
    cost: '$0.00 / month',
    providers: [
      { id: 'ollama', label: 'Local Ollama (Unlimited Offline — Installed!)', ready: true, cost: 'FREE forever (qwen2.5:7b / qwen3:14b / qwen3.5:4b)' },
      { id: 'builtin', label: 'Built-in Smart Engine (Zero-Key)', ready: true, cost: 'FREE forever (offline instant)' },
      { id: 'gemini', label: 'Google Gemini Free Tier', ready: Boolean(keys.geminiApiKey), cost: 'FREE tier (Google AI Studio)' },
      { id: 'groq', label: 'Groq Free Tier (Llama 3.3)', ready: Boolean(keys.groqApiKey), cost: 'FREE tier (fast inference)' }
    ]
  };
}

function builtInOmnichannelPack(topic, languageId, academy, angle = 'contrarian') {
  const lang = pickLang(academy, languageId);
  const kw = lang.keywords[0];
  const kwOnline = lang.keywords[2] || `${lang.short} online classes India`;
  const cleanTopic = (topic || `Why most ${lang.short} students plateau before ${lang.exam}`).trim();

  const linkedinPersonal = angle === 'contrarian'
    ? `Unpopular opinion from running ${academy.name} in ${academy.city}:\n\n${cleanTopic}\n\nMost coaching institutes still hand students a thick PDF, tell them to memorize 40 fancy words, and call it "preparation."\n\nThen exam day hits — and real fluency disappears in 30 seconds.\n\nHere is what actually moves the needle for ${lang.name} (${lang.exam}):\n→ Daily out-loud speaking drills, not silent reading\n→ Feedback on exact hesitation patterns & sentence rhythm\n→ Timed exam pressure BEFORE the real exam\n\nWhether a student walks into our ${academy.city} campus or joins our live online batch from anywhere in India, the rule stays the same: output beats passive theory.\n\nAgree, or do you think memorizing templates still works?\n\n#${lang.short.replace(/\s+/g, '')} #${academy.city} #LanguageLearning #StudyAbroad #DreamzLanguageAcademy`
    : `Real talk on ${lang.name} (${lang.exam}) — straight from ${academy.name}, ${academy.city}:\n\n${cleanTopic}\n\nHere's the 3-step framework we run in both our offline ${academy.city} classrooms and live online batches:\n1. Diagnose the exact bottleneck in week 1 (vocabulary ≠ fluency).\n2. Train active speaking + listening for 20 focused minutes daily.\n3. Simulate real ${lang.exam} timing so panic never steals marks.\n\nResult: ${lang.outcome}.\n\nIf you're preparing for ${lang.exam} in Haryana or online across India, DM "DEMO" for our next batch slot.\n\n#${lang.short.replace(/\s+/g, '')} #LanguageAcademy #${academy.city} #Haryana`;

  const linkedinCompany = `New Focus at ${academy.name} (${academy.city}, ${academy.state} + Live Online):\n\n${cleanTopic}\n\nStudents targeting ${lang.exam} don't need more generic YouTube playlists — they need structured feedback, accountability, and daily speaking practice.\n\nInside our ${lang.name} program:\n• Small-batch mentorship (offline in ${academy.city} & live online pan-India)\n• Target-focused drills for ${lang.audience}\n• ${lang.outcome}\n\nReady to book a free counseling + demo session? Reach out today.\n\n#DreamzLanguageAcademy #${lang.short.replace(/\s+/g, '')} #${academy.city} #OnlineClassesIndia`;

  const xCompany = `${lang.name} (${lang.exam}) truth from ${academy.name} (Rohtak + Live Online):\n\n${cleanTopic}\n\nStop hoarding 50 notes. Speak out loud for 20 mins daily, fix 2 mistakes, repeat.\n\nFree demo: 8519000086 #${lang.short.replace(/\s+/g, '')} #DREAMZ`;

  const gbpPost = `Looking for ${kw} or ${kwOnline}? Here is what ${academy.name} in Model Town, ${academy.city}, ${academy.state} recommends:\n\n${cleanTopic}\n\nVisit ${academy.name} (${academy.address}) OR join live interactive online classes from anywhere in India. Our ${lang.name} (${lang.exam}) batch focuses on: ${lang.outcome}.\n\nCan beginners join? Yes — we assess your current level first and assign the right small batch with speaking practice, mock evaluations, and mentor feedback.\n\nCall or WhatsApp +91-8519000086 / +91-8708303603 or visit ${academy.website} to book your free ${lang.short} demo class at DREAMZ Language Academy today!`;

  const gbpScore = analyzeSeoGeoAeo(gbpPost, academy, languageId);

  const ytLongTitle = `${cleanTopic} | ${lang.name} (${lang.exam}) Full Strategy — ${academy.city} & Online`;
  const ytLongScript = [
    `[00:00 – 00:35 HOOK] If you're preparing for ${lang.exam} and doing the same routine as everyone else, stop right here. ${cleanTopic}`,
    `[00:35 – 02:00 THE MYTH] Why generic coaching notes and silent reading keep students stuck at average scores.`,
    `[02:00 – 05:30 THE 3-STEP DREAMZ SYSTEM] Step 1: Error-pattern audit. Step 2: 20-minute active output drill. Step 3: Timed ${lang.exam} simulation with feedback.`,
    `[05:30 – 08:00 REAL EXAMPLE] Walk through one realistic ${lang.short} speaking/exam response — "before" vs "after" transformation.`,
    `[08:00 – 09:30 CTA] Want live feedback? Join ${academy.name} offline in ${academy.city}, ${academy.state} OR in our live online ${lang.name} batch. Comment "${lang.short.toUpperCase()}" below with your target exam date!`
  ].join('\n\n');

  const ytLongDescription = `${cleanTopic}\n\nWelcome to ${academy.name} (@DreamzLanguageAcademy) — Model Town, ${academy.city}, ${academy.state} & Live Online Classes.\nCourses: Spoken English, IELTS, PTE, German (A1–B2), French (DELF/TEF), Spanish (DELE), Japanese (JLPT N5–N3).\n\n⏱ Chapters:\n00:00 The Hook\n00:35 Why Most Students Plateau\n02:00 3-Step ${lang.short} Strategy\n05:30 Before vs After Example\n08:00 Book a Free Demo (Rohtak + Online)\n\n📍 Campus: ${academy.address}\n📞 Call / WhatsApp: +91-8519000086 | +91-8708303603\n🌐 Website: ${academy.website}\n📸 Instagram & YouTube: @DreamzLanguageAcademy\n\n#${lang.short.replace(/\s+/g, '')} #${academy.city} #DREAMZLanguageAcademy`;

  const ytShortTitle = `Stop Doing This in ${lang.short} (${lang.exam})! #Shorts`;
  const ytShortScript = `[0–2s HOOK - Close-up, bold caption]: "${cleanTopic}"\n[2–15s PROBLEM]: Most ${lang.short} learners make the exact same mistake — studying silently instead of speaking under pressure.\n[15–35s FIX]: Do this 60-second rule today: record your answer, count filler pauses, fix 1 grammar/structure mistake, and repeat.\n[35–45s CTA]: Want real feedback from ${academy.name} (${academy.city} + Live Online)? Comment your target ${lang.exam} score!`;

  return {
    providerUsed: 'builtin_smart_engine ($0)',
    topic: cleanTopic,
    languageId: lang.id,
    languageName: lang.name,
    linkedin_personal: {
      title: `[LI Personal] ${cleanTopic.slice(0, 62)}`,
      body: linkedinPersonal,
      cta: 'Invite debate in comments'
    },
    linkedin_company: {
      title: `[LI Company] ${lang.name}: ${cleanTopic.slice(0, 50)}`,
      body: linkedinCompany,
      cta: 'Book free demo class'
    },
    x_company: {
      title: `[X @DreamzLanguageAcademy] ${lang.short} Post`,
      body: xCompany,
      thread: [
        xCompany,
        `1/ Most students confuse "I understand it" with "I can speak it under pressure." For ${lang.exam}, passive input creates fake confidence.`,
        `2/ At ${academy.name} (Model Town, Rohtak & Live Online), active speaking + honest error logs beat months of PDFs.`,
        `3/ Ready for a free ${lang.short} assessment? Call/WhatsApp 8519000086 or 8708303603 • dreamzpower.com`
      ],
      intentUrl: buildXIntentUrl(xCompany)
    },
    gbp: {
      title: `[GBP SEO/GEO] ${lang.name} — ${academy.city} & Online`,
      body: gbpPost,
      postType: 'STANDARD',
      seoAudit: gbpScore,
      faqPair: {
        q: `Can I learn ${lang.name} (${lang.exam}) in ${academy.city} or online at ${academy.name}?`,
        a: `Yes. ${academy.name} offers small-batch ${lang.name} training both offline in ${academy.city}, ${academy.state} and live online across India, focused on ${lang.outcome}.`
      }
    },
    youtube_long: {
      title: ytLongTitle,
      body: ytLongScript,
      description: ytLongDescription,
      tags: [...lang.keywords, 'Dreamz Language Academy', `${academy.city} coaching`, 'online language classes India'],
      pinnedComment: `Quick question 👇 Are you preparing for ${lang.exam} for study abroad, work visa, or career growth? Reply with your target date and we'll suggest a study plan!`,
      thumbnailPrompt: `High-contrast YouTube thumbnail: bold expressive mentor holding red-marked exam paper vs glowing checkmark, huge 3-word yellow/white text "${lang.short.toUpperCase()} TRUTH", dark slate background, clean Indian EdTech style`
    },
    youtube_short: {
      title: ytShortTitle,
      body: ytShortScript,
      description: `Quick ${lang.name} tip from ${academy.name} (${academy.city}, Haryana & Online).\n#Shorts #${lang.short.replace(/\s+/g, '')} #LanguageLearning`,
      tags: ['Shorts', lang.short, lang.exam, academy.city, 'Dreamz Language Academy'],
      pinnedComment: `Drop your ${lang.exam} goal below — I'll reply with your #1 fix!`
    }
  };
}

export async function generateOmnichannelPack({ topic, languageId, angle, academy, settings }) {
  const sys = `You are the senior content strategist for ${academy.name} (ALWAYS spell the brand as DREAMZ with a Z — never Dreams) located at ${academy.address}, phones +91-8519000086 / +91-8708303603, website ${academy.website}, Instagram/YouTube/X @DreamzLanguageAcademy. NO personal X account exists — ONLY the company X account (x_company). They teach: Spoken English, IELTS, PTE, German, French, Spanish, Japanese (offline + live online). Return STRICT valid JSON only with keys: linkedin_personal, linkedin_company, x_company, gbp, youtube_long, youtube_short. Each should contain {title, body} plus thread (array) for x_company, description/tags/pinnedComment for youtube_long and youtube_short, and faqPair {q, a} for gbp. Make copy razor-sharp, locally anchored to Model Town Rohtak + Online India, answer-first for GEO/AEO, and never spammy.`;

  const prompt = `Topic: "${topic}"\nCourse: ${languageId}\nAngle: ${angle}\nGenerate platform-native content for all 4 platforms (6 assets total: LinkedIn Personal, LinkedIn Company, X Company @DreamzLanguageAcademy, GBP, YouTube Long, YouTube Short). For LinkedIn Personal use bold contrarian founder voice. Keep X company post <= 275 chars.`;

  try {
    const ext = await callExternalLlm(prompt, sys, settings);
    if (ext) {
      const parsed = cleanJson(ext.text);
      const fallback = builtInOmnichannelPack(topic, languageId, academy, angle);
      const merged = {
        ...fallback,
        ...parsed,
        providerUsed: ext.providerUsed,
        gbp: {
          ...fallback.gbp,
          ...(parsed.gbp || {}),
          seoAudit: analyzeSeoGeoAeo(parsed?.gbp?.body || fallback.gbp.body, academy, languageId)
        },
        x_company: {
          ...fallback.x_company,
          ...(parsed.x_company || {}),
          intentUrl: buildXIntentUrl(parsed?.x_company?.body || fallback.x_company.body)
        }
      };
      delete merged.x_personal;
      return merged;
    }
  } catch (err) {
    console.warn('[ai-engine] External LLM fallback to built-in:', err.message);
    const fb = builtInOmnichannelPack(topic, languageId, academy, angle);
    fb.providerUsed = `builtin_smart_engine (fallback: ${err.message.slice(0, 80)})`;
    return fb;
  }

  return builtInOmnichannelPack(topic, languageId, academy, angle);
}

export async function generateSpicyComment({ platform = 'linkedin', targetCompany = 'a major EdTech / corporate brand', targetPostText = '', style = 'contrarian', languageId = 'ielts', academy, settings }) {
  const lang = pickLang(academy, languageId);
  const safePostSnippet = (targetPostText || '').trim().slice(0, 600);

  const sys = `You write high-engagement, scroll-stopping, contrarian yet PROFESSIONAL social media comments for the founder of ${academy.name} (${academy.city}, India & Online). Rules: NEVER insult individuals, NEVER harass, NEVER defame, NEVER make false claims or illegal threats. Attack *bad ideas, lazy industry myths, buzzwords, and outdated methods* — with sharp wit, real classroom proof, and punchy rhythm so readers stop, disagree/agree, and check out the founder's profile. Return JSON: { "variants": [ { "label": "...", "text": "...", "hookScore": 92, "whyItWorks": "..." } ] } with 3 sharp options.`;

  const prompt = `Platform: ${platform}\nTarget context/company type: ${targetCompany}\nOriginal post: "${safePostSnippet || 'Generic industry claim about learning languages / AI / coaching / hiring'}"\nStyle: ${style}\nOur expertise: ${lang.name} (${lang.exam})\nWrite 3 sharp, non-abusive contrarian comment variants that spark debate and earn clicks to our profile.`;

  try {
    const ext = await callExternalLlm(prompt, sys, settings);
    if (ext) {
      const parsed = cleanJson(ext.text);
      if (Array.isArray(parsed.variants) && parsed.variants.length) {
        return { providerUsed: ext.providerUsed, variants: parsed.variants };
      }
    }
  } catch (err) {
    console.warn('[ai-engine] Comment LLM fallback:', err.message);
  }

  const ref = targetCompany ? `${targetCompany}'s take` : 'this take';
  const topicHint = safePostSnippet ? safePostSnippet.slice(0, 60).replace(/\n/g, ' ') : `traditional ${lang.short} training`;

  const variantsByStyle = {
    contrarian: [
      {
        label: 'Sharp Pattern Interrupt',
        text: `Respectfully disagree with the premise behind ${ref}. We train ${lang.name} students every day in ${academy.city} and online — and the gap is rarely "lack of content" or "not enough apps." It's zero accountability when someone actually opens their mouth to speak. Content is free now; honest correction is what people still pay for.`,
        hookScore: 94,
        whyItWorks: 'Directly flips a popular corporate/EdTech belief into a crisp truth bomb without attacking anyone personally.'
      },
      {
        label: 'Hot-Take Reversal',
        text: `Unpopular opinion: most companies preaching "${topicHint}..." are selling comfort, not competence. Real ${lang.exam} fluency (and real workplace communication) feels awkward for 30 days. If your system never makes learners slightly uncomfortable, it's entertainment — not training.`,
        hookScore: 91,
        whyItWorks: 'Creates polarizing agreement/disagreement ("comfort vs competence") that drives replies under viral posts.'
      },
      {
        label: 'Short Debate Bait',
        text: `Interesting framing — but ask 100 hiring managers or ${lang.exam} examiners what actually fails candidates. It's almost never theory. It's freezing under live speaking pressure. Curious: how does your team measure *real-time* output vs completion rates?`,
        hookScore: 89,
        whyItWorks: 'Ends with a sharp metric question most brands struggle to answer clearly.'
      }
    ],
    myth_buster: [
      {
        label: 'Classroom Proof Bomb',
        text: `This sounds great on a slide deck, not so much in a real ${lang.short} speaking test. We see smart graduates miss scores every week because they over-studied tips and under-practiced live feedback. What actually moves outcomes is boring: small batches, daily speaking, ruthless error logs.`,
        hookScore: 92,
        whyItWorks: 'Contrasts LinkedIn slide-deck culture with gritty real-world results.'
      },
      {
        label: 'AI Reality Check',
        text: `Everyone loves saying AI replaces teachers until a student panics mid-sentence in a live ${lang.exam} room or German job interview. Tools accelerate drills. Human mentors fix confidence, tone, and blind spots. Both or bust.`,
        hookScore: 95,
        whyItWorks: 'Taps the hottest debate on LinkedIn/X (AI vs humans) with a balanced, sharp angle.'
      },
      {
        label: 'Blunt Truth',
        text: `Quick myth-buster: completing a 40-hour course ≠ speaking a language. Fluency is a reflex, not a certificate. Would love to see more brands publish real before/after speaking samples instead of completion badges.`,
        hookScore: 90,
        whyItWorks: 'Calls out vanity metrics across the entire education industry cleanly.'
      }
    ],
    witty: [
      {
        label: 'Dry Humor Punch',
        text: `Nothing says modern education like adding a shiny dashboard to the exact same memorization routine from 2008. 😉 Jokes aside, until learners get corrected *while speaking*, even the best framework just collects digital dust.`,
        hookScore: 93,
        whyItWorks: 'Disarming wit lands way harder than angry rants and keeps founder reputation sharp.'
      },
      {
        label: 'Friendly Call-Out',
        text: `Read this twice — 70% brilliant, 30% LinkedIn fantasy. In real life (whether in ${academy.city} or a Berlin office call), nobody waits for you to finish mentally translating. Output drills > pretty frameworks.`,
        hookScore: 90,
        whyItWorks: 'Playful "70/30" framing invites the original author to actually reply back.'
      },
      {
        label: 'One-Liner Stinger',
        text: `Bold claim! Somewhere out there, a student with 14 saved PDFs and 0 minutes of speaking practice just felt personally attacked. Real growth starts the second the mic turns on.`,
        hookScore: 88,
        whyItWorks: 'Relatable meme-like truth that earns instant likes and profile visits.'
      }
    ]
  };

  const chosen = variantsByStyle[style] || variantsByStyle.contrarian;
  return {
    providerUsed: 'builtin_smart_engine ($0)',
    variants: chosen.map((v) => ({
      ...v,
      text: platform.startsWith('x') ? v.text.slice(0, 275) : v.text,
      intentUrl: platform.startsWith('x') ? buildXIntentUrl(v.text) : null
    }))
  };
}

export async function generateCommentReply({ platform, author, commentText, languageId = 'english', academy, settings }) {
  const lower = (commentText || '').toLowerCase();
  const isLead = /fee|price|cost|timing|batch|online|demo|join|admission|rohtak|number|whatsapp|contact|address|start/i.test(lower);
  const isPraise = /great|awesome|thank|best|super|helpful|love|amazing|nice/i.test(lower);
  const isDoubt = /hard|difficult|fail|stuck|can't|nervous|afraid|score|band|jlpt|goethe|tef|pte/i.test(lower);

  const intent = isLead ? 'HOT_LEAD' : isDoubt ? 'QUESTION' : isPraise ? 'PRAISE' : 'ENGAGEMENT';
  const lang = pickLang(academy, languageId);

  const sys = `Write a short, warm, authoritative reply on behalf of ${academy.name} (ALWAYS spell DREAMZ with a Z), ${academy.address}, phones +91-8519000086 / +91-8708303603, Instagram & YouTube @DreamzLanguageAcademy. Keep it natural, concise (1–3 sentences), non-pushy, and include local/online clues when helpful for GBP/YouTube SEO.`;
  try {
    const ext = await callExternalLlm(`Platform: ${platform}\nAuthor: ${author}\nComment: "${commentText}"\nDetected intent: ${intent}\nWrite 1 ideal reply.`, sys, settings);
    if (ext) return { intent, reply: ext.text.trim(), providerUsed: ext.providerUsed };
  } catch (err) {
    console.warn('[ai-engine] Reply LLM fallback:', err.message);
  }

  let reply = '';
  if (platform === 'gbp') {
    reply = isPraise
      ? `Thank you so much, ${author}! We're thrilled to see your progress at ${academy.name} in Model Town, ${academy.city}. Our offline and live online ${lang.name} batches are always here to help students hit their goals. Call +91-8519000086 anytime!`
      : `Thank you for your feedback, ${author}. At ${academy.name} (${academy.city} & Live Online), we take student outcomes in ${lang.name} seriously. Please call or WhatsApp +91-8519000086 / +91-8708303603 so we can personally assist you right away.`;
  } else if (isLead) {
    reply = `Hey ${author}! Yes — we run both offline batches at Model Town, ${academy.city} and live interactive online classes for ${lang.name} (${lang.exam}). Call or WhatsApp +91-8519000086 / +91-8708303603 to grab a free demo assessment slot!`;
  } else if (isDoubt) {
    reply = `Great question, ${author}! Most learners feel stuck with ${lang.short} until they switch to timed speaking drills with direct error feedback. Tell me your target exam date — happy to point you to the right starting step!`;
  } else if (isPraise) {
    reply = `Appreciate you, ${author}! Glad this helped your ${lang.short} prep. Which topic should we break down next?`;
  } else {
    reply = `Solid point, ${author}! Real fluency takes consistent active practice over passive notes. Are you preparing for an upcoming exam or career move?`;
  }

  return { intent, reply, providerUsed: 'builtin_smart_engine ($0)' };
}

export function generateResearchRadar(academy, languageId = 'all') {
  const langs = languageId === 'all'
    ? academy.languages
    : academy.languages.filter((l) => l.id === languageId);

  const templates = [
    (l) => ({ topic: `Why ${l.short} learners waste 6 months memorizing tips instead of speaking`, angle: 'contrarian', platformFit: ['LinkedIn', 'X', 'YouTube Shorts'], heat: 96, category: 'Viral Debate' }),
    (l) => ({ topic: `Can AI apps replace real ${l.exam} coaching in 2027? Honest test results`, angle: 'contrarian', platformFit: ['LinkedIn', 'YouTube Long', 'X'], heat: 94, category: 'Trending AI Debate' }),
    (l) => ({ topic: `Offline in ${academy.city} vs Live Online ${l.short} batch: which gives faster results?`, angle: 'value', platformFit: ['GBP', 'YouTube Long', 'LinkedIn'], heat: 90, category: 'Local SEO / GEO' }),
    (l) => ({ topic: `The #1 mistake students from Haryana make in ${l.exam} speaking`, angle: 'myth_buster', platformFit: ['YouTube Shorts', 'X', 'LinkedIn'], heat: 92, category: 'Regional Hook' })
  ];

  const ideas = [];
  for (const l of langs) {
    const pick = templates[ideas.length % templates.length](l);
    ideas.push({
      id: `res_${l.id}_${ideas.length}`,
      languageId: l.id,
      languageName: l.name,
      ...pick,
      targetKeywords: l.keywords.slice(0, 2)
    });
  }
  return ideas;
}

export async function generateLinkedInPlaybook({ focus = 'ielts', academy, settings }) {
  const lang = pickLang(academy, focus);
  const sys = `You are a sharp LinkedIn growth strategist & competitive intelligence director for ${academy.name} (ALWAYS spell DREAMZ with a Z) at Model Town, ${academy.city}, ${academy.state} & Live Online India. Teaching: Spoken English, IELTS, PTE, German, French, Spanish, Japanese. Return STRICT valid JSON only:
{
  "competitors": [
    {
      "name": "Competitor archetype or category",
      "whatTheyDo": "What their LinkedIn content/offers currently look like",
      "weakSpot": "Where they leave a huge gap/opportunity",
      "dreamzMove": "Exact counter-positioning move for DREAMZ",
      "commentToDrop": "Sharp, respectful, contrarian comment to drop on their posts (never abusive/defamatory)",
      "searchQuery": "Exact LinkedIn search query to find their active posts today"
    }
  ],
  "postRightNow": {
    "title": "Short post title",
    "hook": "Scroll-stopping first line",
    "body": "Full ready-to-publish LinkedIn post for DREAMZ Language Academy",
    "whyNow": "Why this beats competitors right now"
  }
}
Provide 4 crisp competitors relevant to ${lang.name} (${lang.exam}).`;

  const prompt = `Build today's LinkedIn Competitor Radar & Winning Playbook for DREAMZ Language Academy focusing on ${lang.name} (${lang.exam}) in Haryana / India / Online.`;

  try {
    const ext = await callExternalLlm(prompt, sys, settings);
    if (ext) {
      const parsed = cleanJson(ext.text);
      if (Array.isArray(parsed.competitors) && parsed.postRightNow?.body) {
        return { providerUsed: ext.providerUsed, ...parsed };
      }
    }
  } catch (err) {
    console.warn('[ai-engine] LinkedIn playbook fallback:', err.message);
  }

  return {
    providerUsed: 'builtin_smart_engine ($0)',
    competitors: [
      {
        name: 'Big Test-Prep / EdTech Chains',
        whatTheyDo: 'Post polished ad graphics, generic band-score posters, and "register for free webinar" banners.',
        weakSpot: 'Zero real classroom honesty — sounds corporate, copy-pasted, and detached from Indian students.',
        dreamzMove: 'Show raw before/after speaking diagnostics and admit why passive PDFs fail.',
        commentToDrop: `Clean graphic — curious what % of students hit their target score on unscripted ${lang.exam} speaking without live 1-on-1 feedback? In our classes, the output gap is where almost every point is won or lost.`,
        searchQuery: `"${lang.short}" coaching India OR IELTS speaking`
      },
      {
        name: 'App-Only AI Language Platforms',
        whatTheyDo: 'Claim "learn fluently in 10 minutes a day with AI alone, no teachers needed."',
        weakSpot: 'High churn & false confidence — learners freeze the instant a real human talks back.',
        dreamzMove: 'Position DREAMZ as "AI drills + real human mentorship" for high-stakes exams and jobs.',
        commentToDrop: `Apps are great for vocab streaks — terrible for fixing nervous pauses mid-sentence. Real ${lang.exam} confidence only happens when a human interrupts and pushes you to think out loud.`,
        searchQuery: `AI replace teachers language learning`
      },
      {
        name: 'Study-Abroad / Visa Consultancies',
        whatTheyDo: 'Hype visa approvals and foreign university logos while treating language prep as an afterthought.',
        weakSpot: 'Students land abroad with weak real communication and struggle in interviews & part-time jobs.',
        dreamzMove: 'Highlight real workplace & interview readiness alongside exam scores (Rohtak + Online).',
        commentToDrop: `Getting the visa stamp is step 1 — surviving day-to-day calls, rent contracts, and interviews is where real ${lang.short} training saves students months of stress.`,
        searchQuery: `study abroad ${lang.short === 'German' ? 'Germany' : 'Canada UK'} students communication`
      },
      {
        name: 'Corporate HR / Placement Trainers',
        whatTheyDo: 'Post "fresh graduates lack communication skills" complaints every week with zero practical solution.',
        weakSpot: 'Complaining gets likes; offering a concrete 20-minute daily speaking lab builds trust.',
        dreamzMove: 'Hijack those threads with real Haryana/campus observations + practical daily speaking drills.',
        commentToDrop: `We see this every single week in ${academy.city} & online. Colleges give grads 4 years of theory and 4 minutes of evaluated speaking. Train communication out loud like a lab subject and the gap vanishes.`,
        searchQuery: `fresh graduates communication skills interview`
      }
    ],
    postRightNow: {
      title: `Why ${lang.short} Coaching Needs a Reset in 2027`,
      hook: `Most ${lang.short} institutes still sell the exact same PDF bundle from 2016.`,
      body: `Most ${lang.short} institutes still sell the exact same PDF bundle from 2016.\n\nMeanwhile, the world changed:\n• AI gives anyone free grammar notes in 3 seconds.\n• Examiners spot memorized scripts in 10 seconds.\n• Employers care about how you think OUT LOUD, not how many certificates you saved.\n\nAt DREAMZ Language Academy (Model Town, Rohtak & Live Online), we flipped the formula:\n→ Less passive lecturing\n→ Daily 20-min live speaking pressure\n→ Brutally honest feedback on rhythm, clarity & structure\n→ Weekly timed ${lang.exam} simulations\n\nWhether you're preparing locally in Haryana or joining live online across India, stop collecting tips and start training output.\n\nWhat's the worst piece of ${lang.short} advice you've ever heard? Drop it below. 👇\n\n#DREAMZLanguageAcademy #${lang.short.replace(/\s+/g, '')} #Rohtak #LanguageLearning`,
      whyNow: 'Hits the exact AI-vs-human + outdated-coaching debate that outperforms static promo posters on LinkedIn.'
    }
  };
}
