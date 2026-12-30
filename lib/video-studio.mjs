import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const EDGE_TTS_BIN = path.join(PROJECT_ROOT, '.venv', 'bin', 'edge-tts');

// Default to Microsoft Edge Neural Indian English voice (ultra-natural, $0 free!)
// Alternatives: en-IN-NeerjaExpressiveNeural (Female IN), en-US-AndrewMultilingualNeural (Creator Male)
const DEFAULT_NEURAL_VOICE = 'en-IN-PrabhatNeural';
const XFADE_TRANSITIONS = ['smoothleft', 'wipeleft', 'slideup', 'circleopen', 'fadeblack'];

function escHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pickLang(academy, languageId) {
  return (academy.languages || []).find((l) => l.id === languageId) || academy.languages?.[0];
}

export function buildStoryboard(topic, languageId, format, academy) {
  const lang = pickLang(academy, languageId);
  const cleanTopic = (topic || `Why most ${lang.short} students miss their target score`).trim();

  if (format === 'short') {
    return {
      format: 'short',
      width: 1080,
      height: 1920,
      title: `${cleanTopic.slice(0, 72)} #Shorts`,
      scenes: [
        {
          tag: 'REALITY CHECK',
          graphic: 'waveform',
          accent: '#f59e0b',
          secondary: '#ef4444',
          headline: cleanTopic,
          subline: `${lang.name}  •  ${lang.exam}`,
          bullets: [],
          narration: `Stop scrolling for thirty seconds. If you are preparing for ${lang.exam}, listen to this. ${cleanTopic}.`
        },
        {
          tag: 'OLD WAY VS REAL WAY',
          graphic: 'comparison',
          accent: '#10b981',
          secondary: '#ef4444',
          headline: 'Why PDFs Don’t Make You Fluent',
          wrong: ['Silent reading for hours', 'Memorizing fake cue-card scripts', 'Zero real speaking pressure'],
          right: ['20-min live speaking drills', 'Direct error & pause correction', 'Real exam timing every week'],
          narration: `Here is the harsh truth. Reading PDFs silently and memorizing fake scripts collapses the second an examiner asks a real follow-up question. Active speaking with honest correction beats passive studying every single time.`
        },
        {
          tag: 'THE SCORE JUMP',
          graphic: 'gauge',
          accent: '#6366f1',
          secondary: '#10b981',
          headline: 'Train Output, Not Excuses',
          gaugeFrom: lang.id === 'ielts' ? '6.0' : lang.id === 'pte' ? '58' : 'A1',
          gaugeTo: lang.id === 'ielts' ? '8.0+' : lang.id === 'pte' ? '79+' : 'B2',
          bullets: ['Daily mic drills & error logs', 'Small-batch mentor feedback', 'Measurable weekly progress'],
          narration: `When students switch from silent theory to daily timed speaking, confidence turns into real results — whether you are targeting higher exam bands or speaking fluently at work.`
        },
        {
          tag: 'ROHTAK → GLOBAL',
          graphic: 'cta_card',
          accent: '#22c55e',
          secondary: '#6366f1',
          headline: `Book Your Free ${lang.short} Demo`,
          bullets: ['Model Town, Rohtak Campus', 'Live Interactive Online Batches', 'Call / WhatsApp: 8519000086  |  8708303603'],
          narration: `Ready to speak with real confidence? Join DREAMZ Language Academy offline in Model Town, Rohtak, or live online from anywhere in India. Call 8 5 1 9, 0 0 0, 0 8 6, or visit dreamzpower.com today.`
        }
      ]
    };
  }

  return {
    format: 'long',
    width: 1920,
    height: 1080,
    title: `${cleanTopic} | ${lang.name} (${lang.exam}) — DREAMZ Language Academy`,
    scenes: [
      {
        tag: `${lang.name.toUpperCase()} MASTERCLASS`,
        graphic: 'global_arc',
        accent: '#6366f1',
        secondary: '#10b981',
        headline: cleanTopic,
        subline: `${lang.exam}  •  Model Town, Rohtak & Live Online India`,
        bullets: ['UK • Canada • Australia • Germany • Japan'],
        narration: `Welcome to DREAMZ Language Academy. If you want real fluency and a breakthrough score in ${lang.exam}, today we are tackling one critical truth: ${cleanTopic}.`
      },
      {
        tag: 'THE BIGGEST MYTH',
        graphic: 'comparison',
        accent: '#10b981',
        secondary: '#ef4444',
        headline: 'What Fails vs What Actually Works',
        wrong: ['Hoarding 50 PDF notes', 'Memorizing robotic templates', 'Studying silently like history'],
        right: ['Daily spoken output under pressure', 'Instant pronunciation & grammar fixes', 'Timed weekly mock simulations'],
        narration: `Most students confuse understanding a language with speaking it under pressure. Saving fifty PDFs feels productive, yet examiners spot memorized scripts in ten seconds. Real fluency is built out loud.`
      },
      {
        tag: 'THE 3-STEP SYSTEM',
        graphic: 'roadmap',
        accent: '#f59e0b',
        secondary: '#6366f1',
        headline: 'How DREAMZ Students Break Through',
        steps: [
          { num: '01', title: 'Diagnose', desc: 'Find your exact hesitation & grammar bottleneck in Week 1.' },
          { num: '02', title: 'Drill Daily', desc: '20 min active speaking + instant mentor correction loops.' },
          { num: '03', title: 'Simulate', desc: 'Timed mock tests until exam pressure feels effortless.' }
        ],
        narration: `Here is the exact three-step system we run every day. Step one: diagnose your real bottleneck in week one. Step two: drill out loud for twenty focused minutes daily with feedback. Step three: simulate real exam pressure every week until panic disappears.`
      },
      {
        tag: 'MEASURABLE OUTCOMES',
        graphic: 'gauge',
        accent: '#8b5cf6',
        secondary: '#10b981',
        headline: 'From Hesitation to Real Fluency',
        gaugeFrom: lang.id === 'ielts' ? '6.0' : lang.id === 'pte' ? '58' : 'A1',
        gaugeTo: lang.id === 'ielts' ? '8.0+' : lang.id === 'pte' ? '79+' : 'B2',
        bullets: [lang.outcome, 'Small batches — real individual attention', 'Offline campus & live online classes'],
        narration: `The difference is night and day. Instead of freezing in interviews or cue cards, you build natural rhythm, clear structure, and genuine confidence that holds up anywhere in the world.`
      },
      {
        tag: 'START TODAY',
        graphic: 'cta_card',
        accent: '#22c55e',
        secondary: '#6366f1',
        headline: `Join ${academy.name}`,
        bullets: ['Dhouchak Complex, Power House Chowk, Model Town, Rohtak', 'Live Online Interactive Classes Across India', 'Call / WhatsApp: +91-8519000086  |  +91-8708303603'],
        narration: `Ready to level up your ${lang.name}? Visit DREAMZ Language Academy near Power House Chowk in Model Town, Rohtak, or join our live online batches from home. Call 8 5 1 9, 0 0 0, 0 8 6, or visit dreamzpower.com to book your free demo today.`
      }
    ]
  };
}

