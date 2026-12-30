import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');
const ASSETS_DIR = path.join(PROJECT_ROOT, 'assets');
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const EDGE_TTS_BIN = path.join(PROJECT_ROOT, '.venv', 'bin', 'edge-tts');

// Crisp, natural US creator male voice (ZERO Indian accent!).
export const DEFAULT_VOICE = 'en-US-AndrewMultilingualNeural';

// 10 distinct cinema transitions rotated on EVERY cut (zero zoom crop!)
const REEL_TRANSITIONS = [
  'fadewhite',
  'smoothleft',
  'circleopen',
  'wipeup',
  'radial',
  'slidedown',
  'diagtl',
  'pixelize',
  'squeezeh',
  'fadeblack'
];

const LOGO_CANDIDATES = [
  'dreamz-logo.png',
  'dreamz-logo.webp',
  'dreamz-logo.jpg',
  'dreamz-logo.jpeg',
  'dreamz-logo.svg'
];

export function loadLogoDataUri() {
  const pubDir = path.join(PROJECT_ROOT, 'public');
  for (const name of LOGO_CANDIDATES) {
    const full = path.join(pubDir, name);
    if (fs.existsSync(full)) {
      const ext = path.extname(name).slice(1).toLowerCase();
      const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      return `data:${mime};base64,${fs.readFileSync(full).toString('base64')}`;
    }
  }
  return null;
}

function loadBgDataUri(filename) {
  if (!filename) return null;
  const full = path.join(ASSETS_DIR, filename);
  if (!fs.existsSync(full)) return null;
  const ext = path.extname(filename).slice(1).toLowerCase();
  const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  return `data:${mime};base64,${fs.readFileSync(full).toString('base64')}`;
}

export async function fetchPexelsVideoUrl(query, orientation = 'portrait') {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return null;
  try {
    const url = `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&orientation=${orientation}&per_page=3`;
    const res = await fetch(url, { headers: { Authorization: key } });
    if (!res.ok) return null;
    const data = await res.json();
    const files = data?.videos?.[0]?.video_files || [];
    const best = files.find((f) => f.width >= 1080 && f.file_type === 'video/mp4') || files[0];
    return best?.link || null;
  } catch {
    return null;
  }
}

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

function highlightLine(text, hi, accent) {
  const safe = escHtml(text);
  if (!hi) return safe;
  const safeHi = escHtml(hi);
  return safe.replace(
    safeHi,
    `<span class="hi" style="background:${accent};color:#050811">${safeHi}</span>`
  );
}

