import { detectLanguageFromTopic, LANG_THEMES } from './reel-agent.mjs';

function cleanJson(text) {
  const trimmed = (text || '').trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const cand = fence ? fence[1].trim() : trimmed;
  const s = cand.indexOf('{');
  const e = cand.lastIndexOf('}');
  return JSON.parse(s !== -1 && e > s ? cand.slice(s, e + 1) : cand);
}

async function callGroqOrGemini(prompt, sys, settings = {}) {
  const keys = settings.aiKeys || {};
  const order = [];
  if (keys.groqApiKey) order.push('groq');
  if (keys.geminiApiKey) order.push('gemini');

  for (const p of order) {
    try {
      if (p === 'groq') {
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
          body: JSON.stringify({
            model,
            temperature: 0.75,
            max_tokens: 4096,
            response_format: { type: 'json_object' },
            messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }]
          })
        });
        if (!res.ok) throw new Error(`Groq ${res.status}`);
        const data = await res.json();
        return { text: data?.choices?.[0]?.message?.content || '', providerUsed: `groq:${model}` };
      }
      if (p === 'gemini') {
        const model = keys.geminiModel || 'gemini-2.0-flash';
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keys.geminiApiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sys }] },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.75, responseMimeType: 'application/json' }
          })
        });
        if (!res.ok) throw new Error(`Gemini ${res.status}`);
        const data = await res.json();
        return { text: data?.candidates?.[0]?.content?.parts?.[0]?.text || '', providerUsed: `gemini:${model}` };
      }
    } catch (err) {
      console.warn(`[trend-engine] ${p} skipped:`, err.message);
    }
  }
  return null;
}