function renderGraphicSvg(scene, isShort) {
  const accent = scene.accent || '#6366f1';
  const secondary = scene.secondary || '#10b981';

  if (scene.graphic === 'waveform') {
    const bars = [26, 48, 82, 54, 108, 70, 126, 92, 60, 114, 76, 42, 96, 66, 38, 88, 52, 30];
    const rects = bars.map((h, i) => {
      const x = i * 44 + 12;
      const y = (150 - h) / 2;
      const col = i % 3 === 0 ? secondary : accent;
      return `<rect x="${x}" y="${y}" width="24" height="${h}" rx="12" fill="${col}" opacity="${0.6 + (i % 4) * 0.1}"/>`;
    }).join('');
    return `
      <div class="graphic-box">
        <svg viewBox="0 0 820 150" width="100%" height="${isShort ? 170 : 140}">
          <defs><filter id="gw"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
          <g filter="url(#gw)">${rects}</g>
        </svg>
        <div class="subline">${escHtml(scene.subline || '')}</div>
      </div>`;
  }

  if (scene.graphic === 'comparison') {
    const wrong = (scene.wrong || []).map((w) => `<div class="cmp-item bad"><span>✕</span>${escHtml(w)}</div>`).join('');
    const right = (scene.right || []).map((r) => `<div class="cmp-item good"><span>✓</span>${escHtml(r)}</div>`).join('');
    return `
      <div class="compare-grid ${isShort ? 'cmp-col' : ''}">
        <div class="cmp-card cmp-bad">
          <div class="cmp-head">❌ OLD WAY</div>
          ${wrong}
        </div>
        <div class="cmp-card cmp-good">
          <div class="cmp-head">✅ DREAMZ WAY</div>
          ${right}
        </div>
      </div>`;
  }

  if (scene.graphic === 'gauge') {
    return `
      <div class="gauge-wrap">
        <svg viewBox="0 0 460 250" width="${isShort ? 560 : 480}" height="${isShort ? 300 : 255}">
          <defs>
            <linearGradient id="gGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#f59e0b"/>
              <stop offset="50%" stop-color="${accent}"/>
              <stop offset="100%" stop-color="${secondary}"/>
            </linearGradient>
          </defs>
          <path d="M 45 215 A 185 185 0 0 1 415 215" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="28" stroke-linecap="round"/>
          <path d="M 45 215 A 185 185 0 0 1 395 140" fill="none" stroke="url(#gGrad)" stroke-width="28" stroke-linecap="round"/>
          <text x="68" y="242" fill="#94a3b8" font-size="26" font-weight="700" font-family="sans-serif">${escHtml(scene.gaugeFrom || '6.0')}</text>
          <text x="342" y="242" fill="#6ee7b7" font-size="26" font-weight="800" font-family="sans-serif">${escHtml(scene.gaugeTo || '8.0+')}</text>
          <text x="230" y="155" text-anchor="middle" fill="#f8fafc" font-size="52" font-weight="900" font-family="sans-serif">${escHtml(scene.gaugeTo || '8.0+')}</text>
          <text x="230" y="192" text-anchor="middle" fill="#94a3b8" font-size="20" font-weight="600" font-family="sans-serif">TARGET OUTCOME</text>
        </svg>
        <div class="bullets">${(scene.bullets || []).map((b) => `<div class="bullet"><span class="b-dot" style="background:${secondary}"></span><span>${escHtml(b)}</span></div>`).join('')}</div>
      </div>`;
  }

  if (scene.graphic === 'roadmap') {
    const nodes = (scene.steps || []).map((st) => `
      <div class="step-card">
        <div class="step-num" style="background:${accent}">${escHtml(st.num)}</div>
        <div class="step-title">${escHtml(st.title)}</div>
        <div class="step-desc">${escHtml(st.desc)}</div>
      </div>
    `).join('');
    return `<div class="roadmap-grid">${nodes}</div>`;
  }

  if (scene.graphic === 'global_arc') {
    return `
      <div class="global-wrap">
        <svg viewBox="0 0 980 260" width="100%" height="${isShort ? 260 : 250}">
          <defs>
            <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="${accent}"/>
              <stop offset="100%" stop-color="${secondary}"/>
            </linearGradient>
          </defs>
          <path d="M 130 205 Q 490 -20 860 110" fill="none" stroke="url(#arcGrad)" stroke-width="6" stroke-dasharray="14 10"/>
          <path d="M 130 205 Q 420 50 670 80" fill="none" stroke="url(#arcGrad)" stroke-width="4" opacity="0.7"/>
          <path d="M 130 205 Q 350 95 490 135" fill="none" stroke="${secondary}" stroke-width="3" opacity="0.55"/>
          <circle cx="130" cy="205" r="22" fill="${accent}" opacity="0.3"/>
          <circle cx="130" cy="205" r="11" fill="#fff"/>
          <text x="130" y="246" text-anchor="middle" fill="#f8fafc" font-size="22" font-weight="800" font-family="sans-serif">ROHTAK, IN</text>
          <circle cx="490" cy="135" r="9" fill="${secondary}"/>
          <text x="490" y="172" text-anchor="middle" fill="#cbd5e1" font-size="18" font-weight="700" font-family="sans-serif">EUROPE</text>
          <circle cx="670" cy="80" r="9" fill="${accent}"/>
          <text x="670" y="52" text-anchor="middle" fill="#cbd5e1" font-size="18" font-weight="700" font-family="sans-serif">UK • CANADA</text>
          <circle cx="860" cy="110" r="12" fill="${secondary}"/>
          <text x="860" y="152" text-anchor="middle" fill="#6ee7b7" font-size="20" font-weight="800" font-family="sans-serif">GLOBAL CAREERS</text>
        </svg>
        <div class="subline">${escHtml(scene.subline || '')}</div>
      </div>`;
  }

  return `
    <div class="cta-panel">
      <div class="bullets">${(scene.bullets || []).map((b) => `<div class="bullet cta-bullet"><span class="b-dot" style="background:${accent}"></span><span>${escHtml(b)}</span></div>`).join('')}</div>
      <div class="cta-pill">FREE DEMO COUNSELING • CALL NOW</div>
    </div>`;
}

