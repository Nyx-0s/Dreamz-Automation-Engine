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

// Default to crisp, natural US creator male voice (NO Indian accent!).
// Other great non-Indian options:
// - en-US-BrianMultilingualNeural (casual, punchy Reel male)
// - en-US-AvaMultilingualNeural (expressive US female)
// - en-US-EmmaMultilingualNeural (bright conversational US female)
export const DEFAULT_VOICE = 'en-US-AndrewMultilingualNeural';

const REEL_TRANSITIONS = ['fadewhite', 'zoomin', 'slideleft', 'wipeleft', 'slidedown', 'circleopen', 'fadeblack'];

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
      const b64 = fs.readFileSync(full).toString('base64');
      return `data:${mime};base64,${b64}`;
    }
  }
  return null;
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
  const targetScore = lang.id === 'ielts' ? '8.0+' : lang.id === 'pte' ? '79+' : lang.id === 'japanese' ? 'N3+' : 'B2+';
  const startScore = lang.id === 'ielts' ? '6.0' : lang.id === 'pte' ? '58' : lang.id === 'japanese' ? 'N5' : 'A1';

  // Fast, high-retention 10-beat TikTok / Instagram Reel storyboard (~2.5–3.8s per cut!)
  if (format === 'short') {
    return {
      format: 'short',
      width: 1080,
      height: 1920,
      title: `${shortName} Truth Most Institutes Won't Tell You #Shorts`,
      scenes: [
        {
          layout: 'shock_hook',
          theme: '#09060a',
          accent: '#facc15',
          secondary: '#ef4444',
          watermark: 'STOP',
          badge: '🚨 UNPOPULAR TRUTH',
          headline: `Stop wasting 6 months on ${shortName}`,
          hi: '6 months',
          zoomMode: 'punch_in',
          narration: `Stop scrolling. You are wasting six months on ${lang.short}.`
        },
        {
          layout: 'strike_out',
          theme: '#120709',
          accent: '#ef4444',
          secondary: '#f97316',
          watermark: 'PDF',
          badge: 'BIGGEST TRAP',
          headline: '50 PDFs. Zero fluency.',
          hi: 'Zero fluency.',
          sub: 'Memorizing scripts kills real scores.',
          zoomMode: 'drift_in',
          narration: `Saving fifty PDFs and memorizing fake cue cards? Zero fluency.`
        },
        {
          layout: 'ring_stat',
          theme: '#070a14',
          accent: '#38bdf8',
          secondary: '#ef4444',
          watermark: '10s',
          statBig: '10 SEC',
          statLabel: 'EXAMINER DETECTION',
          headline: 'Scripts get spotted fast.',
          hi: 'spotted fast.',
          zoomMode: 'punch_out',
          narration: `Examiners spot memorized answers in ten seconds flat.`
        },
        {
          layout: 'split_snap',
          theme: '#06110d',
          accent: '#22c55e',
          secondary: '#ef4444',
          watermark: 'VS',
          badge: 'THE REAL SHIFT',
          bad: 'SILENT READING',
          good: 'LIVE SPEAKING',
          headline: 'Flip input to output.',
          hi: 'output.',
          zoomMode: 'punch_in',
          narration: `Real fluency flips silent reading into live speaking.`
        },
        {
          layout: 'step_flash',
          theme: '#070d19',
          accent: '#facc15',
          secondary: '#6366f1',
          watermark: '01',
          badge: 'RULE #1',
          headline: 'Speak out loud 20 min daily.',
          hi: '20 min daily.',
          graphic: 'wave',
          zoomMode: 'drift_in',
          narration: `Rule one. Speak out loud for twenty minutes every single day.`
        },
        {
          layout: 'step_flash',
          theme: '#110a1a',
          accent: '#a855f7',
          secondary: '#ec4899',
          watermark: '02',
          badge: 'RULE #2',
          headline: 'Fix 2 real mistakes. Repeat.',
          hi: '2 real mistakes.',
          graphic: 'target',
          zoomMode: 'punch_out',
          narration: `Rule two. Record yourself, fix two real mistakes, and repeat.`
        },
        {
          layout: 'bar_rise',
          theme: '#061214',
          accent: '#22c55e',
          secondary: '#06b6d4',
          watermark: targetScore,
          badge: 'RULE #3 • RESULTS',
          headline: `${startScore} → ${targetScore} with pressure mocks.`,
          hi: targetScore,
          bars: [
            { label: 'WK 1', val: 38, score: startScore },
            { label: 'WK 4', val: 62, score: lang.id === 'ielts' ? '6.5' : lang.id === 'pte' ? '65' : 'A2' },
            { label: 'WK 8', val: 82, score: lang.id === 'ielts' ? '7.5' : lang.id === 'pte' ? '73' : 'B1' },
            { label: 'GOAL', val: 98, score: targetScore }
          ],
          zoomMode: 'punch_in',
          narration: `Rule three. Train under real exam timing every week and watch your score climb.`
        },
        {
          layout: 'world_arc',
          theme: '#07091a',
          accent: '#38bdf8',
          secondary: '#22c55e',
          watermark: 'LIVE',
          badge: 'ROHTAK + ONLINE INDIA',
          headline: 'From Rohtak to the world.',
          hi: 'the world.',
          zoomMode: 'drift_out',
          narration: `Offline in Model Town Rohtak, or live online from anywhere in India.`
        },
        {
          layout: 'logo_cta',
          theme: '#050814',
          accent: '#22c55e',
          secondary: '#facc15',
          watermark: 'GO',
          badge: 'FREE DEMO CLASS',
          headline: 'DREAMZ Language Academy',
          sub: '8519000086  •  8708303603  •  dreamzpower.com',
          cta: `COMMENT "${shortName}" FOR A FREE DEMO`,
          zoomMode: 'punch_in',
          narration: `Comment ${lang.short} for a free demo at Dreamz Language Academy. Call 8 5 1 9, 0 0 0, 0 8 6, or visit dreamzpower.com.`
        }
      ]
    };
  }

  // Punchy 7-beat 16:9 widescreen YouTube Long-Form reel (~45–60s high-retention cut!)
  return {
    format: 'long',
    width: 1920,
    height: 1080,
    title: `${topic || `${shortName} Reality Check`} | DREAMZ Language Academy`,
    scenes: [
      {
        layout: 'shock_hook',
        theme: '#09060a',
        accent: '#facc15',
        secondary: '#ef4444',
        watermark: shortName,
        badge: `${shortName} MASTERCLASS`,
        headline: topic || `Why most ${lang.short} students stay stuck`,
        hi: lang.short,
        zoomMode: 'punch_in',
        narration: `Let's be honest for sixty seconds. ${topic || `Most ${lang.short} students stay stuck for one simple reason.`}`
      },
      {
        layout: 'strike_out',
        theme: '#120709',
        accent: '#ef4444',
        secondary: '#f97316',
        watermark: 'TRAP',
        badge: 'THE PDF ILLUSION',
        headline: 'Passive studying creates fake confidence.',
        hi: 'fake confidence.',
        sub: 'Templates collapse under live follow-up questions.',
        zoomMode: 'drift_in',
        narration: `Watching hours of tips and hoarding fifty PDFs feels productive, yet memorized templates collapse the moment someone actually talks back.`
      },
      {
        layout: 'split_snap',
        theme: '#06110d',
        accent: '#22c55e',
        secondary: '#ef4444',
        watermark: 'VS',
        badge: 'OLD WAY VS DREAMZ WAY',
        bad: 'MEMORIZING SCRIPTS',
        good: 'DAILY LIVE OUTPUT',
        headline: 'Competence beats comfort.',
        hi: 'Competence',
        zoomMode: 'punch_in',
        narration: `At Dreamz Language Academy, we ditch passive lectures and train real spoken output under realistic exam pressure.`
      },
      {
        layout: 'step_flash',
        theme: '#070d19',
        accent: '#facc15',
        secondary: '#6366f1',
        watermark: '01',
        badge: 'STEP 01 • DAILY DRILL',
        headline: '20 minutes of mic-on speaking every day.',
        hi: 'mic-on speaking',
        graphic: 'wave',
        zoomMode: 'drift_in',
        narration: `Step one: twenty focused minutes of speaking out loud every single day, with direct error logs.`
      },
      {
        layout: 'bar_rise',
        theme: '#061214',
        accent: '#22c55e',
        secondary: '#06b6d4',
        watermark: targetScore,
        badge: 'STEP 02 • TIMED MOCKS',
        headline: `Measurable jump: ${startScore} → ${targetScore}.`,
        hi: targetScore,
        bars: [
          { label: 'WEEK 1', val: 35, score: startScore },
          { label: 'WEEK 4', val: 60, score: lang.id === 'ielts' ? '6.5' : lang.id === 'pte' ? '65' : 'A2' },
          { label: 'WEEK 8', val: 82, score: lang.id === 'ielts' ? '7.5' : lang.id === 'pte' ? '73' : 'B1' },
          { label: 'TARGET', val: 98, score: targetScore }
        ],
        zoomMode: 'punch_out',
        narration: `Step two: weekly timed mock exams so exam nerves turn into repeatable, confident performance.`
      },
      {
        layout: 'world_arc',
        theme: '#07091a',
        accent: '#38bdf8',
        secondary: '#22c55e',
        watermark: 'LIVE',
        badge: 'HYBRID CAMPUS + ONLINE',
        headline: 'Model Town, Rohtak & Live Online India.',
        hi: 'Live Online',
        zoomMode: 'drift_out',
        narration: `Join our offline campus near Power House Chowk in Model Town Rohtak, or learn live online from anywhere in India.`
      },
      {
        layout: 'logo_cta',
        theme: '#050814',
        accent: '#22c55e',
        secondary: '#facc15',
        watermark: 'GO',
        badge: 'FREE DEMO & ASSESSMENT',
        headline: 'DREAMZ Language Academy',
        sub: 'Dhouchak Complex, Model Town, Rohtak  •  8519000086  |  8708303603',
        cta: 'BOOK NOW AT DREAMZPOWER.COM',
        zoomMode: 'punch_in',
        narration: `Book your free demo class today at Dreamz Language Academy. Call 8 5 1 9, 0 0 0, 0 8 6, or visit dreamzpower.com.`
      }
    ]
  };
}