export async function researchTrendingReels({ languageId = 'german', academy, settings = {} }) {
  const langKey = LANG_THEMES[languageId] ? languageId : 'german';
  const theme = LANG_THEMES[langKey];

  const sys = `You are a world-class viral Instagram Reels / YouTube Shorts / TikTok creative director & trend analyst for ${academy.name} (ALWAYS spell DREAMZ with a Z) in Model Town, Rohtak, Haryana & Live Online India.
They teach Spoken English, IELTS, PTE, German, French, Spanish, Japanese.
Algorithm truth (2026): Reels rank heavily on watch time, loop replays, and "sends per reach" (shares).
Return STRICT valid JSON ONLY:
{
  "trends": [
    {
      "formatName": "Sharp trend format name",
      "trendScore": 96,
      "visualStyle": "3D Kinetic + Real-Life B-roll | Split-Screen | Rapid Myth-Bust | POV Culture Shock | Blueprint Stack",
      "avgCutSeconds": 1.8,
      "audioGuide": {
        "vibe": "Exact trending audio style/genre",
        "bpm": 124,
        "beatDropAtSec": 2.8,
        "howToUse": "Exactly how to sync cuts & pauses to the audio in IG/YT Shorts"
      },
      "editingBlueprint": "Exact transitions, camera energy, color grade, and text animation",
      "hookLine": "Scroll-stopping 0-1.5s spoken + on-screen hook (never 'stop scrolling')",
      "timeline": [
        { "window": "0.0-1.8s", "visual": "Exact 3D/real-life visual", "textOnScreen": "Exact short text", "narration": "Natural spoken line (no phone numbers)", "transition": "cut/flash/3D-flip/zoom-burst" }
      ],
      "dreamzLinkedinPost": "Ready copy-paste LinkedIn companion post for DREAMZ Language Academy",
      "whyItHitsTrend": "Why algorithm pushes this format (shares/replays/hook)"
    }
  ]
}
Generate 3 distinct, ultra-modern, high-converting viral Reel blueprints for ${theme.name} (4–5 tight timeline beats each, concise strings). NEVER put phone numbers in voiceover hooks or narration.`;

  const prompt = `Research and engineer 3 viral trending Reel formats right now for ${theme.name} (${theme.destination}) targeting ambitious Indian students & parents (offline Rohtak + online India). Mix 3D animated motion design, real-life footage, split-screen, and audio-driven hard cuts.`;

  const ai = await callGroqOrGemini(prompt, sys, settings);
  if (ai?.text) {
    try {
      const parsed = cleanJson(ai.text);
      if (Array.isArray(parsed.trends) && parsed.trends.length) {
        return {
          languageId: langKey,
          languageName: theme.name,
          providerUsed: ai.providerUsed,
          cliCommand: `cd /Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine && npm run trend -- --lang=${langKey}`,
          trends: parsed.trends
        };
      }
    } catch (err) {
      console.warn('[trend-engine] Trend JSON parse fallback:', err.message);
    }
  }

  return {
    languageId: langKey,
    languageName: theme.name,
    providerUsed: 'builtin_trend_lab ($0)',
    cliCommand: `cd /Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine && npm run trend -- --lang=${langKey}`,
    trends: [
      {
        formatName: 'The 0.2s Silence → Beat-Drop Flip (3D + Real-Life)',
        trendScore: 97,
        visualStyle: '3D Kinetic Perspective Cards + Real HD B-roll',
        avgCutSeconds: 1.6,
        audioGuide: {
          vibe: 'Dark cinematic synth build → crisp bass drop (or slowed phonk / Hans-Zimmer-style swell)',
          bpm: 122,
          beatDropAtSec: 2.6,
          howToUse: 'Run tension text from 0–2.4s, drop dead silent for 0.2s, smash white flash + real-life destination video on the beat drop at 2.6s.'
        },
        editingBlueprint: 'High-contrast moody grade, 3D rotateY glass cards flipping in with spring overshoot, hard cuts synced to kick drums, 112px transparent DREAMZ logo top-left, electric yellow word-pop captions.',
        hookLine: theme.name === 'German' ? 'Germany is €0 tuition — except 90% fail ONE skill.' : `Everyone chasing ${theme.name} falls for this trap.`,
        timeline: [
          { window: '0.0–1.4s', visual: 'Real-life destination clip + crimson badge', textOnScreen: theme.name === 'German' ? '€0 TUITION*' : 'BIGGEST MYTH', transition: 'hard cut' },
          { window: '1.4–2.4s', visual: '3D tilting warning card + tension ring', textOnScreen: '90% MISS THIS', transition: '0.2s micro-pause' },
          { window: '2.6–4.5s', visual: 'BEAT DROP: white flash → real office/city video', textOnScreen: `${theme.name.toUpperCase()}.`, transition: 'flash + 3D flip' },
          { window: '4.5–9.0s', visual: '3 staggered 3D glass stat cards over cash/career video', textOnScreen: 'STUDY • WORK • EARN', transition: 'whip left' },
          { window: '9.0–18s', visual: 'Animated ladder + live waveform phrase', textOnScreen: theme.phrase, transition: 'zoom burst' },
          { window: '18–26s', visual: 'Transparent DREAMZ logo shine-sweep outro + phones & address', textOnScreen: `COMMENT "${theme.ctaWord}"`, transition: 'smooth fade' }
        ],
        dreamzLinkedinPost: `Most students preparing for ${theme.name} spend months on the wrong metric.\n\nThey collect 50 PDFs and streak badges — then freeze the moment real speaking pressure hits.\n\nAt DREAMZ Language Academy (Model Town, Rohtak & Live Online), we flip the formula:\n→ Daily live spoken output\n→ Honest error correction\n→ Timed real-exam simulations\n\nWhat's the biggest myth you've heard about learning ${theme.name}? Drop it below. 👇\n\n#DREAMZLanguageAcademy #${theme.name.replace(/\s+/g, '')} #Rohtak #StudyAbroad`,
        whyItHitsTrend: 'The micro-pause before the beat drop forces an involuntary attention reset, driving replays and shares.'
      },
      {
        formatName: 'Mistake Callout (Red X Slash → Native Flex)',
        trendScore: 94,
        visualStyle: 'Split-Screen + Animated Red Slash + Real Speaking Clip',
        avgCutSeconds: 1.9,
        audioGuide: {
          vibe: 'Fast crisp percussion / subtle lo-fi trap groove',
          bpm: 118,
          beatDropAtSec: 1.8,
          howToUse: 'Layer sharp whoosh + wrong-buzzer tap on the red X, then clean chime on the correct phrase.'
        },
        editingBlueprint: 'High-retention split top/bottom frame, animated red X slash across textbook mistake, bold yellow word highlight on exact spoken word.',
        hookLine: `Stop saying textbook ${theme.name} — examiners spot it in 10 seconds.`,
        timeline: [
          { window: '0.0–1.8s', visual: 'Text mistake card slashed red', textOnScreen: 'STOP DOING THIS', transition: 'hard cut' },
          { window: '1.8–6.0s', visual: '3D split card: APP STREAKS vs LIVE SPEAKING', textOnScreen: 'REAL FLUENCY', transition: '3D flip' },
          { window: '6.0–12.0s', visual: 'Animated waveform + real mentor clip', textOnScreen: theme.phrase, transition: 'slide up' },
          { window: '12.0–18.0s', visual: 'DREAMZ logo reveal + contact card', textOnScreen: `COMMENT "${theme.ctaWord}"`, transition: 'fadewhite' }
        ],
        dreamzLinkedinPost: `Unpopular opinion: textbook perfection sounds robotic in real ${theme.name} exams & interviews.\n\nFluency is a reflex — trained out loud, not memorized in silence.\n\n#DREAMZLanguageAcademy #${theme.name.replace(/\s+/g, '')} #LanguageLearning`,
        whyItHitsTrend: 'Fear of sounding wrong drives huge saves and sends to friends preparing for the same exam.'
      }
    ]
  };
}