function renderSlideHtml(scene, idx, total, format, academy) {
  const isShort = format === 'short';
  const progress = Math.round(((idx + 1) / total) * 100);
  const accent = scene.accent || '#6366f1';
  const secondary = scene.secondary || '#10b981';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: ${isShort ? 1080 : 1920}px;
    height: ${isShort ? 1920 : 1080}px;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    background:
      radial-gradient(circle at 14% 16%, ${accent}42, transparent 42%),
      radial-gradient(circle at 86% 78%, ${secondary}32, transparent 44%),
      radial-gradient(circle at 50% 50%, rgba(99,102,241,0.12), transparent 65%),
      linear-gradient(155deg, #050811 0%, #0e172a 55%, #050811 100%);
    color: #f8fafc;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: ${isShort ? '80px 64px 76px' : '56px 88px 48px'};
    position: relative;
  }
  .grid-bg {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px),
      linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px);
    background-size: 64px 64px;
    mask-image: radial-gradient(circle at center, black 35%, transparent 90%);
    pointer-events: none;
  }
  .top, .center, .bottom { position: relative; z-index: 2; }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 18px; }
  .logo {
    width: ${isShort ? 74 : 60}px; height: ${isShort ? 74 : 60}px;
    border-radius: 18px;
    background: linear-gradient(135deg, #6366f1, #8b5cf6);
    display: flex; align-items: center; justify-content: center;
    font-weight: 900; font-size: ${isShort ? 40 : 34}px;
    box-shadow: 0 14px 40px rgba(99,102,241,0.55);
  }
  .brand-name { font-size: ${isShort ? 32 : 27}px; font-weight: 900; letter-spacing: 0.04em; }
  .brand-sub { font-size: ${isShort ? 21 : 18}px; color: #94a3b8; font-weight: 500; }
  .counter {
    font-size: ${isShort ? 24 : 20}px; color: #e2e8f0;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.18);
    padding: 10px 22px; border-radius: 999px; font-weight: 800;
  }
  .center { display: flex; flex-direction: column; gap: ${isShort ? 34 : 24}px; margin: auto 0; }
  .tag {
    display: inline-flex; align-self: flex-start;
    font-size: ${isShort ? 24 : 20}px; font-weight: 900; letter-spacing: 0.14em;
    color: #fff; background: linear-gradient(90deg, ${accent}, ${secondary});
    padding: 11px 28px; border-radius: 999px;
    box-shadow: 0 10px 32px ${accent}66;
  }
  .headline {
    font-size: ${isShort ? 74 : 66}px; font-weight: 900;
    line-height: 1.08; letter-spacing: -0.025em;
    text-shadow: 0 8px 28px rgba(0,0,0,0.4);
  }
  .subline { font-size: ${isShort ? 28 : 24}px; color: #a5b4fc; font-weight: 700; margin-top: 10px; }
  .graphic-box, .global-wrap {
    background: rgba(15, 23, 42, 0.58);
    border: 1px solid rgba(148,163,184,0.2);
    border-radius: 26px; padding: ${isShort ? '36px 28px' : '24px 36px'};
    backdrop-filter: blur(8px);
  }
  .compare-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 26px; }
  .compare-grid.cmp-col { grid-template-columns: 1fr; gap: 22px; }
  .cmp-card {
    border-radius: 24px; padding: ${isShort ? '30px 28px' : '26px 28px'};
    display: flex; flex-direction: column; gap: 16px;
    backdrop-filter: blur(8px);
  }
  .cmp-bad { background: rgba(127, 29, 29, 0.28); border: 1.5px solid rgba(239, 68, 68, 0.45); }
  .cmp-good { background: rgba(6, 78, 59, 0.34); border: 1.5px solid rgba(16, 185, 129, 0.55); box-shadow: 0 14px 40px rgba(16,185,129,0.18); }
  .cmp-head { font-size: ${isShort ? 26 : 22}px; font-weight: 900; letter-spacing: 0.08em; }
  .cmp-item { display: flex; align-items: center; gap: 14px; font-size: ${isShort ? 32 : 26}px; font-weight: 600; }
  .cmp-item.bad span { color: #fca5a5; font-weight: 900; }
  .cmp-item.good span { color: #6ee7b7; font-weight: 900; }
  .gauge-wrap { display: flex; flex-direction: ${isShort ? 'column' : 'row'}; align-items: center; justify-content: center; gap: ${isShort ? 30 : 48}px; }
  .roadmap-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
  .step-card {
    background: rgba(15, 23, 42, 0.72); border: 1px solid rgba(148,163,184,0.22);
    border-radius: 24px; padding: 28px 24px; display: flex; flex-direction: column; gap: 14px;
  }
  .step-num { width: 58px; height: 58px; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 26px; font-weight: 900; }
  .step-title { font-size: 30px; font-weight: 800; }
  .step-desc { font-size: 22px; color: #cbd5e1; line-height: 1.4; }
  .bullets { display: flex; flex-direction: column; gap: 16px; width: 100%; }
  .bullet {
    display: flex; align-items: center; gap: 18px;
    font-size: ${isShort ? 33 : 27}px; font-weight: 600; color: #e2e8f0;
    background: rgba(15, 23, 42, 0.72); border: 1px solid rgba(148,163,184,0.22);
    padding: ${isShort ? '22px 26px' : '18px 24px'}; border-radius: 18px;
  }
  .cta-bullet { border-color: ${accent}66; background: rgba(6, 78, 59, 0.25); }
  .cta-pill {
    margin-top: 22px; align-self: flex-start; display: inline-flex;
    font-size: ${isShort ? 28 : 24}px; font-weight: 900; letter-spacing: 0.06em;
    background: linear-gradient(90deg, ${accent}, ${secondary});
    color: #fff; padding: 18px 34px; border-radius: 999px;
    box-shadow: 0 12px 36px ${accent}55;
  }
  .b-dot { width: 15px; height: 15px; border-radius: 50%; flex-shrink: 0; }
  .caption-box {
    background: rgba(2, 6, 23, 0.78);
    border-left: 6px solid ${accent};
    padding: ${isShort ? '22px 26px' : '16px 24px'};
    border-radius: 14px;
    font-size: ${isShort ? 27 : 22}px;
    color: #e2e8f0; line-height: 1.42; margin-bottom: 20px;
  }
  .progress-bg { width: 100%; height: 10px; border-radius: 999px; background: rgba(255,255,255,0.1); overflow: hidden; margin-bottom: 18px; }
  .progress-fill { width: ${progress}%; height: 100%; background: linear-gradient(90deg, ${accent}, ${secondary}); }
  .footer { display: flex; justify-content: space-between; align-items: center; font-size: ${isShort ? 23 : 20}px; color: #94a3b8; font-weight: 600; }
  .footer strong { color: #f8fafc; }
</style>
</head>
<body>
  <div class="grid-bg"></div>
  <div class="top">
    <div class="brand">
      <div class="logo">D</div>
      <div>
        <div class="brand-name">DREAMZ LANGUAGE ACADEMY</div>
        <div class="brand-sub">Model Town, Rohtak • Live Online Classes</div>
      </div>
    </div>
    <div class="counter">${idx + 1} / ${total}</div>
  </div>

  <div class="center">
    <div class="tag">${escHtml(scene.tag)}</div>
    <div class="headline">${escHtml(scene.headline)}</div>
    ${renderGraphicSvg(scene, isShort)}
  </div>

  <div class="bottom">
    <div class="caption-box">${escHtml(scene.narration)}</div>
    <div class="progress-bg"><div class="progress-fill"></div></div>
    <div class="footer">
      <span>@DreamzLanguageAcademy • <strong>www.dreamzpower.com</strong></span>
      <span><strong>8519000086</strong> / 8708303603</span>
    </div>
  </div>
</body>
</html>`;
}

async function renderHtmlToPng(htmlPath, pngPath, width, height) {
  await execFileAsync(CHROME_PATH, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--window-size=${width},${height}`,
    `--screenshot=${pngPath}`,
    `file://${htmlPath}`
  ]);
}

async function synthesizeVoice(text, rawAudioPath, m4aPath, voice = DEFAULT_NEURAL_VOICE) {
  let usedVoice = voice;
  let audioOk = false;

  if (fs.existsSync(EDGE_TTS_BIN)) {
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        await execFileAsync(EDGE_TTS_BIN, [
          '--voice', voice,
          '--rate=+6%',
          '--pitch=+0Hz',
          '--text', text,
          '--write-media', rawAudioPath
        ]);
        if (fs.existsSync(rawAudioPath) && fs.statSync(rawAudioPath).size > 2000) {
          audioOk = true;
          break;
        }
      } catch (err) {
        console.warn(`[video-studio] edge-tts attempt ${attempt}/4 failed:`, err.message.slice(0, 120));
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
    }
  }

  if (!audioOk) {
    console.warn('[video-studio] Using macOS fallback voice after retries.');
    usedVoice = 'macOS-Daniel';
    await execFileAsync('/usr/bin/say', ['-v', 'Daniel', '-r', '172', '-o', `${rawAudioPath}.aiff`, text]);
    rawAudioPath = `${rawAudioPath}.aiff`;
  }

  await execFileAsync('ffmpeg', [
    '-y',
    '-i', rawAudioPath,
    '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11',
    '-c:a', 'aac',
    '-b:a', '160k',
    '-ar', '44100',
    '-ac', '2',
    m4aPath
  ]);

  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    m4aPath
  ]);
  return { duration: Math.max(2.0, Number.parseFloat(stdout.trim()) + 0.35), usedVoice };
}

async function createAmbientMusicBed(durationSec, outPath) {
  // Original, royalty-free soft warm ambient chord pad synthesized cleanly in ffmpeg
  const dur = Math.max(5, Math.ceil(durationSec + 2));
  const fadeOutStart = Math.max(1, dur - 2.5);
  await execFileAsync('ffmpeg', [
    '-y',
    '-f', 'lavfi',
    '-i', `aevalsrc='0.18*sin(2*PI*130.81*t)+0.14*sin(2*PI*164.81*t)+0.12*sin(2*PI*196.00*t)+0.08*sin(2*PI*246.94*t)*(0.5+0.5*sin(2*PI*0.18*t))':s=44100:d=${dur}`,
    '-af', `lowpass=f=680,highpass=f=90,afade=t=in:st=0:d=1.8,afade=t=out:st=${fadeOutStart.toFixed(2)}:d=2.2,volume=0.14`,
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '44100',
    '-ac', '2',
    outPath
  ]);
}

export async function renderVideoFromStoryboard({ storyboard, academy, outDir, filenameBase, voice = DEFAULT_NEURAL_VOICE }) {
  fs.mkdirSync(outDir, { recursive: true });
  const workDir = path.join(outDir, `_work_${filenameBase}`);
  fs.mkdirSync(workDir, { recursive: true });

  const segPaths = [];
  const segDurations = [];
  let usedVoice = voice;
  const xfadeDur = 0.55;

  for (let i = 0; i < storyboard.scenes.length; i++) {
    const scene = storyboard.scenes[i];
    const htmlPath = path.join(workDir, `scene_${i}.html`);
    const pngPath = path.join(workDir, `scene_${i}.png`);
    const mp3Path = path.join(workDir, `scene_${i}.mp3`);
    const m4aPath = path.join(workDir, `scene_${i}.m4a`);
    const segPath = path.join(workDir, `seg_${i}.mp4`);

    fs.writeFileSync(htmlPath, renderSlideHtml(scene, i, storyboard.scenes.length, storyboard.format, academy), 'utf-8');
    await renderHtmlToPng(htmlPath, pngPath, storyboard.width, storyboard.height);
    const vOut = await synthesizeVoice(scene.narration, mp3Path, m4aPath, voice);
    usedVoice = vOut.usedVoice;

    const frames = Math.ceil(vOut.duration * 30);
    // Subtle smooth Ken Burns zoom motion so EVERY frame feels alive & cinematic
    const zoomExpr = i % 2 === 0
      ? `min(zoom+0.0006,1.07)`
      : `if(lte(on,1),1.06,max(zoom-0.0006,1.0))`;
    const vf = `scale=${storyboard.width * 2}:${storyboard.height * 2},zoompan=z='${zoomExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${storyboard.width}x${storyboard.height}:fps=30,format=yuv420p`;

    await execFileAsync('ffmpeg', [
      '-y',
      '-loop', '1',
      '-i', pngPath,
      '-i', m4aPath,
      '-vf', vf,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '21',
      '-c:a', 'aac',
      '-b:a', '160k',
      '-ar', '44100',
      '-ac', '2',
      '-t', vOut.duration.toFixed(2),
      segPath
    ]);

    segPaths.push(segPath);
    segDurations.push(vOut.duration);
  }

  // Chain REAL cinematic xfade video transitions + acrossfade audio smoothly!
  const joinedPath = path.join(workDir, 'joined.mp4');
  let offset = segDurations[0] - xfadeDur;
  const inputs = segPaths.flatMap((p) => ['-i', p]);
  const vFilters = [];
  const aFilters = [];

  for (let i = 1; i < segPaths.length; i++) {
    const prevV = i === 1 ? '[0:v]' : `[vx${i - 1}]`;
    const prevA = i === 1 ? '[0:a]' : `[ax${i - 1}]`;
    const outV = i === segPaths.length - 1 ? '[vout]' : `[vx${i}]`;
    const outA = i === segPaths.length - 1 ? '[aout]' : `[ax${i}]`;
    const tr = XFADE_TRANSITIONS[(i - 1) % XFADE_TRANSITIONS.length];
    vFilters.push(`${prevV}[${i}:v]xfade=transition=${tr}:duration=${xfadeDur}:offset=${offset.toFixed(2)}${outV}`);
    aFilters.push(`${prevA}[${i}:a]acrossfade=d=${xfadeDur}${outA}`);
    if (i < segPaths.length - 1) {
      offset += segDurations[i] - xfadeDur;
    }
  }

  await execFileAsync('ffmpeg', [
    '-y',
    ...inputs,
    '-filter_complex', `${vFilters.join(';')};${aFilters.join(';')}`,
    '-map', '[vout]',
    '-map', '[aout]',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-preset', 'fast',
    '-crf', '21',
    '-c:a', 'aac',
    '-b:a', '160k',
    joinedPath
  ]);

  const totalDur = segDurations.reduce((a, b) => a + b, 0) - xfadeDur * (segPaths.length - 1);
  const bgmPath = path.join(workDir, 'bgm.m4a');
  await createAmbientMusicBed(totalDur, bgmPath);

  const finalPath = path.join(outDir, `${filenameBase}.mp4`);
  await execFileAsync('ffmpeg', [
    '-y',
    '-i', joinedPath,
    '-i', bgmPath,
    '-filter_complex', '[0:a]volume=1.0[va];[1:a]volume=0.22[ba];[va][ba]amix=inputs=2:duration=first:dropout_transition=2[aout]',
    '-map', '0:v',
    '-map', '[aout]',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '160k',
    '-movflags', '+faststart',
    finalPath
  ]);

  fs.rmSync(workDir, { recursive: true, force: true });
  const stat = fs.statSync(finalPath);
  return {
    filePath: finalPath,
    format: storyboard.format,
    width: storyboard.width,
    height: storyboard.height,
    durationSec: Number(totalDur.toFixed(1)),
    sizeBytes: stat.size,
    sceneCount: storyboard.scenes.length,
    voice: usedVoice
  };
}
