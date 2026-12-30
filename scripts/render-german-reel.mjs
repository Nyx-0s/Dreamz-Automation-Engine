import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');
const ASSETS_DIR = path.join(PROJECT_ROOT, 'assets');
const BROLL_DIR = path.join(ASSETS_DIR, 'broll');
const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PY_BIN = path.join(PROJECT_ROOT, '.venv', 'bin', 'python');
const TTS_SCRIPT = path.join(PROJECT_ROOT, 'scripts', 'tts-words.py');

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const VOICE = process.argv.find((a) => a.startsWith('--voice='))?.slice(8) || 'en-US-AndrewMultilingualNeural';

// NO phone numbers spoken out loud — displayed cleanly on screen with full address!
const SCRIPT_TEXT = [
  'Germany has zero euro tuition fees. So why do ninety percent of smart students still miss out?',
  'Not your grades. Not your bank balance. One single skill decides everything.',
  'You do not need forty lakh rupees in tuition debt to study abroad.',
  'The real key is German.',
  'Public universities, paid Ausbildung training, real global income, and celebrating a life in Europe.',
  'Random app streaks will not pass a live Goethe speaking exam.',
  'You need a real ladder. A1 foundations, A2 rhythm, B1 confidence, and B2 career readiness.',
  'Say this out loud right now. Ich bin bereit. I am ready.',
  'Join Dreamz Language Academy in Model Town, Rohtak, or live online from anywhere in India.',
  'Comment German below for a free A1 demo class, or visit dreamzpower.com.'
].join(' ');