export async function deconstructReference({ referenceUrl = '', referenceDescription = '', languageId = '', technicalStats = null, academy, settings = {} }) {
  const chosenLang = languageId
    ? (LANG_THEMES[languageId] ? languageId : detectLanguageFromTopic(languageId, 'german'))
    : detectLanguageFromTopic(referenceDescription || referenceUrl, 'german');
  const theme = LANG_THEMES[chosenLang];

  const statsBlock = technicalStats
    ? `MEASURED REFERENCE VIDEO STATS (from ffprobe/ffmpeg):\n- Duration: ${technicalStats.durationSec}s\n- Resolution: ${technicalStats.width}x${technicalStats.height}\n- Detected cuts: ${technicalStats.cutTimestamps?.length || 0} hard cuts at [${(technicalStats.cutTimestamps || []).slice(0, 14).join(', ')}s]\n- Average cut length: ${technicalStats.avgCutSec}s`
    : `No local MP4 uploaded — analyze from URL/description: URL="${referenceUrl || 'none'}", Description="${referenceDescription || 'high-energy viral Reel'}"`;

  const sys = `You are an elite video editor & Reel reverse-engineer for ${academy.name} (ALWAYS spell DREAMZ with a Z).
Deconstruct the reference video's pacing, editing rhythm, visual layers, transitions, audio cues, and text timing — then clone THAT EXACT STRUCTURE into a 100% ORIGINAL viral ${theme.name} Reel for DREAMZ Language Academy (NO copied footage/words, original DREAMZ content, NO phone numbers spoken out loud!).
Return STRICT valid JSON only:
{
  "cloneTitle": "Title of the new DREAMZ Reel #Shorts",
  "detectedStyle": "3D / Real-Life / Split-Screen / Fast-Cut description",
  "pacingFormula": "Summary of cut speed, visual changes, and hook structure",
  "audioRecommendation": { "vibe": "...", "bpm": 124, "dropCue": "exact sec cue", "sfxNotes": "whooshes/risers/hits" },
  "shotByShot": [
    { "window": "0.0-1.8s", "visualType": "3D Card / Real-Life Video / Text Pop", "visualAction": "...", "textOnScreen": "...", "narration": "...", "transitionOut": "..." }
  ],
  "linkedinCopyPaste": "Companion LinkedIn post ready to copy-paste",
  "captionPost": "Ready IG/YT caption with hashtags"
}`;

  const prompt = `Language target: ${theme.name} (${theme.destination})\n${statsBlock}\nReference notes: ${referenceDescription || 'Clone pacing & visual energy into a scroll-stopping DREAMZ Reel.'}`;

  const ai = await callGroqOrGemini(prompt, sys, settings);
  if (ai?.text) {
    try {
      const parsed = cleanJson(ai.text);
      if (Array.isArray(parsed.shotByShot) && parsed.shotByShot.length) {
        return {
          languageId: chosenLang,
          languageName: theme.name,
          providerUsed: ai.providerUsed,
          technicalStats,
          ...parsed,
          cliCommand: `cd /Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine && npm run trend -- --lang=${chosenLang}`
        };
      }
    } catch (err) {
      console.warn('[trend-engine] Deconstruct JSON fallback:', err.message);
    }
  }

  const cuts = technicalStats?.cutTimestamps?.length ? technicalStats.cutTimestamps : [1.8, 3.8, 6.2, 9.0, 12.2, 16.0, 20.5];
  const shotByShot = cuts.slice(0, 7).map((ts, i) => ({
    window: `${i === 0 ? '0.0' : cuts[i - 1].toFixed(1)}–${ts.toFixed(1)}s`,
    visualType: i % 2 === 0 ? 'Real HD Video B-roll' : '3D Perspective Animated Card',
    visualAction: i === 0 ? 'Open on high-motion hook clip + big DREAMZ 112px logo' : `Beat-matched cut with spring text slam & subtle bokeh`,
    textOnScreen: i === 0 ? `${theme.name.toUpperCase()} TRUTH` : i === 6 ? `COMMENT "${theme.ctaWord}"` : `KEY STEP #${i}`,
    narration: i === 0 ? `Here is what nobody tells you about ${theme.name}.` : `Step ${i}: focus on live speaking, not passive notes.`,
    transitionOut: i % 2 === 0 ? 'white flash' : '3D flip'
  }));

  return {
    languageId: chosenLang,
    languageName: theme.name,
    providerUsed: 'builtin_deconstructor ($0)',
    technicalStats,
    cloneTitle: `${theme.name} Blueprint (Reference-Cloned Rhythm) #Shorts`,
    detectedStyle: 'Hybrid Real-Life HD B-roll + 3D Kinetic Graphics',
    pacingFormula: `Average cut every ${technicalStats?.avgCutSec || 2.1}s — matches fast-scroll IG/TikTok retention curves.`,
    audioRecommendation: { vibe: 'Driving cinematic synth / modern trap-lite pulse', bpm: 122, dropCue: `${cuts[0]?.toFixed(1) || '1.8'}s`, sfxNotes: 'Riser into first cut, crisp whoosh on flips' },
    shotByShot,
    linkedinCopyPaste: `Most students overcomplicate ${theme.name}.\n\nHere's the simple structure that actually moves scores & fluency at DREAMZ Language Academy (Model Town, Rohtak & Live Online):\n• Output > passive reading\n• Daily live correction\n• Timed exam pressure every week\n\n#DREAMZLanguageAcademy #${theme.name.replace(/\s+/g, '')}`,
    captionPost: `${theme.name} truth in under 30 seconds! Comment "${theme.ctaWord}" for a free demo at DREAMZ Language Academy.\n\n#${theme.name.replace(/\s+/g, '')} #DREAMZLanguageAcademy #Rohtak #Shorts`,
    cliCommand: `cd /Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine && npm run trend -- --lang=${chosenLang}`
  };
}