export function buildStoryboard(topic, languageId, format, academy) {
  const lang = pickLang(academy, languageId);
  const shortName = lang.short.toUpperCase();

  // Dedicated high-curiosity 10-beat GERMAN Reel storyboard!
  if (format === 'short' && lang.id === 'german') {
    return {
      format: 'short',
      width: 1080,
      height: 1920,
      mood: 'german_aspirational',
      title: 'Germany Has €0 Tuition — Except 90% Miss ONE Thing #Shorts',
      scenes: [
        {
          layout: 'photo_top_hook',
          bgFile: 'german-bg-1-berlin.jpg',
          accent: '#facc15',
          secondary: '#dc2626',
          flagBar: true,
          leak: 'left',
          badge: 'GERMANY REALITY CHECK',
          headline: 'Germany is €0 tuition.',
          hi: '€0 tuition.',
          sub: 'Wait — then why do so many miss out?',
          narration: `Germany has almost zero tuition fees. So why do so many smart students still miss out?`
        },
        {
          layout: 'ring_stat',
          bgFile: 'german-bg-2-campus.jpg',
          accent: '#dc2626',
          secondary: '#facc15',
          flagBar: true,
          leak: 'right',
          badge: 'THE HIDDEN FILTER',
          statBig: '1 TEST',
          statLabel: 'CHANGES EVERYTHING',
          headline: 'Not grades. Not luck.',
          hi: 'Not luck.',
          narration: `It is not your grades. It is not your bank balance. One single skill decides everything.`
        },
        {
          layout: 'strike_out',
          bgFile: 'reel-bg-1-hook.jpg',
          accent: '#dc2626',
          secondary: '#facc15',
          leak: 'left',
          badge: 'STOP PAYING FORTUNES',
          strikeText: '₹40 LAKHS',
          headline: 'Skip giant tuition loans.',
          hi: 'tuition loans.',
          sub: 'Public universities & paid Ausbildung routes exist.',
          narration: `You do not need forty lakh rupees in tuition debt just to study abroad.`
        },
        {
          layout: 'flag_reveal',
          bgFile: 'german-bg-1-berlin.jpg',
          accent: '#facc15',
          secondary: '#dc2626',
          flagBar: true,
          leak: 'right',
          badge: 'THE REAL KEY',
          bigWord: 'DEUTSCH.',
          headline: 'German opens the door.',
          hi: 'German',
          sub: 'Goethe A1 → A2 → B1 → B2',
          narration: `The real key is German. From study visas to Ausbildung and top engineering jobs.`
        },
        {
          layout: 'stat_trio',
          bgFile: 'german-bg-2-campus.jpg',
          accent: '#22c55e',
          secondary: '#facc15',
          flagBar: true,
          leak: 'left',
          badge: 'WHY STUDENTS CHOOSE GERMANY',
          headline: 'Three massive unfair edges.',
          hi: 'unfair edges.',
          cards: [
            { icon: '🎓', val: '€0', label: 'Public Uni Tuition*' },
            { icon: '💶', val: 'PAID', label: 'Ausbildung Stipend' },
            { icon: '🚀', val: 'EU VISA', label: 'Global Career Path' }
          ],
          narration: `Low-cost public education, paid Ausbildung training, and one of Europe's strongest job markets.`
        },
        {
          layout: 'split_snap',
          bgFile: 'reel-bg-2-speaking.jpg',
          accent: '#22c55e',
          secondary: '#dc2626',
          leak: 'right',
          badge: 'BIGGEST MISTAKE',
          bad: 'APP STREAKS ONLY',
          good: 'GOETHE B1/B2 LABS',
          headline: 'Games ≠ real German.',
          hi: 'real German.',
          narration: `Here is where most people mess up. Random app streaks will not pass a live Goethe speaking exam.`
        },
        {
          layout: 'bar_rise',
          bgFile: 'reel-bg-4-score.jpg',
          accent: '#facc15',
          secondary: '#22c55e',
          flagBar: true,
          leak: 'left',
          badge: 'CLEAR ROADMAP',
          headline: 'From zero to B2 fluency.',
          hi: 'B2 fluency.',
          bars: [
            { label: 'STAGE 1', val: 30, score: 'A1' },
            { label: 'STAGE 2', val: 54, score: 'A2' },
            { label: 'STAGE 3', val: 78, score: 'B1' },
            { label: 'TARGET', val: 98, score: 'B2' }
          ],
          narration: `You need a real ladder. A1 foundations, A2 rhythm, B1 confidence, and B2 career readiness.`
        },
        {
          layout: 'phrase_flash',
          bgFile: 'reel-bg-3-mentor.jpg',
          accent: '#facc15',
          secondary: '#dc2626',
          flagBar: true,
          leak: 'right',
          badge: 'SAY THIS TODAY',
          phrase: '„Ich bin bereit.“',
          meaning: 'Meaning: I am ready.',
          graphic: 'wave',
          headline: 'Train speaking out loud.',
          hi: 'out loud.',
          narration: `Say this out loud right now. Ich bin bereit. I am ready. Live speaking builds confidence fast.`
        },
        {
          layout: 'photo_top_hook',
          bgFile: 'reel-bg-5-global.jpg',
          accent: '#facc15',
          secondary: '#22c55e',
          flagBar: true,
          leak: 'left',
          badge: 'ROHTAK → BERLIN & MUNICH',
          headline: 'Offline campus. Live online.',
          hi: 'Live online.',
          sub: 'Small batches • Real mentors • Goethe-aligned prep',
          narration: `Join our campus in Model Town, Rohtak, or learn live online from anywhere in India.`
        },
        {
          layout: 'logo_cta',
          bgFile: 'german-bg-1-berlin.jpg',
          accent: '#dc2626',
          secondary: '#facc15',
          flagBar: true,
          leak: 'right',
          badge: 'FREE GERMAN A1 DEMO',
          headline: 'Your Dreams. Our Passion.',
          sub: '8519000086  •  8708303603  •  dreamzpower.com',
          cta: 'COMMENT "GERMAN" FOR FREE DEMO',
          narration: `Comment German below for a free A1 demo class at Dreamz Language Academy. Call 8 5 1 9, 0 0 0, 0 8 6, or visit dreamzpower.com.`
        }
      ]
    };
  }

  // Generic crisp 9-beat Short / Reel for all other courses
  const targetScore = lang.id === 'ielts' ? '8.0+' : lang.id === 'pte' ? '79+' : lang.id === 'japanese' ? 'N3+' : 'B2+';
  const startScore = lang.id === 'ielts' ? '6.0' : lang.id === 'pte' ? '58' : lang.id === 'japanese' ? 'N5' : 'A1';

  if (format === 'short') {
    return {
      format: 'short',
      width: 1080,
      height: 1920,
      mood: 'cinematic_drive',
      title: `${shortName}: What Nobody Tells You Before Exam Day #Shorts`,
      scenes: [
        {
          layout: 'photo_top_hook',
          bgFile: 'reel-bg-1-hook.jpg',
          accent: '#facc15',
          secondary: '#dc2626',
          leak: 'left',
          badge: `${shortName} REALITY CHECK`,
          headline: `Why smart students miss ${targetScore}.`,
          hi: targetScore,
          sub: lang.exam,
          narration: `Why do smart students still miss their target score in ${lang.short}?`
        },
        {
          layout: 'strike_out',
          bgFile: 'reel-bg-1-hook.jpg',
          accent: '#dc2626',
          secondary: '#facc15',
          leak: 'right',
          badge: 'THE TRAP',
          strikeText: '50 PDFs',
          headline: 'More notes ≠ higher score.',
          hi: 'higher score.',
          narration: `More PDFs and memorized templates do not equal real fluency.`
        },
        {
          layout: 'ring_stat',
          bgFile: 'reel-bg-3-mentor.jpg',
          accent: '#38bdf8',
          secondary: '#dc2626',
          leak: 'left',
          badge: 'LIVE REALITY',
          statBig: '10 SEC',
          statLabel: 'SCRIPT DETECTION',
          headline: 'Examiners spot fakes fast.',
          hi: 'fakes fast.',
          narration: `Examiners spot memorized answers in ten seconds flat.`
        },
        {
          layout: 'split_snap',
          bgFile: 'reel-bg-2-speaking.jpg',
          accent: '#22c55e',
          secondary: '#dc2626',
          leak: 'right',
          badge: 'THE SHIFT',
          bad: 'SILENT STUDY',
          good: 'LIVE SPEAKING',
          headline: 'Flip input to output.',
          hi: 'output.',
          narration: `Real growth flips silent reading into live daily speaking.`
        },
        {
          layout: 'bar_rise',
          bgFile: 'reel-bg-4-score.jpg',
          accent: '#22c55e',
          secondary: '#38bdf8',
          leak: 'left',
          badge: 'THE LADDER',
          headline: `${startScore} → ${targetScore} step by step.`,
          hi: targetScore,
          bars: [
            { label: 'WK 1', val: 35, score: startScore },
            { label: 'WK 4', val: 60, score: lang.id === 'ielts' ? '6.5' : lang.id === 'pte' ? '65' : 'A2' },
            { label: 'WK 8', val: 82, score: lang.id === 'ielts' ? '7.5' : lang.id === 'pte' ? '73' : 'B1' },
            { label: 'GOAL', val: 98, score: targetScore }
          ],
          narration: `Timed weekly mocks turn hesitation into predictable results.`
        },
        {
          layout: 'photo_top_hook',
          bgFile: 'reel-bg-5-global.jpg',
          accent: '#facc15',
          secondary: '#22c55e',
          leak: 'right',
          badge: 'ROHTAK → WORLD',
          headline: 'Offline campus. Live online.',
          hi: 'Live online.',
          sub: 'Small batches • Honest feedback',
          narration: `Join us offline in Model Town, Rohtak, or live online from anywhere in India.`
        },
        {
          layout: 'logo_cta',
          bgFile: 'reel-bg-5-global.jpg',
          accent: '#dc2626',
          secondary: '#facc15',
          leak: 'left',
          badge: 'FREE DEMO CLASS',
          headline: 'Your Dreams. Our Passion.',
          sub: '8519000086  •  8708303603  •  dreamzpower.com',
          cta: `COMMENT "${shortName}" FOR FREE DEMO`,
          narration: `Comment ${lang.short} for a free demo at Dreamz Language Academy. Visit dreamzpower.com today.`
        }
      ]
    };
  }

  return {
    format: 'long',
    width: 1920,
    height: 1080,
    mood: lang.id === 'german' ? 'german_aspirational' : 'cinematic_drive',
    title: `${topic || `${shortName} Reality Check`} | DREAMZ Language Academy`,
    scenes: [
      {
        layout: 'photo_top_hook',
        bgFile: lang.id === 'german' ? 'german-bg-1-berlin.jpg' : 'reel-bg-1-hook.jpg',
        accent: '#facc15',
        secondary: '#dc2626',
        flagBar: lang.id === 'german',
        leak: 'left',
        badge: `${shortName} MASTERCLASS`,
        headline: topic || `Why most ${lang.short} students stay stuck`,
        hi: lang.short,
        narration: `Let's be honest for sixty seconds. ${topic || `Most ${lang.short} students stay stuck for one simple reason.`}`
      },
      {
        layout: 'split_snap',
        bgFile: 'reel-bg-2-speaking.jpg',
        accent: '#22c55e',
        secondary: '#dc2626',
        leak: 'right',
        badge: 'OLD WAY VS DREAMZ WAY',
        bad: 'MEMORIZING SCRIPTS',
        good: 'DAILY LIVE OUTPUT',
        headline: 'Competence beats comfort.',
        hi: 'Competence',
        narration: `At Dreamz Language Academy, we ditch passive lectures and train real spoken output under realistic exam pressure.`
      },
      {
        layout: 'bar_rise',
        bgFile: 'reel-bg-4-score.jpg',
        accent: '#22c55e',
        secondary: '#38bdf8',
        leak: 'left',
        badge: 'TIMED MOCK SYSTEM',
        headline: `Measurable jump: ${startScore} → ${targetScore}.`,
        hi: targetScore,
        bars: [
          { label: 'WEEK 1', val: 35, score: startScore },
          { label: 'WEEK 4', val: 60, score: lang.id === 'ielts' ? '6.5' : lang.id === 'pte' ? '65' : 'A2' },
          { label: 'WEEK 8', val: 82, score: lang.id === 'ielts' ? '7.5' : lang.id === 'pte' ? '73' : 'B1' },
          { label: 'TARGET', val: 98, score: targetScore }
        ],
        narration: `Weekly timed mock exams turn exam nerves into repeatable, confident performance.`
      },
      {
        layout: 'logo_cta',
        bgFile: lang.id === 'german' ? 'german-bg-1-berlin.jpg' : 'reel-bg-5-global.jpg',
        accent: '#dc2626',
        secondary: '#facc15',
        flagBar: lang.id === 'german',
        leak: 'right',
        badge: 'FREE DEMO & ASSESSMENT',
        headline: 'Your Dreams. Our Passion.',
        sub: 'Model Town, Rohtak  •  8519000086  |  8708303603',
        cta: 'BOOK NOW AT DREAMZPOWER.COM',
        narration: `Book your free demo class today at Dreamz Language Academy. Call 8 5 1 9, 0 0 0, 0 8 6, or visit dreamzpower.com.`
      }
    ]
  };
}