function renderBrandBadge(logoUri, size = 56) {
  if (logoUri) {
    return `<img src="${logoUri}" alt="DREAMZ" class="logo-img" style="height:${size}px;max-width:${size * 2.2}px;object-fit:contain;border-radius:12px" />`;
  }
  return `<div class="logo-mono" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.52)}px">D</div>`;
}

function renderCenterVisual(scene, isShort, logoUri) {
  const accent = scene.accent || '#facc15';
  const secondary = scene.secondary || '#ef4444';

  if (scene.layout === 'strike_out') {
    return `
      <div class="big-badge" style="background:${accent}">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="strike-card">
        <div class="strike-word">50 PDFs</div>
        <svg viewBox="0 0 360 120" class="slash-svg"><line x1="15" y1="100" x2="345" y2="20" stroke="${accent}" stroke-width="18" stroke-linecap="round"/><line x1="30" y1="20" x2="330" y2="100" stroke="${accent}" stroke-width="14" stroke-linecap="round" opacity="0.85"/></svg>
      </div>
      <div class="sub-clean">${escHtml(scene.sub || '')}</div>`;
  }

  if (scene.layout === 'ring_stat') {
    return `
      <div class="ring-wrap">
        <svg viewBox="0 0 340 340" width="${isShort ? 430 : 300}" height="${isShort ? 430 : 300}">
          <circle cx="170" cy="170" r="140" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="26"/>
          <circle cx="170" cy="170" r="140" fill="none" stroke="${accent}" stroke-width="26" stroke-dasharray="620 880" stroke-linecap="round" transform="rotate(-90 170 170)"/>
          <circle cx="170" cy="170" r="108" fill="rgba(56,189,248,0.08)" stroke="${secondary}" stroke-width="3" stroke-dasharray="10 12"/>
          <text x="170" y="168" text-anchor="middle" fill="#fff" font-size="60" font-weight="900" font-family="sans-serif">${escHtml(scene.statBig)}</text>
          <text x="170" y="206" text-anchor="middle" fill="${accent}" font-size="13" font-weight="800" letter-spacing="1.5" font-family="sans-serif">${escHtml(scene.statLabel)}</text>
        </svg>
      </div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>`;
  }

  if (scene.layout === 'split_snap') {
    return `
      <div class="big-badge" style="background:${accent};color:#050811">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="split-row ${isShort ? 'split-col' : ''}">
        <div class="split-card bad">
          <div class="s-icon">✕</div>
          <div class="s-text">${escHtml(scene.bad)}</div>
        </div>
        <div class="bolt">⚡</div>
        <div class="split-card good">
          <div class="s-icon">✓</div>
          <div class="s-text">${escHtml(scene.good)}</div>
        </div>
      </div>`;
  }

  if (scene.layout === 'step_flash') {
    const gfx = scene.graphic === 'wave'
      ? `<svg viewBox="0 0 700 130" width="100%" height="${isShort ? 150 : 120}">${[24,52,96,42,118,86,126,64,104,48,112,72,38,94,58,28].map((h, i) => `<rect x="${i*42+18}" y="${(130-h)/2}" width="22" height="${h}" rx="11" fill="${i%2===0 ? accent : secondary}"/>`).join('')}</svg>`
      : `<svg viewBox="0 0 260 220" width="${isShort ? 300 : 210}" height="${isShort ? 250 : 180}"><circle cx="130" cy="110" r="88" fill="none" stroke="${secondary}" stroke-width="10" opacity="0.4"/><circle cx="130" cy="110" r="56" fill="none" stroke="${accent}" stroke-width="14"/><circle cx="130" cy="110" r="22" fill="${accent}"/><path d="M130 110 L218 28" stroke="#fff" stroke-width="10" stroke-linecap="round"/></svg>`;
    return `
      <div class="big-badge" style="background:${accent};color:#050811">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="gfx-card">${gfx}</div>`;
  }

  if (scene.layout === 'bar_rise') {
    const barsHtml = (scene.bars || []).map((b, i) => `
      <div class="bar-col">
        <div class="bar-score" style="color:${i === 3 ? '#6ee7b7' : '#e2e8f0'}">${escHtml(b.score)}</div>
        <div class="bar-track"><div class="bar-fill" style="height:${b.val}%;background:linear-gradient(180deg,${i===3 ? accent : '#6366f1'},${secondary})"></div></div>
        <div class="bar-lbl">${escHtml(b.label)}</div>
      </div>`).join('');
    return `
      <div class="big-badge" style="background:${accent};color:#050811">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="bars-box">${barsHtml}</div>`;
  }

  if (scene.layout === 'world_arc') {
    return `
      <div class="big-badge" style="background:${accent};color:#050811">${escHtml(scene.badge)}</div>
      <div class="mega-head">${highlightLine(scene.headline, scene.hi, accent)}</div>
      <div class="gfx-card">
        <svg viewBox="0 0 920 280" width="100%" height="${isShort ? 280 : 240}">
          <path d="M110 220 Q460 -30 820 120" fill="none" stroke="${accent}" stroke-width="8" stroke-dasharray="18 12"/>
          <path d="M110 220 Q360 70 610 95" fill="none" stroke="${secondary}" stroke-width="6" opacity="0.85"/>
          <circle cx="110" cy="220" r="28" fill="${accent}" opacity="0.28"/><circle cx="110" cy="220" r="14" fill="#fff"/>
          <text x="110" y="268" text-anchor="middle" fill="#fff" font-size="24" font-weight="900" font-family="sans-serif">ROHTAK</text>
          <circle cx="610" cy="95" r="12" fill="${secondary}"/>
          <text x="610" y="60" text-anchor="middle" fill="#cbd5e1" font-size="22" font-weight="800" font-family="sans-serif">UK • GERMANY • CANADA</text>
          <circle cx="820" cy="120" r="16" fill="${accent}"/>
          <text x="820" y="170" text-anchor="middle" fill="#6ee7b7" font-size="24" font-weight="900" font-family="sans-serif">GLOBAL</text>
        </svg>
      </div>`;
  }

  if (scene.layout === 'logo_cta') {
    return `
      <div class="cta-logo-wrap">${renderBrandBadge(logoUri, isShort ? 150 : 120)}</div>
      <div class="big-badge" style="background:${secondary};color:#050811;align-self:center">${escHtml(scene.badge)}</div>
      <div class="mega-head" style="text-align:center">${escHtml(scene.headline)}</div>
      <div class="cta-btn">${escHtml(scene.cta)}</div>
      <div class="sub-clean" style="text-align:center">${escHtml(scene.sub)}</div>`;
  }

  // Default: shock_hook
  return `
    <div class="big-badge" style="background:${secondary}">${escHtml(scene.badge)}</div>
    <div class="mega-head shock">${highlightLine(scene.headline, scene.hi, accent)}</div>
    <div class="pulse-line" style="background:linear-gradient(90deg,${accent},${secondary})"></div>`;
}

