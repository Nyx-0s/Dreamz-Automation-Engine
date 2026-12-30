import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ACADEMY } from '../lib/academy.mjs';
import { loadDb } from '../lib/store.mjs';
import { planReelStoryboard } from '../lib/reel-agent.mjs';
import { uploadYouTubeVideo } from '../lib/connectors.mjs';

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

function argVal(name, fb = '') {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fb;
}
const hasFlag = (name) => process.argv.includes(`--${name}`);

function loadDotEnv() {
  const envPath = path.join(PROJECT_ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq > 0) {
      const k = t.slice(0, eq).trim();
      const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (k && !(k in process.env)) process.env[k] = v;
    }
  }
}

function b64File(filePath, mime) {
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

function escHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function buildBrollBase(beats, workDir, outMp4) {
  const segs = [];
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    const dur = Math.max(0.7, b.end - b.start);
    const seg = path.join(workDir, `broll_${i}.mp4`);
    const vFile = b.useVideo && b.brollHint ? path.join(BROLL_DIR, b.brollHint) : null;
    if (vFile && fs.existsSync(vFile)) {
      await execFileAsync('ffmpeg', [
        '-y', '-stream_loop', '-1', '-i', vFile, '-t', dur.toFixed(3),
        '-vf', `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},fps=${FPS},eq=contrast=1.08:saturation=1.18:brightness=-0.12,format=yuv420p`,
        '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', seg
      ]);
    } else {
      const img = path.join(ASSETS_DIR, b.photoHint || 'reel-bg-5-global.jpg');
      await execFileAsync('ffmpeg', [
        '-y', '-loop', '1', '-i', img, '-t', dur.toFixed(3),
        '-vf', `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},fps=${FPS},eq=contrast=1.06:saturation=1.15:brightness=-0.08,format=yuv420p`,
        '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', seg
      ]);
    }
    segs.push(seg);
  }
  const list = path.join(workDir, 'list.txt');
  fs.writeFileSync(list, segs.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'), 'utf-8');
  await execFileAsync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p', outMp4]);
}

function buildOverlayHtml({ totalDur, words, plan, beats, logoUri }) {
  const th = plan.theme;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: transparent !important; color: #fff; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Arial Black", Helvetica, Arial, sans-serif; }
  #stage { position: relative; width: 100%; height: 100%; overflow: hidden; }
  .scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(4,6,12,0.82) 0%, rgba(4,6,12,0.28) 42%, rgba(4,6,12,0.26) 66%, rgba(4,6,12,0.88) 100%); }
  .leak { position: absolute; inset: 0; background: radial-gradient(circle at 12% 18%, ${th.accent}38, transparent 38%), radial-gradient(circle at 88% 82%, ${th.secondary}3c, transparent 40%); }
  #fx { position: absolute; inset: 0; z-index: 6; }
  .flash { position: absolute; inset: 0; background: #fff; z-index: 40; opacity: 0; }
  .flag-bar { position: absolute; top: 0; left: 0; height: 12px; width: 100%; z-index: 30; display: grid; grid-template-columns: 1fr 1fr 1fr; transform-origin: left center; }
  .header { position: absolute; top: 38px; left: 48px; right: 48px; z-index: 25; display: flex; justify-content: space-between; align-items: center; gap: 18px; }
  .brand-logo { height: 112px; width: auto; max-width: 560px; object-fit: contain; filter: drop-shadow(0 8px 26px rgba(0,0,0,0.92)); }
  .handle { background: rgba(5,7,14,0.72); border: 1.5px solid rgba(255,255,255,0.28); padding: 10px 20px; border-radius: 999px; font-size: 19px; font-weight: 800; white-space: nowrap; }
  .layer { position: absolute; inset: 0; z-index: 15; padding: 200px 60px 340px; display: flex; flex-direction: column; }
  .badge { align-self: flex-start; padding: 11px 26px; border-radius: 12px; font-size: 24px; font-weight: 900; letter-spacing: 0.12em; background: ${th.secondary}; color: #fff; box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
  .hero { font-size: 92px; font-weight: 900; line-height: 1.03; letter-spacing: -0.035em; text-shadow: 0 12px 36px rgba(0,0,0,0.92); margin-top: 24px; }
  .hi { display: inline-block; background: ${th.accent}; color: #050811; padding: 2px 18px 8px; border-radius: 16px; }
  .sub { font-size: 32px; font-weight: 800; color: #f1f5f9; margin-top: 18px; text-shadow: 0 4px 18px rgba(0,0,0,0.95); }
  .big-stat { font-size: 164px; font-weight: 900; color: #facc15; line-height: 1; margin-top: 26px; text-shadow: 0 12px 36px rgba(0,0,0,0.9); }
  .card { background: rgba(5,8,16,0.80); border: 2px solid rgba(255,255,255,0.24); border-radius: 26px; padding: 26px 32px; margin-top: 24px; }
  .bars { margin-top: 38px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; height: 430px; align-items: end; background: rgba(5,8,16,0.82); border: 2px solid rgba(255,255,255,0.22); border-radius: 28px; padding: 30px 26px; }
  .bar-col { display: flex; flex-direction: column; align-items: center; gap: 10px; height: 100%; justify-content: flex-end; }
  .bar-track { width: 100%; flex: 1; display: flex; align-items: flex-end; background: rgba(255,255,255,0.1); border-radius: 14px; overflow: hidden; }
  .bar-fill { width: 100%; border-radius: 14px; }
  .cta-wrap { margin-top: 28px; display: flex; flex-direction: column; align-items: center; gap: 22px; background: rgba(5,8,16,0.84); border: 2px solid rgba(255,255,255,0.28); border-radius: 36px; padding: 48px 36px; position: relative; overflow: hidden; }
  .cta-logo { width: 94%; max-height: 220px; object-fit: contain; }
  .shine { position: absolute; top: -40%; left: -60%; width: 45%; height: 180%; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent); transform: rotate(22deg); }
  .cta-btn { background: linear-gradient(90deg, ${th.secondary}, ${th.accent}); color: #050811; padding: 24px 44px; border-radius: 999px; font-size: 36px; font-weight: 900; }
  .contact { width: 100%; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.18); border-radius: 20px; padding: 20px 24px; text-align: center; display: flex; flex-direction: column; gap: 10px; }
  .caps { position: absolute; left: 44px; right: 44px; bottom: 130px; z-index: 35; display: flex; flex-wrap: wrap; justify-content: center; gap: 14px 20px; min-height: 140px; align-items: center; }
  .cw { font-size: 54px; font-weight: 900; text-transform: uppercase; color: #fff; text-shadow: 0 6px 0 rgba(0,0,0,0.94), 0 10px 28px rgba(0,0,0,0.95); display: inline-block; }
  .cw.on { color: #050811; background: ${th.accent}; padding: 2px 16px 6px; margin: 0 10px; border-radius: 14px; text-shadow: none; }
  .prog { position: absolute; left: 52px; right: 52px; bottom: 72px; z-index: 35; height: 9px; border-radius: 999px; background: rgba(255,255,255,0.22); overflow: hidden; }
  .pf { height: 100%; width: 0%; background: linear-gradient(90deg, ${th.secondary}, ${th.accent}); }
  .foot { position: absolute; left: 52px; right: 52px; bottom: 30px; z-index: 35; display: flex; justify-content: space-between; font-size: 21px; font-weight: 800; color: #f1f5f9; text-shadow: 0 2px 10px rgba(0,0,0,0.95); }
</style>
</head>
<body>
<div id="stage">
  <div class="scrim"></div><div id="leak" class="leak"></div>
  <canvas id="fx" width="${WIDTH}" height="${HEIGHT}"></canvas>
  <div class="flag-bar" id="fb"><div style="background:${th.flagColors[0]}"></div><div style="background:${th.flagColors[1]}"></div><div style="background:${th.flagColors[2]}"></div></div>
  <div class="header"><img src="${logoUri}" class="brand-logo" alt="DREAMZ"/><div class="handle">@DreamzLanguageAcademy</div></div>
  <div id="host" class="layer"></div>
  <div id="caps" class="caps"></div>
  <div class="prog"><div id="pf" class="pf"></div></div>
  <div class="foot"><span>MODEL TOWN, ROHTAK • LIVE ONLINE</span><span>www.dreamzpower.com</span></div>
  <div id="fl" class="flash"></div>
</div>
<script>
const TOTAL = ${totalDur};
const BEATS = ${JSON.stringify(beats)};
const WORDS = ${JSON.stringify(words)};
const LADDER = ${JSON.stringify(th.ladder)};
const CTA_WORD = ${JSON.stringify(th.ctaWord)};
const ACC = ${JSON.stringify(th.accent)};
const SEC = ${JSON.stringify(th.secondary)};
const LOGO = ${JSON.stringify(logoUri)};
const PARTS = Array.from({length: 40}, (_, i) => ({ x: ((i*97.3)%100)/100*${WIDTH}, y: ((i*61.7)%100)/100*${HEIGHT}, r: 3+(i%5)*2.5, vy: 28+(i%7)*14, vx: (i%2===0?1:-1)*(7+(i%4)*5), c: i%2===0 ? ACC : '#ffffff', a: 0.14+(i%4)*0.08 }));
const CHUNKS = [];
for (let i=0;i<WORDS.length;i+=3){const s=WORDS.slice(i,i+3);CHUNKS.push({start:s[0].start,end:s[s.length-1].end+0.18,words:s});}
const ctx = document.getElementById('fx').getContext('2d');
const host = document.getElementById('host'), caps = document.getElementById('caps'), fl = document.getElementById('fl'), pf = document.getElementById('pf'), fb = document.getElementById('fb');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), eob=(x)=>1+2.70158*Math.pow(x-1,3)+1.70158*Math.pow(x-1,2), eoc=(x)=>1-Math.pow(1-x,3);
const esc=(s)=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const hi=(h,w)=>w?esc(h).replace(esc(w),'<span class="hi">'+esc(w)+'</span>'):esc(h);
let last = -1;
function drawFx(t){ctx.clearRect(0,0,${WIDTH},${HEIGHT});for(const p of PARTS){const x=(p.x+p.vx*t+${WIDTH}*4)%${WIDTH},y=(p.y-p.vy*t+${HEIGHT}*8)%${HEIGHT};ctx.beginPath();ctx.arc(x,y,p.r,0,6.283);ctx.globalAlpha=p.a*(0.7+0.3*Math.sin(t*2.5+p.x));ctx.fillStyle=p.c;ctx.fill();}ctx.globalAlpha=1;}
function markup(b){
  if (b.visualType === 'cta') return \`<div class="cta-wrap" id="el-c"><div class="shine" id="el-sh"></div><img src="\${LOGO}" class="cta-logo"/><div class="badge" style="align-self:center">\${esc(b.badge)}</div><div class="cta-btn" id="el-btn">COMMENT "\${CTA_WORD}"</div><div class="contact"><div style="font-size:34px;font-weight:900;color:\${ACC}">📞 +91-8519000086  |  +91-8708303603</div><div style="font-size:23px;font-weight:700;color:#f1f5f9">📍 1st & 2nd Floor, Dhouchak Complex (75-R Part B),<br/>Power House Chowk, Model Town, Rohtak, Haryana 124001</div><div style="font-size:26px;font-weight:800;color:#6ee7b7">www.dreamzpower.com</div></div></div>\`;
  if (b.visualType === 'ladder') return \`<div class="badge" id="el-b">\${esc(b.badge)}</div><div class="hero" id="el-h">\${hi(b.headline,b.highlight)}</div><div class="bars">\${LADDER.map((lv,i)=>\`<div class="bar-col"><div style="font-size:40px;font-weight:900">\${lv}</div><div class="bar-track"><div id="bar-\${i}" class="bar-fill" style="height:0%;background:linear-gradient(180deg,\${i===3?ACC:'#38bdf8'},\${SEC})"></div></div></div>\`).join('')}</div>\`;
  if (b.visualType === 'stat' || b.visualType === 'strike') return \`<div class="badge" id="el-b">\${esc(b.badge)}</div><div class="big-stat" id="el-st">\${esc(b.statValue||'90%')}</div><div class="hero" id="el-h">\${hi(b.headline,b.highlight)}</div>\`;
  if (b.visualType === 'phrase') return \`<div class="badge" id="el-b">\${esc(b.badge)}</div><div class="card" id="el-p" style="flex-direction:column;text-align:center;border:3px solid \${ACC}"><div style="font-size:68px;font-weight:900;color:\${ACC}">\${esc(b.headline)}</div><div style="font-size:32px;font-weight:700;margin-top:8px">\${esc(b.subline||'')}</div><svg viewBox="0 0 700 90" width="100%" height="96" style="margin-top:16px">\${Array.from({length:18},(_,i)=>\`<rect id="wv-\${i}" x="\${i*38+12}" y="35" width="20" height="20" rx="10" fill="\${i%2===0?ACC:SEC}"/>\`).join('')}</svg></div>\`;
  return \`<div class="badge" id="el-b">\${esc(b.badge)}</div><div class="hero" id="el-h">\${hi(b.headline,b.highlight)}</div>\${b.subline?\`<div class="sub" id="el-s">\${esc(b.subline)}</div>\`:''}\`;
}
function anim(id,tx,ty,sc,op){const e=document.getElementById(id);if(!e)return;e.style.opacity=clamp(op,0,1).toFixed(3);e.style.transform=\`translate(\${tx}px,\${ty}px) scale(\${sc})\`;}
window.__seekTo = function(t){
  pf.style.width=((t/TOTAL)*100).toFixed(2)+'%';
  fb.style.transform=\`scaleX(\${eoc(clamp(t/0.45,0,1)).toFixed(3)})\`;
  drawFx(t);
  let idx=BEATS.length-1; for(let i=0;i<BEATS.length;i++) if(t>=BEATS[i].start&&t<BEATS[i].end){idx=i;break;}
  const b=BEATS[idx], lt=Math.max(0,t-b.start);
  if(idx!==last){last=idx;host.innerHTML=markup(b);}
  fl.style.opacity=(idx>0&&lt<0.15)?((1-lt/0.15)*0.62).toFixed(3):'0';
  const p=(d,du=0.35)=>clamp((lt-d)/du,0,1);
  anim('el-b',-40*(1-eob(p(0,0.28))),0,1,p(0,0.2));
  anim('el-h',0,42*(1-eob(p(0.08,0.36))),1,p(0.08,0.22));
  anim('el-s',0,26*(1-eoc(p(0.32,0.34))),1,p(0.32,0.24));
  anim('el-st',0,0,0.75+0.25*eob(p(0.06,0.4)),p(0.06,0.22));
  anim('el-p',0,30*(1-eob(p(0.04,0.38))),0.9+0.1*eob(p(0.04,0.38)),p(0.04,0.22));
  anim('el-c',0,34*(1-eob(p(0,0.44))),0.92+0.08*eob(p(0,0.44)),p(0,0.22));
  const sh=document.getElementById('el-sh'); if(sh) sh.style.left=(-60+((lt*95)%240)).toFixed(1)+'%';
  anim('el-btn',0,0,1+0.045*Math.sin(lt*6),1);
  [30,54,78,98].forEach((tg,i)=>{const el=document.getElementById('bar-'+i);if(el)el.style.height=(tg*eoc(p(i*0.35,0.6))).toFixed(1)+'%';});
  for(let i=0;i<18;i++){const r=document.getElementById('wv-'+i);if(r){const h=18+64*Math.abs(Math.sin(lt*6.5+i*0.55));r.setAttribute('height',h.toFixed(1));r.setAttribute('y',((90-h)/2).toFixed(1));}}
  const ch=CHUNKS.find(c=>t>=c.start-0.08&&t<=c.end);
  caps.innerHTML=ch?ch.words.map(w=>{const on=t>=w.start-0.04&&t<=w.end+0.08;return\`<span class="cw \${on?'on':''}" style="\${on?'transform:scale(1.12) rotate(-1deg)':''}">\${esc(w.word)}</span>\`;}).join(''):'';
};
window.__seekTo(0);
</script>
</body>
</html>`;
}

async function createMusicBed(durSec, outPath) {
  const dur = Math.max(6, Math.ceil(durSec + 1));
  const fo = Math.max(0.5, dur - 2.0);
  const expr = `0.22*(if(lt(mod(t,8),2),sin(2*PI*146.83*t)+0.8*sin(2*PI*220*t)+0.6*sin(2*PI*261.63*t),if(lt(mod(t,8),4),sin(2*PI*116.54*t)+0.8*sin(2*PI*174.61*t)+0.6*sin(2*PI*233.08*t),if(lt(mod(t,8),6),sin(2*PI*174.61*t)+0.8*sin(2*PI*220*t)+0.6*sin(2*PI*261.63*t),sin(2*PI*130.81*t)+0.8*sin(2*PI*196*t)+0.6*sin(2*PI*246.94*t)))))*(0.65+0.35*sin(2*PI*0.25*t))`;
  await execFileAsync('ffmpeg', ['-y', '-f', 'lavfi', '-i', `aevalsrc='${expr}':s=44100:d=${dur}`, '-af', `lowpass=f=580,highpass=f=80,afade=t=in:st=0:d=1,afade=t=out:st=${fo.toFixed(2)}:d=1.8,volume=0.06`, '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2', outPath]);
}

function sendCdp(ws, id, method, params = {}) {
  return new Promise((res, rej) => {
    const h = (ev) => { const m = JSON.parse(ev.data); if (m.id === id) { ws.removeEventListener('message', h); m.error ? rej(new Error(m.error.message)) : res(m.result); } };
    ws.addEventListener('message', h);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function main() {
  loadDotEnv();
  const db = loadDb();
  const academy = db.academy || DEFAULT_ACADEMY;
  const settings = {
    ...(db.settings || {}),
    aiKeys: {
      ...(db.settings?.aiKeys || {}),
      groqApiKey: process.env.GROQ_API_KEY || db.settings?.aiKeys?.groqApiKey || '',
      geminiApiKey: process.env.GEMINI_API_KEY || db.settings?.aiKeys?.geminiApiKey || ''
    }
  };
  if (settings.aiKeys.groqApiKey && settings.aiProvider === 'ollama') settings.aiProvider = 'groq';

  const topic = argVal('topic', '');
  const lang = argVal('lang', '');
  const voice = argVal('voice', 'en-US-AndrewMultilingualNeural');
  const shouldUpload = hasFlag('upload');

  console.log(`\n🤖 DREAMZ UNIVERSAL VIDEO REEL AGENT`);
  const plan = await planReelStoryboard({ topic, languageId: lang, academy, settings });
  console.log(`   Language: ${plan.languageName} | AI: ${plan.providerUsed}`);
  console.log(`   Topic: ${plan.topic}`);
  console.log(`   Title: ${plan.title}\n`);

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outDir = path.join(PROJECT_ROOT, 'output', `agent-${plan.languageId}-${stamp}`);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'plan.json'), JSON.stringify(plan, null, 2), 'utf-8');

  const voiceMp3 = path.join(outDir, 'voice.mp3');
  const voiceM4a = path.join(outDir, 'voice.m4a');
  const wordsJson = path.join(outDir, 'words.json');
  console.log('🎙  Recording US neural voiceover + word timestamps…');
  const { stdout: ttsOut } = await execFileAsync(PY_BIN, [TTS_SCRIPT, plan.fullScript, voice, '+8%', voiceMp3, wordsJson]);
  const ttsMeta = JSON.parse(ttsOut.trim().split('\n').pop());
  const { words } = JSON.parse(fs.readFileSync(wordsJson, 'utf-8'));

  await execFileAsync('ffmpeg', ['-y', '-i', voiceMp3, '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-ac', '2', voiceM4a]);
  const { stdout: durOut } = await execFileAsync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', voiceM4a]);
  const totalDur = Number.parseFloat(durOut.trim()) + 1.1;
  const totalFrames = Math.ceil(totalDur * FPS);

  // Proportionally distribute beat timestamps cleanly across total words!
  const beatWordCounts = plan.beats.map((b) => Math.max(1, String(b.narration || '').split(/\s+/).filter(Boolean).length));
  const totalW = beatWordCounts.reduce((a, b) => a + b, 0);
  let cursor = 0;
  const beats = plan.beats.map((b, i) => {
    const startIdx = Math.min(words.length - 1, Math.floor((cursor / totalW) * words.length));
    cursor += beatWordCounts[i];
    const endIdx = i === plan.beats.length - 1 ? words.length - 1 : Math.min(words.length - 1, Math.floor((cursor / totalW) * words.length));
    return {
      ...b,
      useVideo: i === 0 || i === 2 || i === 4 || i === 8,
      start: i === 0 ? 0 : (words[startIdx]?.start ?? (i * totalDur) / plan.beats.length),
      end: i === plan.beats.length - 1 ? totalDur : (words[endIdx]?.end ?? ((i + 1) * totalDur) / plan.beats.length)
    };
  });
  for (let i = 1; i < beats.length; i++) {
    if (beats[i].start < beats[i - 1].start + 0.8) beats[i].start = beats[i - 1].start + 0.8;
    beats[i - 1].end = beats[i].start;
  }

  console.log('🎞  Building real HD B-roll background track…');
  const brollMp4 = path.join(outDir, 'base.mp4');
  await buildBrollBase(beats, outDir, brollMp4);

  const bgmPath = path.join(outDir, 'bgm.m4a');
  await createMusicBed(totalDur, bgmPath);

  const logoUri = b64File(path.join(PUBLIC_DIR, 'dreamz-logo-dark.png'), 'image/png');
  const htmlPath = path.join(outDir, 'overlay.html');
  fs.writeFileSync(htmlPath, buildOverlayHtml({ totalDur, words, plan, beats, logoUri }), 'utf-8');

  const port = 9700 + Math.floor(Math.random() * 200);
  const chrome = spawn(CHROME_PATH, ['--headless=new', '--disable-gpu', '--no-sandbox', `--remote-debugging-port=${port}`, `--window-size=${WIDTH},${HEIGHT}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let target = null;
  for (let i = 0; i < 30; i++) {
    try { const l = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()); target = l.find((t) => t.type === 'page'); if (target) break; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 1;
  await sendCdp(ws, id++, 'Page.enable');
  await sendCdp(ws, id++, 'Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  await sendCdp(ws, id++, 'Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  await sendCdp(ws, id++, 'Page.navigate', { url: `file://${htmlPath}` });
  await new Promise((r) => setTimeout(r, 800));

  const finalMp4 = path.join(outDir, `dreamz-${plan.languageId}-reel.mp4`);
  const ffmpeg = spawn('ffmpeg', [
    '-y', '-i', brollMp4,
    '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(FPS), '-i', '-',
    '-i', voiceM4a, '-i', bgmPath,
    '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1[vout];[2:a]volume=1.08[va];[3:a]volume=0.85[ba];[va][ba]amix=inputs=2:duration=first:dropout_transition=1[aout]',
    '-map', '[vout]', '-map', '[aout]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-crf', '19', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', finalMp4
  ], { stdio: ['pipe', 'ignore', 'pipe'] });

  console.log(`🎥 Compositing ${totalFrames} live 30fps frames…`);
  for (let f = 0; f < totalFrames; f++) {
    await sendCdp(ws, id++, 'Runtime.evaluate', { expression: `window.__seekTo(${(f / FPS).toFixed(4)})` });
    const shot = await sendCdp(ws, id++, 'Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(shot.data, 'base64');
    if (!ffmpeg.stdin.write(buf)) await new Promise((r) => ffmpeg.stdin.once('drain', r));
    if (f % 150 === 0 || f === totalFrames - 1) process.stdout.write(`   frame ${f + 1}/${totalFrames} (${Math.round(((f + 1) / totalFrames) * 100)}%)\r`);
  }
  console.log('');
  ffmpeg.stdin.end();
  await new Promise((res, rej) => ffmpeg.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exit ${c}`)))));
  ws.close(); chrome.kill();

  for (const tmp of [voiceMp3, voiceM4a, bgmPath, htmlPath, brollMp4, path.join(outDir, 'list.txt')]) if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
  for (let i = 0; i < beats.length; i++) { const seg = path.join(outDir, `broll_${i}.mp4`); if (fs.existsSync(seg)) fs.unlinkSync(seg); }

  if (shouldUpload) {
    console.log('⬆ Uploading straight to YouTube (@DreamzLanguageAcademy)…');
    const up = await uploadYouTubeVideo({ filePath: finalMp4, title: plan.title, description: plan.captionPost, tags: [plan.languageName, 'DREAMZ Language Academy', 'Rohtak', 'Shorts'], privacyStatus: argVal('privacy', 'private') }, settings);
    console.log(up.ok ? `✅ ${up.message}` : `⚠️ ${up.message}`);
  }

  console.log(`\n✅ DONE! Video: ${finalMp4} (voice: ${ttsMeta.voice})\n`);
}

main().catch((err) => { console.error('❌ Agent failed:', err); process.exit(1); });