function renderTopLogo(logoUri, isShort) {
  if (logoUri) {
    return `<div class="logo-pill"><img src="${logoUri}" alt="DREAMZ Language Academy" style="height:${isShort ? 44 : 38}px;width:auto;display:block;object-fit:contain"/></div>`;
  }
  return `<div class="logo-fallback">DREAMZ</div>`;
}

function renderCenterVisual(scene, isShort, logoUri) {
  const accent = scene.accent || '#facc15';
  const secondary = scene.secondary || '#dc2626';

  if (scene.layout === 'strike_out') {
    return `
      <div class="big-badge" style="background:${accent}">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="strike-card">
        <div class="strike-word">${escHtml(scene.strikeText || '50 PDFs')}</div>
        <svg viewBox="0 0 360 120" class="slash-svg"><line x1="15" y1="100" x2="345" y2="20" stroke="${accent}" stroke-width="20" stroke-linecap="round"/><line x1="30" y1="20" x2="330" y2="100" stroke="${accent}" stroke-width="15" stroke-linecap="round" opacity="0.9"/></svg>
      </div>
      ${scene.sub ? `<div class="sub-clean">${escHtml(scene.sub)}</div>` : ''}`;
  }

  if (scene.layout === 'flag_reveal') {
    return `
      <div class="big-badge" style="background:${secondary};color:#fff">${escHtml(scene.badge)}</div>
      <div class="flag-stack">
        <div class="flag-stripe" style="background:#0a0a0a"></div>
        <div class="flag-stripe" style="background:#dd0000"></div>
        <div class="flag-stripe" style="background:#ffce00"></div>
      </div>
      <div class="hero-word">${escHtml(scene.bigWord || 'DEUTSCH.')}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      ${scene.sub ? `<div class="sub-pill">${escHtml(scene.sub)}</div>` : ''}`;
  }

  if (scene.layout === 'stat_trio') {
    const cards = (scene.cards || []).map((c) => `
      <div class="stat-card">
        <div class="stat-icon">${c.icon}</div>
        <div>
          <div class="stat-val" style="color:${accent}">${escHtml(c.val)}</div>
          <div class="stat-lbl">${escHtml(c.label)}</div>
        </div>
      </div>`).join('');
    return `
      <div class="big-badge" style="background:${accent};color:#050811">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="trio-wrap">${cards}</div>`;
  }

  if (scene.layout === 'phrase_flash') {
    return `
      <div class="big-badge" style="background:${secondary};color:#fff">${escHtml(scene.badge)}</div>
      <div class="phrase-card">
        <div class="phrase-txt">${escHtml(scene.phrase)}</div>
        <div class="phrase-mean">${escHtml(scene.meaning)}</div>
        <svg viewBox="0 0 700 90" width="100%" height="${isShort ? 100 : 80}" style="margin-top:16px">
          ${[18,40,72,34,82,58,86,44,74,36,78,52,28,68,42,20].map((h, i) => `<rect x="${i*42+18}" y="${(90-h)/2}" width="20" height="${h}" rx="10" fill="${i%2===0 ? accent : secondary}"/>`).join('')}
        </svg>
      </div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>`;
  }

  if (scene.layout === 'ring_stat') {
    return `
      <div class="big-badge" style="background:${secondary};color:#fff">${escHtml(scene.badge || 'LIVE REALITY')}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="ring-wrap">
        <svg viewBox="0 0 340 340" width="${isShort ? 380 : 270}" height="${isShort ? 380 : 270}">
          <circle cx="170" cy="170" r="142" fill="rgba(5,8,17,0.78)" stroke="rgba(255,255,255,0.14)" stroke-width="24"/>
          <circle cx="170" cy="170" r="142" fill="none" stroke="${accent}" stroke-width="24" stroke-dasharray="620 890" stroke-linecap="round" transform="rotate(-90 170 170)"/>
          <circle cx="170" cy="170" r="108" fill="none" stroke="${secondary}" stroke-width="3" stroke-dasharray="9 12"/>
          <text x="170" y="168" text-anchor="middle" fill="#fff" font-size="56" font-weight="900" font-family="sans-serif">${escHtml(scene.statBig)}</text>
          <text x="170" y="206" text-anchor="middle" fill="${secondary}" font-size="13" font-weight="800" letter-spacing="1.4" font-family="sans-serif">${escHtml(scene.statLabel)}</text>
        </svg>
      </div>`;
  }

  if (scene.layout === 'split_snap') {
    return `
      <div class="big-badge" style="background:${accent};color:#050811">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="split-row ${isShort ? 'split-col' : ''}">
        <div class="split-card bad"><div class="s-icon">✕</div><div class="s-text">${escHtml(scene.bad)}</div></div>
        <div class="bolt">⚡</div>
        <div class="split-card good"><div class="s-icon">✓</div><div class="s-text">${escHtml(scene.good)}</div></div>
      </div>`;
  }

  if (scene.layout === 'bar_rise') {
    const barsHtml = (scene.bars || []).map((b, i) => `
      <div class="bar-col">
        <div class="bar-score" style="color:${i === 3 ? '#facc15' : '#fff'}">${escHtml(b.score)}</div>
        <div class="bar-track"><div class="bar-fill" style="height:${b.val}%;background:linear-gradient(180deg,${i===3 ? accent : '#38bdf8'},${secondary})"></div></div>
        <div class="bar-lbl">${escHtml(b.label)}</div>
      </div>`).join('');
    return `
      <div class="big-badge" style="background:${accent};color:#050811">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="bars-box">${barsHtml}</div>`;
  }

  if (scene.layout === 'logo_cta') {
    return `
      <div class="cta-card-glass">
        ${logoUri ? `<div class="cta-logo-box"><img src="${logoUri}" alt="DREAMZ Language Academy" style="width:${isShort ? '86%' : '68%'};max-height:190px;object-fit:contain;display:block"/></div>` : ''}
        <div class="big-badge" style="background:${secondary};color:#050811;align-self:center;transform:none">${escHtml(scene.badge)}</div>
        <div class="cta-tagline">${escHtml(scene.headline)}</div>
        <div class="cta-btn">${escHtml(scene.cta)}</div>
        <div class="sub-clean" style="text-align:center;color:#f8fafc">${escHtml(scene.sub)}</div>
      </div>`;
  }

  return `
    <div class="big-badge" style="background:${secondary}">${escHtml(scene.badge)}</div>
    <div class="mega-head shock">${highlightLine(scene.headline, scene.hi, accent)}</div>
    <div class="pulse-line" style="background:linear-gradient(90deg,${accent},${secondary})"></div>
    ${scene.sub ? `<div class="sub-pill">${escHtml(scene.sub)}</div>` : ''}`;
}