function renderReelHtml(scene, idx, total, format, logoUri) {
  const isShort = format === 'short';
  const progress = Math.round(((idx + 1) / total) * 100);
  const accent = scene.accent || '#facc15';
  const secondary = scene.secondary || '#ef4444';
  const bg = scene.theme || '#070912';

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
    background:
      radial-gradient(circle at ${idx % 2 === 0 ? '20% 22%' : '82% 24%'}, ${accent}52, transparent 40%),
      radial-gradient(circle at ${idx % 2 === 0 ? '82% 78%' : '18% 76%'}, ${secondary}44, transparent 44%),
      ${bg};
    color: #fff;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: ${isShort ? '68px 66px 78px' : '50px 92px 50px'};
  }
  .grain {
    position: absolute; inset: 0; pointer-events: none;
    background-image:
      linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px);
    background-size: 72px 72px;
    mask-image: radial-gradient(circle at center, black 20%, transparent 88%);
  }
  .vignette {
    position: absolute; inset: 0; pointer-events: none;
    box-shadow: inset 0 0 220px rgba(0,0,0,0.85);
  }
  .watermark {
    position: absolute;
    ${isShort ? 'top: 50%; left: 50%; transform: translate(-50%,-50%) rotate(-10deg); font-size: 460px;' : 'top: 50%; right: -40px; transform: translateY(-50%) rotate(-8deg); font-size: 420px;'}
    font-weight: 900; letter-spacing: -0.05em;
    color: rgba(255,255,255,0.045); pointer-events: none; white-space: nowrap;
  }
  .top, .center, .bottom { position: relative; z-index: 2; }
  .top { display: flex; justify-content: space-between; align-items: center; }
  .brand-row { display: flex; align-items: center; gap: 16px; }
  .logo-mono {
    border-radius: 16px;
    background: linear-gradient(135deg, #6366f1, #a855f7);
    display: flex; align-items: center; justify-content: center;
    font-weight: 900; color: #fff;
    box-shadow: 0 10px 30px rgba(99,102,241,0.6);
  }
  .brand-txt { font-size: ${isShort ? 28 : 24}px; font-weight: 900; letter-spacing: 0.08em; }
  .top-pill {
    background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2);
    padding: 10px 22px; border-radius: 999px; font-size: ${isShort ? 22 : 18}px; font-weight: 800;
  }
  .center {
    display: flex; flex-direction: column;
    gap: ${isShort ? 40 : 26}px;
    margin: auto 0;
  }
  .big-badge {
    align-self: flex-start;
    padding: 12px 28px; border-radius: 14px;
    font-size: ${isShort ? 28 : 22}px; font-weight: 900; letter-spacing: 0.12em;
    box-shadow: 0 12px 35px rgba(0,0,0,0.35);
    transform: rotate(-1.5deg);
  }
  .mega-head {
    font-size: ${isShort ? 104 : 84}px; font-weight: 900; line-height: 1.02; letter-spacing: -0.035em;
    text-shadow: 0 14px 40px rgba(0,0,0,0.55);
  }
  .mega-head.shock { font-size: ${isShort ? 114 : 92}px; }
  .hi {
    display: inline-block; padding: 0 16px 6px; border-radius: 14px;
    transform: rotate(-1deg); box-shadow: 0 12px 30px rgba(0,0,0,0.3);
  }
  .sub-clean { font-size: ${isShort ? 34 : 26}px; font-weight: 700; color: #cbd5e1; }
  .pulse-line { height: 14px; width: 42%; border-radius: 999px; box-shadow: 0 0 36px ${accent}; }
  .strike-card {
    position: relative; align-self: flex-start;
    background: rgba(127,29,29,0.28); border: 2px solid ${accent};
    border-radius: 28px; padding: 36px 64px;
  }
  .strike-word { font-size: ${isShort ? 108 : 88}px; font-weight: 900; letter-spacing: -0.03em; opacity: 0.65; }
  .slash-svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .ring-wrap { display: flex; justify-content: center; }
  .split-row { display: flex; align-items: center; gap: 22px; }
  .split-col { flex-direction: column; align-items: stretch; }
  .split-card {
    flex: 1; display: flex; align-items: center; gap: 22px;
    padding: ${isShort ? '42px 36px' : '34px 36px'}; border-radius: 26px;
    font-size: ${isShort ? 44 : 36}px; font-weight: 900;
  }
  .split-card.bad { background: rgba(127,29,29,0.42); border: 2px solid rgba(239,68,68,0.7); }
  .split-card.good { background: rgba(6,78,59,0.52); border: 2px solid rgba(34,197,94,0.85); box-shadow: 0 18px 48px rgba(34,197,94,0.25); }
  .s-icon { font-size: 52px; }
  .bolt { text-align: center; font-size: 58px; }
  .gfx-card {
    background: rgba(15,23,42,0.58); border: 1.5px solid rgba(255,255,255,0.16);
    border-radius: 28px; padding: 32px; display: flex; justify-content: center;
  }
  .bars-box {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 22px; align-items: end;
    height: ${isShort ? 460 : 300}px; background: rgba(15,23,42,0.58);
    border: 1.5px solid rgba(255,255,255,0.16); border-radius: 28px; padding: 34px 28px;
  }
  .bar-col { display: flex; flex-direction: column; align-items: center; gap: 12px; height: 100%; justify-content: flex-end; }
  .bar-track { width: 100%; flex: 1; display: flex; align-items: flex-end; background: rgba(255,255,255,0.06); border-radius: 16px; overflow: hidden; }
  .bar-fill { width: 100%; border-radius: 16px; }
  .bar-score { font-size: ${isShort ? 40 : 32}px; font-weight: 900; }
  .bar-lbl { font-size: ${isShort ? 24 : 18}px; color: #94a3b8; font-weight: 800; }
  .cta-logo-wrap { display: flex; justify-content: center; margin-bottom: 10px; }
  .cta-btn {
    align-self: center; background: linear-gradient(90deg, ${accent}, ${secondary});
    color: #050811; padding: ${isShort ? '28px 46px' : '22px 46px'}; border-radius: 999px;
    font-size: ${isShort ? 38 : 30}px; font-weight: 900; letter-spacing: 0.04em;
    box-shadow: 0 16px 46px ${accent}66;
  }
  .bottom { display: flex; flex-direction: column; gap: 16px; }
  .prog-track { height: 10px; width: 100%; background: rgba(255,255,255,0.14); border-radius: 999px; overflow: hidden; }
  .prog-fill { height: 100%; width: ${progress}%; background: linear-gradient(90deg, ${accent}, ${secondary}); }
  .foot { display: flex; justify-content: space-between; font-size: ${isShort ? 24 : 20}px; color: #cbd5e1; font-weight: 700; }
</style>
</head>
<body>
  <div class="grain"></div>
  <div class="vignette"></div>
  <div class="watermark">${escHtml(scene.watermark || '')}</div>

  <div class="top">
    <div class="brand-row">
      ${renderBrandBadge(logoUri, isShort ? 58 : 48)}
      <span class="brand-txt">DREAMZ</span>
    </div>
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
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--window-size=${width},${height}`,
    `--screenshot=${pngPath}`,
    `file://${htmlPath}`
  ]);
}