function b64File(filePath, mime) {
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

function findWordTime(words, needle, fallbackSec, occurrence = 0) {
  const low = needle.toLowerCase();
  let seen = 0;
  for (const w of words) {
    const clean = (w.word || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (clean === low || clean.includes(low)) {
      if (seen === occurrence) return w.start;
      seen++;
    }
  }
  return fallbackSec;
}

// Build a seamless 1080x1920@30fps moving B-roll base track mixing REAL HD videos + German editorial photos!
async function buildBrollBaseVideo(scenes, workDir, outMp4) {
  const segPaths = [];
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const dur = Math.max(0.6, s.end - s.start);
    const seg = path.join(workDir, `broll_${i}.mp4`);

    if (s.videoFile && fs.existsSync(path.join(BROLL_DIR, s.videoFile))) {
      const src = path.join(BROLL_DIR, s.videoFile);
      await execFileAsync('ffmpeg', [
        '-y', '-stream_loop', '-1', '-i', src,
        '-t', dur.toFixed(3),
        '-vf', `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},fps=${FPS},eq=contrast=1.08:saturation=1.18:brightness=-0.12,format=yuv420p`,
        '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', seg
      ]);
    } else {
      const img = path.join(ASSETS_DIR, s.photoFile || 'german-bg-1-berlin.jpg');
      // Subtle crisp photo hold (NO zoom crop!)
      await execFileAsync('ffmpeg', [
        '-y', '-loop', '1', '-i', img,
        '-t', dur.toFixed(3),
        '-vf', `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},fps=${FPS},eq=contrast=1.06:saturation=1.15:brightness=-0.08,format=yuv420p`,
        '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', seg
      ]);
    }
    segPaths.push(seg);
  }

  const listPath = path.join(workDir, 'broll_list.txt');
  fs.writeFileSync(listPath, segPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'), 'utf-8');
  await execFileAsync('ffmpeg', [
    '-y', '-f', 'concat', '-safe', '0', '-i', listPath,
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p', outMp4
  ]);
}

function buildOverlayHtml({ totalDur, words, scenes, logoUri }) {
  const scenesJson = JSON.stringify(scenes);
  const wordsJson = JSON.stringify(words);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden;
    background: transparent !important; color: #fff;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Arial Black", Helvetica, Arial, sans-serif;
  }
  #stage { position: relative; width: 100%; height: 100%; overflow: hidden; background: transparent; }
  .scrim {
    position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(180deg, rgba(4,6,12,0.82) 0%, rgba(4,6,12,0.28) 42%, rgba(4,6,12,0.26) 66%, rgba(4,6,12,0.88) 100%);
  }
  .leak {
    position: absolute; inset: 0; pointer-events: none;
    background: radial-gradient(circle at 12% 18%, rgba(250,204,21,0.22), transparent 38%),
                radial-gradient(circle at 88% 82%, rgba(220,38,38,0.24), transparent 40%);
  }
  #fx-canvas { position: absolute; inset: 0; pointer-events: none; z-index: 6; }
  .flash { position: absolute; inset: 0; background: #fff; pointer-events: none; z-index: 40; opacity: 0; }
  .flag-bar {
    position: absolute; top: 0; left: 0; height: 12px; width: 100%; z-index: 30;
    display: grid; grid-template-columns: 1fr 1fr 1fr; transform-origin: left center;
  }
  .header {
    position: absolute; top: 38px; left: 48px; right: 48px; z-index: 25;
    display: flex; justify-content: space-between; align-items: center; gap: 20px;
  }
  /* MUCH BIGGER, unmistakable top-left transparent DREAMZ logo! */
  .brand-logo {
    height: 112px; width: auto; max-width: 560px; object-fit: contain;
    filter: drop-shadow(0 8px 26px rgba(0,0,0,0.92));
  }
  .handle-pill {
    background: rgba(5,7,14,0.72); border: 1.5px solid rgba(255,255,255,0.28);
    padding: 10px 20px; border-radius: 999px; font-size: 19px; font-weight: 800; white-space: nowrap;
  }
  .scene-layer {
    position: absolute; inset: 0; z-index: 15;
    padding: 198px 60px 340px;
    display: flex; flex-direction: column; justify-content: flex-start;
  }
  .badge {
    align-self: flex-start; padding: 11px 26px; border-radius: 12px;
    font-size: 24px; font-weight: 900; letter-spacing: 0.12em;
    background: #dc2626; color: #fff; box-shadow: 0 10px 30px rgba(0,0,0,0.6);
  }
  .hero {
    font-size: 94px; font-weight: 900; line-height: 1.03; letter-spacing: -0.035em;
    text-shadow: 0 12px 36px rgba(0,0,0,0.92); margin-top: 24px;
  }
  .hero-xl { font-size: 132px; color: #facc15; line-height: 0.98; }
  .hi {
    display: inline-block; background: #facc15; color: #050811;
    padding: 2px 18px 8px; border-radius: 16px;
    box-shadow: 0 12px 32px rgba(250,204,21,0.38);
  }
  .hi-red { background: #dc2626; color: #fff; }
  .hi-green { background: #22c55e; color: #050811; }
  .sub { font-size: 32px; font-weight: 800; color: #f1f5f9; margin-top: 18px; text-shadow: 0 4px 18px rgba(0,0,0,0.95); }
  .card {
    background: rgba(5,8,16,0.78);
    border: 2px solid rgba(255,255,255,0.24); border-radius: 26px;
    padding: 24px 30px; display: flex; align-items: center; gap: 22px;
    box-shadow: 0 20px 50px rgba(0,0,0,0.65);
  }
  .card-bad { background: rgba(75,12,18,0.84); border-color: rgba(239,68,68,0.9); }
  .card-good { background: rgba(6,58,42,0.88); border-color: rgba(34,197,94,0.95); }
  .big-stat {
    font-size: 168px; font-weight: 900; color: #ef4444; line-height: 1;
    text-shadow: 0 0 50px rgba(239,68,68,0.6), 0 10px 26px rgba(0,0,0,0.9);
  }
  .bars {
    margin-top: 38px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px;
    height: 450px; align-items: end;
    background: rgba(5,8,16,0.80); border: 2px solid rgba(255,255,255,0.22);
    border-radius: 28px; padding: 30px 26px;
  }
  .bar-col { display: flex; flex-direction: column; align-items: center; gap: 10px; height: 100%; justify-content: flex-end; }
  .bar-track { width: 100%; flex: 1; display: flex; align-items: flex-end; background: rgba(255,255,255,0.1); border-radius: 14px; overflow: hidden; }
  .bar-fill { width: 100%; border-radius: 14px; }
  .bar-lbl { font-size: 22px; font-weight: 800; color: #cbd5e1; }
  .bar-val { font-size: 40px; font-weight: 900; }
  .phrase-box {
    margin-top: 34px; background: rgba(5,8,16,0.84); border: 3px solid #facc15;
    border-radius: 30px; padding: 36px 30px; text-align: center;
  }
  .phrase-de { font-size: 74px; font-weight: 900; color: #facc15; }
  .phrase-en { font-size: 32px; font-weight: 700; color: #f1f5f9; margin-top: 10px; }
  .cta-wrap {
    margin-top: 30px; display: flex; flex-direction: column; align-items: center; gap: 22px;
    background: rgba(5,8,16,0.84);
    border: 2px solid rgba(255,255,255,0.28); border-radius: 36px; padding: 48px 36px;
    position: relative; overflow: hidden;
    box-shadow: 0 28px 80px rgba(0,0,0,0.75);
  }
  .cta-logo { width: 94%; max-height: 230px; object-fit: contain; filter: drop-shadow(0 12px 28px rgba(0,0,0,0.8)); }
  .shine {
    position: absolute; top: -40%; left: -60%; width: 45%; height: 180%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent);
    transform: rotate(22deg); pointer-events: none;
  }
  .cta-btn {
    background: linear-gradient(90deg, #dc2626, #facc15); color: #050811;
    padding: 24px 44px; border-radius: 999px; font-size: 36px; font-weight: 900;
    letter-spacing: 0.04em; box-shadow: 0 14px 44px rgba(250,204,21,0.45);
  }
  .contact-grid {
    width: 100%; display: flex; flex-direction: column; gap: 12px; margin-top: 6px;
    background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.18);
    border-radius: 20px; padding: 20px 24px; text-align: center;
  }
  .phones-line { font-size: 34px; font-weight: 900; color: #facc15; letter-spacing: 0.02em; }
  .addr-line { font-size: 24px; font-weight: 700; color: #f1f5f9; line-height: 1.38; }
  .web-line { font-size: 26px; font-weight: 800; color: #6ee7b7; }
  .captions {
    position: absolute; left: 44px; right: 44px; bottom: 130px; z-index: 35;
    display: flex; flex-wrap: wrap; justify-content: center; gap: 14px 20px;
    min-height: 140px; align-items: center;
  }
  .cap-word {
    font-size: 54px; font-weight: 900; text-transform: uppercase; letter-spacing: -0.015em;
    color: #fff; text-shadow: 0 6px 0 rgba(0,0,0,0.94), 0 10px 28px rgba(0,0,0,0.95);
    display: inline-block; transform-origin: center center;
  }
  .cap-word.active {
    color: #050811; background: #facc15; padding: 2px 16px 6px; margin: 0 10px; border-radius: 14px;
    text-shadow: none; box-shadow: 0 10px 30px rgba(250,204,21,0.58);
  }
  .progress-wrap {
    position: absolute; left: 52px; right: 52px; bottom: 72px; z-index: 35;
    height: 9px; border-radius: 999px; background: rgba(255,255,255,0.22); overflow: hidden;
  }
  .progress-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #dc2626, #facc15); }
  .footer {
    position: absolute; left: 52px; right: 52px; bottom: 30px; z-index: 35;
    display: flex; justify-content: space-between; font-size: 21px; font-weight: 800;
    color: rgba(241,245,249,0.95); text-shadow: 0 2px 10px rgba(0,0,0,0.95);
  }
</style>
</head>
<body>
<div id="stage">
  <div class="scrim"></div>
  <div id="leak" class="leak"></div>
  <canvas id="fx-canvas" width="${WIDTH}" height="${HEIGHT}"></canvas>
  <div class="flag-bar" id="flag-bar">
    <div style="background:#0a0a0a"></div><div style="background:#dd0000"></div><div style="background:#ffce00"></div>
  </div>
  <div class="header">
    <img src="${logoUri}" alt="DREAMZ Language Academy" class="brand-logo" />
    <div class="handle-pill">@DreamzLanguageAcademy</div>
  </div>
  <div id="scene-host" class="scene-layer"></div>
  <div id="captions" class="captions"></div>
  <div class="progress-wrap"><div id="prog-fill" class="progress-fill"></div></div>
  <div class="footer">
    <span>MODEL TOWN, ROHTAK • LIVE ONLINE</span>
    <span>www.dreamzpower.com</span>
  </div>
  <div id="flash" class="flash"></div>
</div>

<script>
const TOTAL = ${totalDur};
const SCENES = ${scenesJson};
const WORDS = ${wordsJson};
const LOGO_URI = ${JSON.stringify(logoUri)};

const PARTICLES = Array.from({ length: 44 }, (_, i) => ({
  x: ((i * 97.3) % 100) / 100 * ${WIDTH},
  y: ((i * 61.7) % 100) / 100 * ${HEIGHT},
  r: 3 + (i % 5) * 2.5,
  vy: 30 + (i % 7) * 14,
  vx: ((i % 2 === 0 ? 1 : -1) * (8 + (i % 4) * 5)),
  col: i % 3 === 0 ? 'rgba(250,204,21,' : i % 3 === 1 ? 'rgba(220,38,38,' : 'rgba(255,255,255,',
  a: 0.16 + (i % 4) * 0.10
}));

const CHUNKS = [];
for (let i = 0; i < WORDS.length; i += 3) {
  const slice = WORDS.slice(i, i + 3);
  CHUNKS.push({ start: slice[0].start, end: slice[slice.length - 1].end + 0.18, words: slice });
}

const canvas = document.getElementById('fx-canvas');
const ctx = canvas.getContext('2d');
const host = document.getElementById('scene-host');
const capEl = document.getElementById('captions');
const flashEl = document.getElementById('flash');
const progEl = document.getElementById('prog-fill');
const leakEl = document.getElementById('leak');
const flagEl = document.getElementById('flag-bar');

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
let lastSceneIdx = -1;

function drawParticles(t) {
  ctx.clearRect(0, 0, ${WIDTH}, ${HEIGHT});
  for (const p of PARTICLES) {
    const x = (p.x + p.vx * t + ${WIDTH} * 4) % ${WIDTH};
    const y = (p.y - p.vy * t + ${HEIGHT} * 8) % ${HEIGHT};
    const twinkle = 0.7 + 0.3 * Math.sin(t * 2.5 + p.x);
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.col + (p.a * twinkle).toFixed(3) + ')'; ctx.fill();
  }
}

function renderSceneMarkup(s) {
  if (s.id === 'hook') return \`
    <div class="badge" id="el-b">🇩🇪 GERMANY REALITY CHECK</div>
    <div class="hero" id="el-h1">Germany is</div>
    <div class="hero" id="el-h2" style="margin-top:8px"><span class="hi">€0 tuition.</span></div>
    <div class="sub" id="el-s">Wait — why do so many miss out?</div>\`;
  if (s.id === 'ninety') return \`
    <div class="badge" id="el-b" style="background:#facc15;color:#050811">THE HARD TRUTH</div>
    <div class="big-stat" id="el-num" style="margin-top:34px">0%</div>
    <div class="hero" id="el-h1" style="font-size:84px;margin-top:12px">miss out on <span class="hi hi-red">one thing.</span></div>\`;
  if (s.id === 'notgrades') return \`
    <div class="badge" id="el-b" style="background:#ef4444">NOT WHAT YOU THINK</div>
    <div class="card card-bad" id="el-c1" style="margin-top:42px;font-size:48px;font-weight:900"><span>✕</span><span>NOT YOUR GRADES</span></div>
    <div class="card card-bad" id="el-c2" style="margin-top:24px;font-size:48px;font-weight:900"><span>✕</span><span>NOT BANK BALANCE</span></div>
    <div class="hero" id="el-h1" style="font-size:80px;margin-top:38px"><span class="hi">1 skill</span> decides all.</div>\`;
  if (s.id === 'debt') return \`
    <div class="badge" id="el-b" style="background:#ef4444">SKIP MASSIVE DEBT</div>
    <div class="hero" id="el-h1" style="font-size:76px">You don't need</div>
    <div class="card card-bad" id="el-c1" style="margin-top:30px;position:relative;justify-content:center">
      <span style="font-size:90px;font-weight:900;color:#fca5a5">₹40,00,000</span>
      <svg viewBox="0 0 600 140" style="position:absolute;inset:0;width:100%;height:100%">
        <line id="el-slash" x1="20" y1="120" x2="580" y2="20" stroke="#facc15" stroke-width="22" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600"/>
      </svg>
    </div>
    <div class="hero" id="el-h2" style="font-size:72px;margin-top:30px">to study in <span class="hi hi-green">Europe.</span></div>\`;
  if (s.id === 'deutsch') return \`
    <div class="badge" id="el-b" style="background:#dc2626">THE REAL KEY</div>
    <div style="display:flex;width:280px;height:20px;border-radius:999px;overflow:hidden;margin-top:26px" id="el-flag">
      <div style="flex:1;background:#0a0a0a"></div><div style="flex:1;background:#dd0000"></div><div style="flex:1;background:#ffce00"></div>
    </div>
    <div class="hero hero-xl" id="el-h1">DEUTSCH.</div>
    <div class="hero" id="el-h2" style="font-size:74px;margin-top:8px"><span class="hi">German</span> opens it.</div>\`;
  if (s.id === 'work') return \`
    <div class="badge" id="el-b" style="background:#22c55e;color:#050811">LIFE IN GERMANY</div>
    <div class="card" id="el-c1" style="margin-top:34px"><span style="font-size:52px">🎓</span><div><div style="font-size:46px;font-weight:900;color:#facc15">€0 TUITION*</div><div style="font-size:26px;color:#cbd5e1;font-weight:700">Public German Universities</div></div></div>
    <div class="card" id="el-c2" style="margin-top:20px"><span style="font-size:52px">💼</span><div><div style="font-size:46px;font-weight:900;color:#38bdf8">WORK & EARN €</div><div style="font-size:26px;color:#cbd5e1;font-weight:700">Paid Ausbildung & Tech Careers</div></div></div>\`;
  if (s.id === 'celebrate') return \`
    <div class="badge" id="el-b" style="background:#facc15;color:#050811">YOUR FUTURE IN EUROPE</div>
    <div class="hero" id="el-h1" style="font-size:90px">Earn in <span class="hi hi-green">Euros.</span></div>
    <div class="hero" id="el-h2" style="font-size:80px;margin-top:12px">Celebrate your win.</div>\`;
  if (s.id === 'apps') return \`
    <div class="badge" id="el-b" style="background:#dc2626">STOP DOING THIS</div>
    <div class="hero" id="el-h1" style="font-size:76px">Apps ≠ real <span class="hi">German.</span></div>
    <div class="card card-bad" id="el-c1" style="margin-top:36px;font-size:44px;font-weight:900"><span>✕</span><span>RANDOM APP STREAKS</span></div>
    <div style="text-align:center;font-size:54px;margin:14px 0" id="el-bolt">⚡</div>
    <div class="card card-good" id="el-c2" style="font-size:44px;font-weight:900"><span>✓</span><span>GOETHE B1 / B2 SPEAKING</span></div>\`;
  if (s.id === 'ladder') return \`
    <div class="badge" id="el-b" style="background:#facc15;color:#050811">YOUR EXACT LADDER</div>
    <div class="hero" id="el-h1" style="font-size:78px">Zero → <span class="hi hi-green">B2 Ready.</span></div>
    <div class="bars">
      <div class="bar-col"><div class="bar-val">A1</div><div class="bar-track"><div id="bar-0" class="bar-fill" style="height:0%;background:linear-gradient(180deg,#38bdf8,#0284c7)"></div></div><div class="bar-lbl">BASE</div></div>
      <div class="bar-col"><div class="bar-val">A2</div><div class="bar-track"><div id="bar-1" class="bar-fill" style="height:0%;background:linear-gradient(180deg,#6366f1,#4338ca)"></div></div><div class="bar-lbl">RHYTHM</div></div>
      <div class="bar-col"><div class="bar-val">B1</div><div class="bar-track"><div id="bar-2" class="bar-fill" style="height:0%;background:linear-gradient(180deg,#22c55e,#15803d)"></div></div><div class="bar-lbl">FLUENT</div></div>
      <div class="bar-col"><div class="bar-val" style="color:#facc15">B2</div><div class="bar-track"><div id="bar-3" class="bar-fill" style="height:0%;background:linear-gradient(180deg,#facc15,#dc2626)"></div></div><div class="bar-lbl">CAREER</div></div>
    </div>\`;
  if (s.id === 'phrase') return \`
    <div class="badge" id="el-b" style="background:#dc2626">SAY THIS OUT LOUD</div>
    <div class="phrase-box" id="el-p">
      <div class="phrase-de">„Ich bin bereit.“</div>
      <div class="phrase-en">Meaning: I am ready.</div>
      <svg viewBox="0 0 700 100" width="100%" height="106" style="margin-top:18px">
        \${Array.from({length: 18}, (_, i) => \`<rect id="wv-\${i}" x="\${i*38+12}" y="40" width="20" height="20" rx="10" fill="\${i%2===0 ? '#facc15' : '#dc2626'}"/>\`).join('')}
      </svg>
    </div>
    <div class="hero" id="el-h1" style="font-size:74px;text-align:center;margin-top:28px">Speak it <span class="hi">daily.</span></div>\`;
  if (s.id === 'global') return \`
    <div class="badge" id="el-b" style="background:#22c55e;color:#050811">ROHTAK → BERLIN</div>
    <div class="hero" id="el-h1" style="font-size:80px">Model Town, Rohtak.</div>
    <div class="hero" id="el-h2" style="font-size:80px;margin-top:8px"><span class="hi">Live Online</span> India.</div>
    <svg viewBox="0 0 920 200" width="100%" height="190" style="margin-top:34px">
      <path id="el-arc" d="M 80 165 Q 460 -20 840 90" fill="none" stroke="#facc15" stroke-width="8" stroke-linecap="round" stroke-dasharray="900" stroke-dashoffset="900"/>
      <circle cx="80" cy="165" r="14" fill="#fff"/><text x="80" y="198" text-anchor="middle" fill="#fff" font-size="24" font-weight="900">ROHTAK</text>
      <circle cx="840" cy="90" r="16" fill="#22c55e"/><text x="840" y="138" text-anchor="middle" fill="#facc15" font-size="26" font-weight="900">GERMANY</text>
    </svg>\`;
  return \`
    <div class="cta-wrap" id="el-cta">
      <div class="shine" id="el-shine"></div>
      <img src="\${LOGO_URI}" alt="DREAMZ Language Academy" class="cta-logo" />
      <div class="badge" style="background:#dc2626;align-self:center">FREE GERMAN A1 DEMO</div>
      <div class="cta-btn" id="el-btn">COMMENT "GERMAN"</div>
      <div class="contact-grid">
        <div class="phones-line">📞 +91-8519000086  |  +91-8708303603</div>
        <div class="addr-line">📍 1st & 2nd Floor, Dhouchak Complex (75-R Part B),<br/>Power House Chowk, Model Town, Rohtak, Haryana 124001</div>
        <div class="web-line">www.dreamzpower.com</div>
      </div>
    </div>\`;
}

function animateTransform(id, tx, ty, sc, op) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.opacity = clamp(op, 0, 1).toFixed(3);
  el.style.transform = \`translate(\${tx.toFixed(1)}px, \${ty.toFixed(1)}px) scale(\${sc.toFixed(3)})\`;
}

window.__seekTo = function(t) {
  progEl.style.width = ((t / TOTAL) * 100).toFixed(2) + '%';
  flagEl.style.transform = \`scaleX(\${easeOutCubic(clamp(t / 0.45, 0, 1)).toFixed(3)})\`;
  leakEl.style.transform = \`translate(\${(Math.sin(t * 0.7) * 28).toFixed(1)}px, \${(Math.cos(t * 0.5) * 18).toFixed(1)}px)\`;
  drawParticles(t);

  let idx = SCENES.length - 1;
  for (let i = 0; i < SCENES.length; i++) {
    if (t >= SCENES[i].start && t < SCENES[i].end) { idx = i; break; }
  }
  const s = SCENES[idx];
  const lt = Math.max(0, t - s.start);

  if (idx !== lastSceneIdx) {
    lastSceneIdx = idx;
    host.innerHTML = renderSceneMarkup(s);
  }
  flashEl.style.opacity = (idx > 0 && lt < 0.16) ? ((1 - lt / 0.16) * 0.65).toFixed(3) : '0';

  const p = (delay, dur = 0.36) => clamp((lt - delay) / dur, 0, 1);

  if (s.id === 'hook') {
    const b = easeOutBack(p(0, 0.28)); animateTransform('el-b', -40 * (1 - b), 0, 0.8 + 0.2 * b, p(0, 0.18));
    const h1 = easeOutBack(p(0.08, 0.34)); animateTransform('el-h1', -90 * (1 - h1), 0, 1, p(0.08, 0.2));
    const h2 = easeOutBack(p(0.22, 0.38)); animateTransform('el-h2', 0, 50 * (1 - h2), 0.78 + 0.22 * h2, p(0.22, 0.2));
    animateTransform('el-s', 0, 26 * (1 - easeOutCubic(p(0.55, 0.35))), 1, p(0.55, 0.3));
  } else if (s.id === 'ninety') {
    animateTransform('el-b', -40 * (1 - easeOutCubic(p(0, 0.25))), 0, 1, p(0, 0.2));
    const numEl = document.getElementById('el-num');
    if (numEl) numEl.textContent = Math.round(90 * easeOutCubic(p(0.05, 0.85))) + '%';
    animateTransform('el-num', 0, 0, 0.82 + 0.18 * easeOutBack(p(0.05, 0.45)), p(0.05, 0.25));
    animateTransform('el-h1', 0, 40 * (1 - easeOutCubic(p(0.35, 0.38))), 1, p(0.35, 0.25));
  } else if (s.id === 'notgrades') {
    animateTransform('el-b', -30 * (1 - easeOutCubic(p(0, 0.25))), 0, 1, p(0, 0.2));
    animateTransform('el-c1', -120 * (1 - easeOutBack(p(0.05, 0.35))), 0, 1, p(0.05, 0.22));
    animateTransform('el-c2', 120 * (1 - easeOutBack(p(0.75, 0.35))), 0, 1, p(0.75, 0.22));
    animateTransform('el-h1', 0, 50 * (1 - easeOutBack(p(1.45, 0.4))), 1, p(1.45, 0.25));
  } else if (s.id === 'debt') {
    animateTransform('el-b', 0, -24 * (1 - easeOutCubic(p(0, 0.25))), 1, p(0, 0.2));
    animateTransform('el-h1', -60 * (1 - easeOutCubic(p(0.05, 0.3))), 0, 1, p(0.05, 0.2));
    animateTransform('el-c1', 0, 0, 0.85 + 0.15 * easeOutBack(p(0.18, 0.35)), p(0.18, 0.2));
    const slash = document.getElementById('el-slash');
    if (slash) slash.style.strokeDashoffset = (600 * (1 - easeOutCubic(p(0.75, 0.38)))).toFixed(1);
    animateTransform('el-h2', 0, 36 * (1 - easeOutCubic(p(1.0, 0.35))), 1, p(1.0, 0.25));
  } else if (s.id === 'deutsch') {
    animateTransform('el-b', -40 * (1 - easeOutCubic(p(0, 0.25))), 0, 1, p(0, 0.2));
    animateTransform('el-flag', -160 * (1 - easeOutCubic(p(0.08, 0.3))), 0, 1, p(0.08, 0.2));
    const pop = easeOutBack(p(0.14, 0.42));
    animateTransform('el-h1', 0, 30 * (1 - pop), 0.72 + 0.28 * pop, p(0.14, 0.2));
    animateTransform('el-h2', 0, 40 * (1 - easeOutCubic(p(0.42, 0.32))), 1, p(0.42, 0.25));
  } else if (s.id === 'work') {
    animateTransform('el-b', 0, -20 * (1 - easeOutCubic(p(0, 0.2))), 1, p(0, 0.2));
    animateTransform('el-c1', -110 * (1 - easeOutBack(p(0.08, 0.36))), 0, 1, p(0.08, 0.22));
    animateTransform('el-c2', 110 * (1 - easeOutBack(p(0.95, 0.36))), 0, 1, p(0.95, 0.22));
  } else if (s.id === 'celebrate') {
    animateTransform('el-b', -40 * (1 - easeOutCubic(p(0, 0.25))), 0, 1, p(0, 0.2));
    animateTransform('el-h1', 0, 40 * (1 - easeOutBack(p(0.08, 0.38))), 1, p(0.08, 0.22));
    animateTransform('el-h2', 0, 36 * (1 - easeOutCubic(p(0.45, 0.34))), 1, p(0.45, 0.25));
  } else if (s.id === 'apps') {
    animateTransform('el-h1', 0, -30 * (1 - easeOutCubic(p(0, 0.3))), 1, p(0, 0.2));
    animateTransform('el-c1', -100 * (1 - easeOutBack(p(0.2, 0.35))), 0, 1, p(0.2, 0.22));
    animateTransform('el-bolt', 0, 0, 0.5 + 0.65 * Math.abs(Math.sin(lt * 5)), p(0.55, 0.25));
    animateTransform('el-c2', 100 * (1 - easeOutBack(p(0.75, 0.38))), 0, 1, p(0.75, 0.22));
  } else if (s.id === 'ladder') {
    animateTransform('el-h1', -40 * (1 - easeOutCubic(p(0, 0.3))), 0, 1, p(0, 0.2));
    [30, 54, 78, 98].forEach((tg, i) => {
      const b = document.getElementById('bar-' + i);
      if (b) b.style.height = (tg * easeOutCubic(p([0.25, 0.75, 1.35, 1.95][i], 0.65))).toFixed(1) + '%';
    });
  } else if (s.id === 'phrase') {
    animateTransform('el-p', 0, 30 * (1 - easeOutBack(p(0, 0.38))), 0.88 + 0.12 * easeOutBack(p(0, 0.38)), p(0, 0.22));
    for (let i = 0; i < 18; i++) {
      const rect = document.getElementById('wv-' + i);
      if (rect) {
        const h = 20 + 66 * Math.abs(Math.sin(lt * 6.5 + i * 0.55));
        rect.setAttribute('height', h.toFixed(1));
        rect.setAttribute('y', ((100 - h) / 2).toFixed(1));
      }
    }
    animateTransform('el-h1', 0, 26 * (1 - easeOutCubic(p(0.4, 0.32))), 1, p(0.4, 0.25));
  } else if (s.id === 'global') {
    animateTransform('el-h1', -60 * (1 - easeOutCubic(p(0, 0.32))), 0, 1, p(0, 0.22));
    animateTransform('el-h2', 60 * (1 - easeOutCubic(p(0.32, 0.34))), 0, 1, p(0.32, 0.22));
    const arc = document.getElementById('el-arc');
    if (arc) arc.style.strokeDashoffset = (900 * (1 - easeOutCubic(p(0.25, 1.25)))).toFixed(1);
  } else if (s.id === 'cta') {
    const pop = easeOutBack(p(0, 0.45));
    animateTransform('el-cta', 0, 32 * (1 - pop), 0.9 + 0.1 * pop, p(0, 0.25));
    const shine = document.getElementById('el-shine');
    if (shine) shine.style.left = (-60 + ((lt * 95) % 240)).toFixed(1) + '%';
    animateTransform('el-btn', 0, 0, 1 + 0.045 * Math.sin(lt * 6), 1);
  }

  const chunk = CHUNKS.find((c) => t >= c.start - 0.08 && t <= c.end);
  if (!chunk) {
    capEl.innerHTML = '';
  } else {
    capEl.innerHTML = chunk.words.map((w) => {
      const isActive = t >= w.start - 0.04 && t <= w.end + 0.08;
      const bounce = isActive ? 'transform:scale(1.12) rotate(-1deg);' : '';
      return \`<span class="cap-word \${isActive ? 'active' : ''}" style="\${bounce}">\${w.word.replace(/</g,'&lt;')}</span>\`;
    }).join('');
  }
};

window.__seekTo(0);
</script>
</body>
</html>`;
}

async function createMoodMusicBed(durationSec, outPath) {
  const dur = Math.max(6, Math.ceil(durationSec + 1));
  const fadeOut = Math.max(0.5, dur - 2.0);
  const expr = `0.22*(if(lt(mod(t,8),2),sin(2*PI*146.83*t)+0.8*sin(2*PI*220*t)+0.6*sin(2*PI*261.63*t),if(lt(mod(t,8),4),sin(2*PI*116.54*t)+0.8*sin(2*PI*174.61*t)+0.6*sin(2*PI*233.08*t),if(lt(mod(t,8),6),sin(2*PI*174.61*t)+0.8*sin(2*PI*220*t)+0.6*sin(2*PI*261.63*t),sin(2*PI*130.81*t)+0.8*sin(2*PI*196*t)+0.6*sin(2*PI*246.94*t)))))*(0.65+0.35*sin(2*PI*0.25*t))`;
  await execFileAsync('ffmpeg', [
    '-y', '-f', 'lavfi', '-i', `aevalsrc='${expr}':s=44100:d=${dur}`,
    '-af', `lowpass=f=580,highpass=f=80,afade=t=in:st=0:d=1.0,afade=t=out:st=${fadeOut.toFixed(2)}:d=1.8,volume=0.06`,
    '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2', outPath
  ]);
}

function sendCdp(ws, id, method, params = {}) {
  return new Promise((resolve, reject) => {
    const handler = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id === id) {
        ws.removeEventListener('message', handler);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function main() {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outDir = path.join(PROJECT_ROOT, 'output', `cinema-german-v2-${stamp}`);
  fs.mkdirSync(outDir, { recursive: true });

  console.log(`\n🎬 DREAMZ HYBRID CINEMA REEL (REAL HD VIDEO B-ROLL + 30FPS MOTION + KARAOKE)`);
  console.log(`   Voice: ${VOICE} | Logo: BIG 112px Transparent | Silent Phones & Full Address\n`);

  // 1) Seamless voiceover + exact word timestamps
  const voiceMp3 = path.join(outDir, 'voice.mp3');
  const voiceM4a = path.join(outDir, 'voice.m4a');
  const wordsJson = path.join(outDir, 'words.json');
  console.log('🎙  Synthesizing voiceover + word timestamps…');
  const { stdout: ttsOut } = await execFileAsync(PY_BIN, [TTS_SCRIPT, SCRIPT_TEXT, VOICE, '+8%', voiceMp3, wordsJson]);
  const ttsMeta = JSON.parse(ttsOut.trim().split('\n').pop());
  const { words } = JSON.parse(fs.readFileSync(wordsJson, 'utf-8'));
  console.log(`   ✓ Voice: ${ttsMeta.voice} | ${words.length} exact word timestamps!`);

  await execFileAsync('ffmpeg', [
    '-y', '-i', voiceMp3, '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9',
    '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-ac', '2', voiceM4a
  ]);
  const { stdout: durOut } = await execFileAsync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', voiceM4a
  ]);
  const totalDur = Number.parseFloat(durOut.trim()) + 1.1; // Extra beat so phones/address linger clearly
  const totalFrames = Math.ceil(totalDur * FPS);

  // 2) Align 12 dynamic beats mixing REAL HD MP4 B-roll clips + custom German photography!
  const cut = (w, fb, occ = 0) => findWordTime(words, w, fb, occ);
  const scenes = [
    { id: 'hook',      videoFile: 'city.mp4',       photoFile: 'german-bg-1-berlin.jpg',    start: 0 },
    { id: 'ninety',    videoFile: null,             photoFile: 'german-bg-2-campus.jpg',    start: cut('why', 2.4) },
    { id: 'notgrades', videoFile: null,             photoFile: 'reel-bg-1-hook.jpg',        start: cut('grades', 5.8) - 0.5 },
    { id: 'debt',      videoFile: 'money2.mp4',     photoFile: 'reel-bg-1-hook.jpg',        start: cut('forty', 10.5) - 0.6 },
    { id: 'deutsch',   videoFile: 'city.mp4',       photoFile: 'german-bg-1-berlin.jpg',    start: cut('real', 13.8) - 0.3 },
    { id: 'work',      videoFile: 'office.mp4',     photoFile: 'german-bg-3-office.jpg',    start: cut('public', 15.8) - 0.1 },
    { id: 'celebrate', videoFile: 'celebrate.mp4',  photoFile: 'german-bg-4-celebrate.jpg', start: cut('celebrating', 19.6) - 0.25 },
    { id: 'apps',      videoFile: null,             photoFile: 'reel-bg-2-speaking.jpg',    start: cut('random', 21.8) - 0.1 },
    { id: 'ladder',    videoFile: null,             photoFile: 'german-bg-5-city.jpg',      start: cut('ladder', 25.4) - 0.35 },
    { id: 'phrase',    videoFile: null,             photoFile: 'reel-bg-3-mentor.jpg',      start: cut('say', 31.2) - 0.1 },
    { id: 'global',    videoFile: 'office.mp4',     photoFile: 'reel-bg-5-global.jpg',      start: cut('join', 35.0) - 0.1 },
    { id: 'cta',       videoFile: null,             photoFile: 'german-bg-1-berlin.jpg',    start: cut('comment', 39.8) - 0.1 }
  ].sort((a, b) => a.start - b.start);

  for (let i = 0; i < scenes.length; i++) {
    scenes[i].end = i < scenes.length - 1 ? Math.max(scenes[i].start + 0.6, scenes[i + 1].start) : totalDur;
  }

  // 3) Pre-build moving HD video B-roll base layer
  console.log('🎞  Stitching real HD German flag / office / money / celebration video B-roll…');
  const brollMp4 = path.join(outDir, 'base_broll.mp4');
  await buildBrollBaseVideo(scenes, outDir, brollMp4);

  const bgmPath = path.join(outDir, 'mood_bgm.m4a');
  await createMoodMusicBed(totalDur, bgmPath);

  const logoUri = b64File(path.join(PUBLIC_DIR, 'dreamz-logo-dark.png'), 'image/png');
  const htmlPath = path.join(outDir, 'overlay.html');
  fs.writeFileSync(htmlPath, buildOverlayHtml({ totalDur, words, scenes, logoUri }), 'utf-8');

  // 4) Launch headless Chrome with TRANSPARENT background PNG stream composited OVER base_broll.mp4!
  const port = 9640 + Math.floor(Math.random() * 200);
  const chrome = spawn(CHROME_PATH, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    `--remote-debugging-port=${port}`,
    `--window-size=${WIDTH},${HEIGHT}`,
    '--hide-scrollbars', 'about:blank'
  ], { stdio: 'ignore' });

  let target = null;
  for (let i = 0; i < 30; i++) {
    try {
      const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
      target = list.find((t) => t.type === 'page');
      if (target) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  if (!target) throw new Error('Could not connect to Chrome CDP.');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

  let msgId = 1;
  await sendCdp(ws, msgId++, 'Page.enable');
  await sendCdp(ws, msgId++, 'Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  await sendCdp(ws, msgId++, 'Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  await sendCdp(ws, msgId++, 'Page.navigate', { url: `file://${htmlPath}` });
  await new Promise((r) => setTimeout(r, 800));

  const finalMp4 = path.join(outDir, 'dreamz-german-pro-reel.mp4');
  const ffmpeg = spawn('ffmpeg', [
    '-y',
    '-i', brollMp4,
    '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(FPS), '-i', '-',
    '-i', voiceM4a,
    '-i', bgmPath,
    '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1[vout];[2:a]volume=1.08[va];[3:a]volume=0.85[ba];[va][ba]amix=inputs=2:duration=first:dropout_transition=1[aout]',
    '-map', '[vout]', '-map', '[aout]',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-crf', '19',
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart',
    finalMp4
  ], { stdio: ['pipe', 'ignore', 'pipe'] });

  let ffErr = '';
  ffmpeg.stderr.on('data', (d) => { ffErr += d.toString().slice(-300); });

  console.log(`🎥 Compositing ${totalFrames} live 30fps transparent overlay frames over REAL video B-roll…`);
  for (let f = 0; f < totalFrames; f++) {
    const t = f / FPS;
    await sendCdp(ws, msgId++, 'Runtime.evaluate', { expression: `window.__seekTo(${t.toFixed(4)})` });
    const shot = await sendCdp(ws, msgId++, 'Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(shot.data, 'base64');
    if (!ffmpeg.stdin.write(buf)) {
      await new Promise((r) => ffmpeg.stdin.once('drain', r));
    }
    if (f % 150 === 0 || f === totalFrames - 1) {
      process.stdout.write(`   frame ${f + 1}/${totalFrames} (${Math.round(((f + 1) / totalFrames) * 100)}%)\r`);
    }
  }
  console.log('');
  ffmpeg.stdin.end();

  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${ffErr}`))));
  });

  ws.close();
  chrome.kill();

  // Clean temp files
  for (const tmp of [voiceMp3, voiceM4a, bgmPath, htmlPath, brollMp4, path.join(outDir, 'broll_list.txt')]) {
    if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
  for (let i = 0; i < scenes.length; i++) {
    const seg = path.join(outDir, `broll_${i}.mp4`);
    if (fs.existsSync(seg)) fs.unlinkSync(seg);
  }

  const stat = fs.statSync(finalMp4);
  console.log(`\n✅ PRO HYBRID GERMAN REEL COMPLETE!`);
  console.log(`   File: ${finalMp4}`);
  console.log(`   Size: ${(stat.size / 1024 / 1024).toFixed(2)} MB | Duration: ${totalDur.toFixed(1)}s | Voice: ${ttsMeta.voice}\n`);
}

main().catch((err) => {
  console.error('❌ Render failed:', err);
  process.exit(1);
});