export async function buildFromAudio({ audioName = '', audioVibe = '', languageId = 'german', academy, settings = {} }) {
  const langKey = LANG_THEMES[languageId] ? languageId : 'german';
  const theme = LANG_THEMES[langKey];

  const sys = `You are a viral Instagram Reels audio strategist & editor for ${academy.name} (ALWAYS spell DREAMZ with a Z).
Given a trending audio name/vibe, tell the creator:
1. Exactly what kinds of Reels go viral with this audio (and why).
2. Where the beat drop / emotional swell typically hits & how to edit every cut to it.
3. Exact 3D animated + real-life B-roll + text-on-screen plan cloned for DREAMZ's ${theme.name} course.
4. Ready-to-copy LinkedIn companion post.
Note: DO NOT tell them to illegally rip copyrighted music — tell them to select the audio directly inside Instagram Reels / YouTube Shorts app!
Return STRICT valid JSON only:
{
  "audioName": "...",
  "typicalUseCases": ["...", "...", "..."],
  "bestVisualStyle": "3D Cinematic | Real-Life Montage | Split-Screen | Slow-Mo Glow-Up",
  "bpmEstimate": 120,
  "beatDropGuide": "Exact timing guide for intro, build, drop, and outro",
  "dreamzConcept": "One-sentence killer Reel concept for DREAMZ",
  "timeline": [
    { "window": "0.0-2.5s", "audioCue": "build/silence/drop", "visual": "...", "textOnScreen": "...", "narration": "Natural spoken line (no phone numbers)", "transition": "..." }
  ],
  "howToAttachLegally": "Step-by-step attaching trending audio inside IG/YT Shorts",
  "linkedinCopyPaste": "Companion LinkedIn post",
  "captionPost": "IG/YT caption with hashtags"
}`;

  const prompt = `Audio name: "${audioName || 'Slowed cinematic beat drop'}"\nVibe notes: "${audioVibe || 'aspirational, bold, dramatic'}"\nTarget DREAMZ language: ${theme.name} (${theme.destination})`;

  const ai = await callGroqOrGemini(prompt, sys, settings);
  if (ai?.text) {
    try {
      const parsed = cleanJson(ai.text);
      if (Array.isArray(parsed.timeline) && parsed.timeline.length) {
        return {
          languageId: langKey,
          languageName: theme.name,
          providerUsed: ai.providerUsed,
          ...parsed,
          cliCommand: `cd /Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine && npm run trend -- --lang=${langKey} --audio="${(audioName || 'trending beat').replace(/"/g, "'")}"`
        };
      }
    } catch (err) {
      console.warn('[trend-engine] Audio JSON fallback:', err.message);
    }
  }

  return {
    languageId: langKey,
    languageName: theme.name,
    providerUsed: 'builtin_audio_strategist ($0)',
    audioName: audioName || 'Trending Cinematic Beat Drop',
    typicalUseCases: [
      'Before vs After transformation reveals timed to the drop',
      'Dream destination / career flex montages (Berlin, Toronto, Tokyo)',
      '"Everyone thought X — reality is Y" contrarian truth bombs'
    ],
    bestVisualStyle: 'Real-Life HD B-roll + 3D Floating Text Cards',
    bpmEstimate: 120,
    beatDropGuide: 'Build tension 0–2.8s with dark study clip → 0.2s pause → smash white flash + real destination/celebration footage right on the drop at 3.0s.',
    dreamzConcept: `Open on stressed Indian student myth → drop straight into real working & celebrating life in ${theme.destination} unlocked by ${theme.name}.`,
    timeline: [
      { window: '0.0–2.8s', audioCue: 'Intro / build', visual: 'Dark student desk + warning badge', textOnScreen: 'EVERYONE SAYS IT TAKES YEARS', transition: '0.2s pause' },
      { window: '2.8–6.0s', audioCue: 'DROP 💥', visual: 'Real destination flag/city video + 3D card slam', textOnScreen: `${theme.name.toUpperCase()} CHANGES EVERYTHING`, transition: 'white flash' },
      { window: '6.0–12.0s', audioCue: 'Main groove', visual: 'Office work + cash/career B-roll cuts every 1.6s', textOnScreen: 'STUDY • WORK • EARN', transition: 'whip left' },
      { window: '12.0–18.0s', audioCue: 'Outro resolve', visual: 'Transparent DREAMZ logo shine + phones & address', textOnScreen: `COMMENT "${theme.ctaWord}"`, transition: 'smooth fade' }
    ],
    howToAttachLegally: 'Export the clean MP4 from DREAMZ Engine, open Instagram Reels / YouTube Shorts → tap Add Audio → search this exact trending audio → set your voiceover volume to 100% and trending audio volume to 10–15%!',
    linkedinCopyPaste: `The formula behind global career moves in ${theme.name} isn't magic — it's daily speaking pressure, honest feedback, and consistency.\n\nAt DREAMZ Language Academy (Model Town, Rohtak & Live Online), we turn beginners into confident speakers.\n\n#DREAMZLanguageAcademy #${theme.name.replace(/\s+/g, '')} #Rohtak`,
    captionPost: `Your sign to master ${theme.name} in 2027. Comment "${theme.ctaWord}" for a free demo at DREAMZ Language Academy!\n\n#${theme.name.replace(/\s+/g, '')} #DREAMZLanguageAcademy #Rohtak #Shorts`,
    cliCommand: `cd /Users/ruhilfuturetechnologies/.gemini/antigravity/scratch/dreamz-automation-engine && npm run trend -- --lang=${langKey} --audio="${(audioName || 'trending beat').replace(/"/g, "'")}"`
  };
}