async function synthesizeVoice(text, rawAudioPath, m4aPath, voice = DEFAULT_VOICE) {
  let usedVoice = voice;
  let audioOk = false;

  if (fs.existsSync(EDGE_TTS_BIN)) {
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        await execFileAsync(EDGE_TTS_BIN, [
          '--voice', voice,
          '--rate=+11%',
          '--pitch=+0Hz',
          '--text', text,
          '--write-media', rawAudioPath
        ]);
        if (fs.existsSync(rawAudioPath) && fs.statSync(rawAudioPath).size > 1500) {
          audioOk = true;
          break;
        }
      } catch (err) {
        console.warn(`[video-studio] edge-tts attempt ${attempt}/4:`, err.message.slice(0, 120));
        await new Promise((r) => setTimeout(r, 1200 * attempt));
      }
    }
  }

  if (!audioOk) {
    usedVoice = 'macOS-Samantha';
    await execFileAsync('/usr/bin/say', ['-v', 'Samantha', '-r', '185', '-o', `${rawAudioPath}.aiff`, text]);
    rawAudioPath = `${rawAudioPath}.aiff`;
  }

  await execFileAsync('ffmpeg', [
    '-y',
    '-i', rawAudioPath,
    '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9',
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
  return { duration: Math.max(1.8, Number.parseFloat(stdout.trim()) + 0.12), usedVoice };
}

async function createReelBeatTrack(durationSec, cutTimes, outPath) {
  // Original 124 BPM punchy modern electronic beat + subtle sub-bass pulse + airy transition whooshes!
  const dur = Math.max(6, Math.ceil(durationSec + 1));
  const beatExpr = `0.30*sin(2*PI*(55+110*exp(-18*mod(t,0.4838)))*t)*exp(-10*mod(t,0.4838))+0.08*sin(2*PI*110*t)*(0.5+0.5*sin(2*PI*1.033*t))+0.05*(random(0)-0.5)*exp(-40*mod(t+0.2419,0.4838))`;
  const fadeOut = Math.max(0.5, dur - 1.4);
  await execFileAsync('ffmpeg', [
    '-y',
    '-f', 'lavfi',
    '-i', `aevalsrc='${beatExpr}':s=44100:d=${dur}`,
    '-af', `lowpass=f=2400,highpass=f=42,afade=t=in:st=0:d=0.4,afade=t=out:st=${fadeOut.toFixed(2)}:d=1.2,volume=0.22`,
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '44100',
    '-ac', '2',
    outPath
  ]);
}

function getZoomExpr(mode, frames) {
  if (mode === 'punch_in') return `min(1.0+0.12*(on/${Math.max(1, frames)}),1.12)`;
  if (mode === 'punch_out') return `max(1.12-0.11*(on/${Math.max(1, frames)}),1.01)`;
  if (mode === 'drift_out') return `max(1.08-0.07*(on/${Math.max(1, frames)}),1.01)`;
  return `min(1.0+0.07*(on/${Math.max(1, frames)}),1.07)`;
}

export async function renderVideoFromStoryboard({ storyboard, academy, outDir, filenameBase, voice = DEFAULT_VOICE }) {
  fs.mkdirSync(outDir, { recursive: true });
  const workDir = path.join(outDir, `_work_${filenameBase}`);
  fs.mkdirSync(workDir, { recursive: true });

  const logoUri = loadLogoDataUri();
  if (logoUri) console.log('   ✓ Using real DREAMZ logo asset!');

  const segPaths = [];
  const segDurations = [];
  let usedVoice = voice;
  const xfadeDur = 0.24; // Ultra-snappy TikTok / Reel cut speed!

  for (let i = 0; i < storyboard.scenes.length; i++) {
    const scene = storyboard.scenes[i];
    const htmlPath = path.join(workDir, `beat_${i}.html`);
    const pngPath = path.join(workDir, `beat_${i}.png`);
    const mp3Path = path.join(workDir, `beat_${i}.mp3`);
    const m4aPath = path.join(workDir, `beat_${i}.m4a`);
    const segPath = path.join(workDir, `seg_${i}.mp4`);

    fs.writeFileSync(htmlPath, renderReelHtml(scene, i, storyboard.scenes.length, storyboard.format, logoUri), 'utf-8');
    await renderHtmlToPng(htmlPath, pngPath, storyboard.width, storyboard.height);
    const vOut = await synthesizeVoice(scene.narration, mp3Path, m4aPath, voice);
    usedVoice = vOut.usedVoice;

    const frames = Math.ceil(vOut.duration * 30);
    const zExpr = getZoomExpr(scene.zoomMode, frames);
    const vf = `scale=${storyboard.width * 2}:${storyboard.height * 2},zoompan=z='${zExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${storyboard.width}x${storyboard.height}:fps=30,format=yuv420p`;

    await execFileAsync('ffmpeg', [
      '-y',
      '-loop', '1',
      '-i', pngPath,
      '-i', m4aPath,
      '-vf', vf,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '20',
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

  // Chain snappy Reel xfade transitions + acrossfade audio
  const joinedPath = path.join(workDir, 'joined.mp4');
  let offset = segDurations[0] - xfadeDur;
  const cutTimes = [];
  const inputs = segPaths.flatMap((p) => ['-i', p]);
  const vFilters = [];
  const aFilters = [];

  for (let i = 1; i < segPaths.length; i++) {
    cutTimes.push(offset);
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
    '-y',
    ...inputs,
    '-filter_complex', `${vFilters.join(';')};${aFilters.join(';')}`,
    '-map', '[vout]',
    '-map', '[aout]',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-preset', 'fast',
    '-crf', '20',
    '-c:a', 'aac',
    '-b:a', '160k',
    joinedPath
  ]);

  const totalDur = segDurations.reduce((a, b) => a + b, 0) - xfadeDur * (segPaths.length - 1);
  const bgmPath = path.join(workDir, 'beat.m4a');
  await createReelBeatTrack(totalDur, cutTimes, bgmPath);

  const finalPath = path.join(outDir, `${filenameBase}.mp4`);
  await execFileAsync('ffmpeg', [
    '-y',
    '-i', joinedPath,
    '-i', bgmPath,
    '-filter_complex', '[0:a]volume=1.08[va];[1:a]volume=0.22[ba];[va][ba]amix=inputs=2:duration=first:dropout_transition=1[aout]',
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
    voice: usedVoice,
    hasLogo: Boolean(logoUri)
  };
}