function renderReelHtml(scene, idx, total, format, logoUri, bgUri) {
  const isShort = format === 'short';
  const progress = Math.round(((idx + 1) / total) * 100);
  const accent = scene.accent || '#facc15';
  const secondary = scene.secondary || '#dc2626';
  const anchorTop = ['photo_top_hook', 'split_snap', 'flag_reveal', 'phrase_flash'].includes(scene.layout);
  const leakPos = scene.leak === 'right'
    ? 'radial-gradient(circle at 95% 15%, rgba(220,38,38,0.38), transparent 46%), radial-gradient(circle at 8% 88%, rgba(250,204,21,0.22), transparent 42%)'
    : 'radial-gradient(circle at 5% 14%, rgba(250,204,21,0.28), transparent 42%), radial-gradient(circle at 92% 85%, rgba(220,38,38,0.36), transparent 46%)';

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
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Arial Black", Helvetica, Arial, sans-serif;
    background: #05070c;
    color: #fff;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: ${isShort ? '68px 66px 76px' : '48px 88px 48px'};
  }
  .flag-top {
    position: absolute; top: 0; left: 0; right: 0; height: 10px; z-index: 10;
    display: grid; grid-template-columns: 1fr 1fr 1fr;
  }
  .bg-photo {
    position: absolute; inset: 0; width: 100%; height: 100%;
    object-fit: cover; object-position: center center;
    filter: contrast(1.08) saturate(1.16) brightness(${anchorTop ? '0.84' : '0.56'});
  }
  .scrim {
    position: absolute; inset: 0;
    background: ${anchorTop
      ? 'linear-gradient(180deg, rgba(4,6,12,0.88) 0%, rgba(4,6,12,0.52) 48%, rgba(4,6,12,0.26) 72%, rgba(4,6,12,0.88) 100%)'
      : 'linear-gradient(180deg, rgba(4,6,12,0.82) 0%, rgba(4,6,12,0.60) 50%, rgba(4,6,12,0.88) 100%)'};
  }
  .light-leak { position: absolute; inset: 0; background: ${leakPos}; mix-blend-mode: screen; pointer-events: none; }
  .vignette { position: absolute; inset: 0; box-shadow: inset 0 0 190px rgba(0,0,0,0.85); pointer-events: none; }
  .top, .center, .bottom { position: relative; z-index: 5; }
  .top { display: flex; justify-content: space-between; align-items: center; }
  .logo-pill {
    background: rgba(255,255,255,0.97);
    border-radius: 14px; padding: 8px 18px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
  }
  .logo-fallback { background: #fff; color: #dc2626; font-weight: 900; padding: 10px 20px; border-radius: 12px; font-size: 26px; }
  .top-pill {
    background: rgba(5,7,14,0.72); border: 1.5px solid rgba(255,255,255,0.26);
    backdrop-filter: blur(10px);
    padding: 10px 22px; border-radius: 999px; font-size: ${isShort ? 21 : 18}px; font-weight: 800;
  }
  .center {
    display: flex; flex-direction: column;
    gap: ${isShort ? 30 : 22}px;
    ${anchorTop ? `margin: ${isShort ? '68px 0 auto' : 'auto 0'};` : 'margin: auto 0;'}
  }
  .big-badge {
    align-self: flex-start; padding: 10px 24px; border-radius: 12px;
    font-size: ${isShort ? 24 : 20}px; font-weight: 900; letter-spacing: 0.12em;
    box-shadow: 0 12px 32px rgba(0,0,0,0.5);
  }
  .mega-head {
    font-size: ${isShort ? 88 : 74}px; font-weight: 900; line-height: 1.05; letter-spacing: -0.03em;
    text-shadow: 0 12px 36px rgba(0,0,0,0.85);
  }
  .mega-head.shock { font-size: ${isShort ? 94 : 80}px; }
  .hero-word {
    font-size: ${isShort ? 132 : 112}px; font-weight: 900; letter-spacing: -0.04em;
    color: #facc15; text-shadow: 0 16px 46px rgba(0,0,0,0.85); line-height: 1;
  }
  .flag-stack { display: flex; width: 220px; height: 18px; border-radius: 999px; overflow: hidden; box-shadow: 0 6px 20px rgba(0,0,0,0.5); }
  .flag-stripe { flex: 1; }
  .hi { display: inline-block; padding: 0 14px 5px; border-radius: 12px; box-shadow: 0 10px 26px rgba(0,0,0,0.45); }
  .sub-clean { font-size: ${isShort ? 30 : 24}px; font-weight: 700; color: #e2e8f0; text-shadow: 0 4px 16px rgba(0,0,0,0.85); }
  .sub-pill {
    align-self: flex-start; background: rgba(5,7,14,0.74); border: 1px solid rgba(255,255,255,0.24);
    backdrop-filter: blur(10px); padding: 13px 24px; border-radius: 999px;
    font-size: ${isShort ? 26 : 21}px; font-weight: 800; color: #f8fafc;
  }
  .pulse-line { height: 11px; width: 36%; border-radius: 999px; box-shadow: 0 0 28px ${accent}; }
  .strike-card {
    position: relative; align-self: flex-start;
    background: rgba(18,6,8,0.82); backdrop-filter: blur(12px);
    border: 2.5px solid ${accent}; border-radius: 26px; padding: 30px 56px;
  }
  .strike-word { font-size: ${isShort ? 96 : 78}px; font-weight: 900; opacity: 0.78; }
  .slash-svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .ring-wrap { display: flex; justify-content: center; margin-top: 8px; }
  .trio-wrap { display: flex; flex-direction: column; gap: 18px; }
  .stat-card {
    display: flex; align-items: center; gap: 24px;
    background: rgba(5,8,16,0.78); backdrop-filter: blur(14px);
    border: 1.5px solid rgba(255,255,255,0.2); border-radius: 24px;
    padding: 24px 30px;
  }
  .stat-icon { font-size: 54px; }
  .stat-val { font-size: 48px; font-weight: 900; line-height: 1.05; }
  .stat-lbl { font-size: 26px; color: #e2e8f0; font-weight: 700; }
  .phrase-card {
    background: rgba(5,8,16,0.80); backdrop-filter: blur(16px);
    border: 2px solid ${accent}; border-radius: 28px; padding: 34px 32px;
  }
  .phrase-txt { font-size: ${isShort ? 74 : 62}px; font-weight: 900; color: #facc15; text-align: center; }
  .phrase-mean { font-size: ${isShort ? 30 : 24}px; font-weight: 700; color: #e2e8f0; text-align: center; margin-top: 10px; }
  .split-row { display: flex; align-items: center; gap: 18px; }
  .split-col { flex-direction: column; align-items: stretch; }
  .split-card {
    flex: 1; display: flex; align-items: center; gap: 20px; backdrop-filter: blur(14px);
    padding: ${isShort ? '32px 30px' : '28px 30px'}; border-radius: 22px;
    font-size: ${isShort ? 38 : 32}px; font-weight: 900;
  }
  .split-card.bad { background: rgba(80,12,18,0.82); border: 2px solid rgba(220,38,38,0.85); }
  .split-card.good { background: rgba(6,58,42,0.86); border: 2px solid rgba(34,197,94,0.92); box-shadow: 0 16px 40px rgba(34,197,94,0.28); }
  .s-icon { font-size: 44px; }
  .bolt { text-align: center; font-size: 48px; }
  .bars-box {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; align-items: end;
    height: ${isShort ? 420 : 280}px; background: rgba(5,8,16,0.82); backdrop-filter: blur(14px);
    border: 1.5px solid rgba(255,255,255,0.22); border-radius: 26px; padding: 28px 24px;
  }
  .bar-col { display: flex; flex-direction: column; align-items: center; gap: 10px; height: 100%; justify-content: flex-end; }
  .bar-track { width: 100%; flex: 1; display: flex; align-items: flex-end; background: rgba(255,255,255,0.08); border-radius: 14px; overflow: hidden; }
  .bar-fill { width: 100%; border-radius: 14px; }
  .bar-score { font-size: ${isShort ? 38 : 30}px; font-weight: 900; }
  .bar-lbl { font-size: ${isShort ? 21 : 18}px; color: #cbd5e1; font-weight: 800; }
  .cta-card-glass {
    background: rgba(5,8,16,0.82); backdrop-filter: blur(18px);
    border: 2px solid rgba(255,255,255,0.26); border-radius: 34px;
    padding: ${isShort ? '52px 38px' : '40px 52px'};
    display: flex; flex-direction: column; align-items: center; gap: 24px;
    box-shadow: 0 30px 80px rgba(0,0,0,0.65);
  }
  .cta-logo-box {
    width: 100%; background: #ffffff; border-radius: 20px; padding: 26px 22px;
    display: flex; align-items: center; justify-content: center;
  }
  .cta-tagline { font-size: ${isShort ? 42 : 34}px; font-weight: 900; font-style: italic; text-align: center; }
  .cta-btn {
    background: linear-gradient(90deg, ${accent}, ${secondary});
    color: #fff; padding: ${isShort ? '24px 36px' : '18px 42px'}; border-radius: 999px;
    font-size: ${isShort ? 30 : 26}px; font-weight: 900; letter-spacing: 0.04em;
    box-shadow: 0 12px 38px ${accent}77; text-align: center;
  }
  .bottom { display: flex; flex-direction: column; gap: 12px; }
  .prog-track { height: 9px; width: 100%; background: rgba(255,255,255,0.2); border-radius: 999px; overflow: hidden; }
  .prog-fill { height: 100%; width: ${progress}%; background: linear-gradient(90deg, #dc2626, #facc15); }
  .foot { display: flex; justify-content: space-between; font-size: ${isShort ? 22 : 19}px; color: #f1f5f9; font-weight: 700; text-shadow: 0 2px 10px rgba(0,0,0,0.9); }
</style>
</head>
<body>
  ${scene.flagBar ? `<div class="flag-top"><div style="background:#0a0a0a"></div><div style="background:#dd0000"></div><div style="background:#ffce00"></div></div>` : ''}
  ${bgUri ? `<img class="bg-photo" src="${bgUri}" alt="" />` : ''}
  <div class="scrim"></div>
  <div class="light-leak"></div>
  <div class="vignette"></div>

  <div class="top">
    ${renderTopLogo(logoUri, isShort)}
    <div class="top-pill">@DreamzLanguageAcademy</div>
  </div>

  <div class="center">
    ${renderCenterVisual(scene, isShort, logoUri)}
  </div>

  <div class="bottom">
    <div class="prog-track"><div class="prog-fill"></div></div>
    <div class="foot">
      <span>MODEL TOWN, ROHTAK • LIVE ONLINE</span>
      <span>www.dreamzpower.com</span>
    </div>
  </div>
</body>
</html>`;
}

async function renderHtmlToPng(htmlPath, pngPath, width, height) {
  await execFileAsync(CHROME_PATH, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    `--window-size=${width},${height}`, `--screenshot=${pngPath}`, `file://${htmlPath}`
  ]);
}

async function synthesizeVoice(text, rawAudioPath, m4aPath, voice = DEFAULT_VOICE) {
  let usedVoice = voice;
  let audioOk = false;
  const voicePool = [voice, 'en-US-BrianMultilingualNeural', 'en-US-ChristopherNeural'];

  if (fs.existsSync(EDGE_TTS_BIN)) {
    for (let attempt = 1; attempt <= 6; attempt++) {
      const tryVoice = voicePool[attempt <= 3 ? 0 : Math.min(attempt - 3, voicePool.length - 1)];
      try {
        await execFileAsync(EDGE_TTS_BIN, [
          '--voice', tryVoice, '--rate=+9%', '--pitch=+0Hz', '--text', text, '--write-media', rawAudioPath
        ]);
        if (fs.existsSync(rawAudioPath) && fs.statSync(rawAudioPath).size > 1500) {
          usedVoice = tryVoice;
          audioOk = true;
          await new Promise((r) => setTimeout(r, 900));
          break;
        }
      } catch (err) {
        console.warn(`[video-studio] edge-tts (${tryVoice}) attempt ${attempt}/6:`, err.message.slice(0, 90));
        await new Promise((r) => setTimeout(r, 1400 * attempt));
      }
    }
  }

  if (!audioOk) {
    console.warn('[video-studio] Fallback to macOS male voice (Daniel).');
    usedVoice = 'macOS-Daniel';
    await execFileAsync('/usr/bin/say', ['-v', 'Daniel', '-r', '180', '-o', `${rawAudioPath}.aiff`, text]);
    rawAudioPath = `${rawAudioPath}.aiff`;
  }

  await execFileAsync('ffmpeg', [
    '-y', '-i', rawAudioPath,
    '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9',
    '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-ac', '2', m4aPath
  ]);

  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', m4aPath
  ]);
  return { duration: Math.max(1.8, Number.parseFloat(stdout.trim()) + 0.14), usedVoice };
}

// VERY LOW VOLUME, emotional script-matched background music bed (zero copyright!)
async function createMoodMusicBed(durationSec, mood, outPath) {
  const dur = Math.max(6, Math.ceil(durationSec + 1));
  const fadeOut = Math.max(0.5, dur - 2.0);
  // Warm inspiring cinematic chord progression (D minor -> Bb -> F -> C for European/German ambition)
  const expr = mood === 'german_aspirational'
    ? `0.22*(if(lt(mod(t,8),2),sin(2*PI*146.83*t)+0.8*sin(2*PI*220*t)+0.6*sin(2*PI*261.63*t),if(lt(mod(t,8),4),sin(2*PI*116.54*t)+0.8*sin(2*PI*174.61*t)+0.6*sin(2*PI*233.08*t),if(lt(mod(t,8),6),sin(2*PI*174.61*t)+0.8*sin(2*PI*220*t)+0.6*sin(2*PI*261.63*t),sin(2*PI*130.81*t)+0.8*sin(2*PI*196*t)+0.6*sin(2*PI*246.94*t)))))*(0.65+0.35*sin(2*PI*0.25*t))`
    : `0.20*(sin(2*PI*130.81*t)+0.7*sin(2*PI*196*t)+0.5*sin(2*PI*246.94*t))*(0.7+0.3*sin(2*PI*0.5*t))`;

  await execFileAsync('ffmpeg', [
    '-y', '-f', 'lavfi',
    '-i', `aevalsrc='${expr}':s=44100:d=${dur}`,
    // Super gentle lowpass + VERY low volume (0.065) so voiceover stays 100% dominant!
    '-af', `lowpass=f=620,highpass=f=80,afade=t=in:st=0:d=1.2,afade=t=out:st=${fadeOut.toFixed(2)}:d=1.8,volume=0.065`,
    '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2', outPath
  ]);
}

export async function renderVideoFromStoryboard({ storyboard, academy, outDir, filenameBase, voice = DEFAULT_VOICE }) {
  fs.mkdirSync(outDir, { recursive: true });
  const workDir = path.join(outDir, `_work_${filenameBase}`);
  fs.mkdirSync(workDir, { recursive: true });

  const logoUri = loadLogoDataUri();
  if (logoUri) console.log('   ✓ Embedded real DREAMZ Language Academy logo!');

  const bgCache = new Map();
  const segPaths = [];
  const segDurations = [];
  let usedVoice = voice;
  const xfadeDur = 0.34; // Smooth visible pro cinema transitions!

  for (let i = 0; i < storyboard.scenes.length; i++) {
    const scene = storyboard.scenes[i];
    if (scene.bgFile && !bgCache.has(scene.bgFile)) {
      bgCache.set(scene.bgFile, loadBgDataUri(scene.bgFile));
    }
    const bgUri = bgCache.get(scene.bgFile) || null;

    const htmlPath = path.join(workDir, `beat_${i}.html`);
    const pngPath = path.join(workDir, `beat_${i}.png`);
    const mp3Path = path.join(workDir, `beat_${i}.mp3`);
    const m4aPath = path.join(workDir, `beat_${i}.m4a`);
    const segPath = path.join(workDir, `seg_${i}.mp4`);

    fs.writeFileSync(htmlPath, renderReelHtml(scene, i, storyboard.scenes.length, storyboard.format, logoUri, bgUri), 'utf-8');
    await renderHtmlToPng(htmlPath, pngPath, storyboard.width, storyboard.height);
    const vOut = await synthesizeVoice(scene.narration, mp3Path, m4aPath, voice);
    usedVoice = vOut.usedVoice;

    // ZERO ZOOM! Exact crisp native resolution so NO logos, borders, or text ever get cropped!
    await execFileAsync('ffmpeg', [
      '-y', '-loop', '1', '-i', pngPath, '-i', m4aPath,
      '-vf', `scale=${storyboard.width}:${storyboard.height},fps=30,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '20',
      '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-ac', '2',
      '-t', vOut.duration.toFixed(2), segPath
    ]);

    segPaths.push(segPath);
    segDurations.push(vOut.duration);
  }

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
    const tr = REEL_TRANSITIONS[(i - 1) % REEL_TRANSITIONS.length];
    vFilters.push(`${prevV}[${i}:v]xfade=transition=${tr}:duration=${xfadeDur}:offset=${offset.toFixed(2)}${outV}`);
    aFilters.push(`${prevA}[${i}:a]acrossfade=d=${xfadeDur}${outA}`);
    if (i < segPaths.length - 1) offset += segDurations[i] - xfadeDur;
  }

  await execFileAsync('ffmpeg', [
    '-y', ...inputs,
    '-filter_complex', `${vFilters.join(';')};${aFilters.join(';')}`,
    '-map', '[vout]', '-map', '[aout]',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-crf', '20',
    '-c:a', 'aac', '-b:a', '160k', joinedPath
  ]);

  const totalDur = segDurations.reduce((a, b) => a + b, 0) - xfadeDur * (segPaths.length - 1);
  const bgmPath = path.join(workDir, 'mood_bgm.m4a');
  await createMoodMusicBed(totalDur, storyboard.mood || 'german_aspirational', bgmPath);

  const finalPath = path.join(outDir, `${filenameBase}.mp4`);
  await execFileAsync('ffmpeg', [
    '-y', '-i', joinedPath, '-i', bgmPath,
    '-filter_complex', '[0:a]volume=1.08[va];[1:a]volume=0.85[ba];[va][ba]amix=inputs=2:duration=first:dropout_transition=1[aout]',
    '-map', '0:v', '-map', '[aout]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', finalPath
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
    voice: usedVoice,
    hasLogo: Boolean(logoUri)
  };
}
