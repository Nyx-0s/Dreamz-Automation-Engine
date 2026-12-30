import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ACADEMY } from '../lib/academy.mjs';
import { loadDb } from '../lib/store.mjs';
import { LANG_THEMES } from '../lib/reel-agent.mjs';
import { buildFromAudio, deconstructReference, researchTrendingReels } from '../lib/trend-engine.mjs';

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

function hasFlag(name) {
  return process.argv.includes(`--${name}`);
}

function cleanSpoken(text) {
  return String(text || '')
    .replace(/\b8519000086\b|\b8708303603\b/g, '')
    .replace(/[*•►→|🔥💥🎯👇📍📞🌐]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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

// Real ffmpeg scene-cut & metadata analyzer for local reference .mp4 / .mov files!
async function analyzeLocalReferenceVideo(filePath) {
  const { stdout: probeRaw } = await execFileAsync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,r_frame_rate:format=duration',
    '-of', 'json', filePath
  ]);
  const probe = JSON.parse(probeRaw);
  const dur = Number.parseFloat(probe?.format?.duration || '0');
  const v = probe?.streams?.[0] || {};

  // Detect real scene cuts using ffmpeg gt(scene,0.28)
  const { stderr } = await execFileAsync('ffmpeg', [
    '-i', filePath,
    '-vf', "select='gt(scene,0.28)',showinfo",
    '-f', 'null', '-'
  ]).catch((e) => ({ stderr: e.stderr || '' }));

  const cutTimestamps = [];
  for (const m of String(stderr).matchAll(/pts_time:([0-9.]+)/g)) {
    const ts = Number.parseFloat(m[1]);
    if (ts > 0.3 && (!cutTimestamps.length || ts - cutTimestamps[cutTimestamps.length - 1] > 0.5)) {
      cutTimestamps.push(Number(ts.toFixed(2)));
    }
  }
  const avgCutSec = cutTimestamps.length ? Number((dur / (cutTimestamps.length + 1)).toFixed(2)) : Number((dur / 6).toFixed(2));
  return { filePath, durationSec: Number(dur.toFixed(2)), width: v.width, height: v.height, cutTimestamps, avgCutSec };
}

function b64File(filePath, mime) {
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

async function buildBrollBase(shots, workDir, outMp4) {
  const segs = [];
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    const dur = Math.max(0.7, s.end - s.start);
    const seg = path.join(workDir, `b_${i}.mp4`);
    const vFile = s.videoFile ? path.join(BROLL_DIR, s.videoFile) : null;
    if (vFile && fs.existsSync(vFile)) {
      await execFileAsync('ffmpeg', [
        '-y', '-stream_loop', '-1', '-i', vFile, '-t', dur.toFixed(3),
        '-vf', `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},fps=${FPS},eq=contrast=1.1:saturation=1.18:brightness=-0.12,format=yuv420p`,
        '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', seg
      ]);
    } else {
      const img = path.join(ASSETS_DIR, s.photoFile || 'german-bg-1-berlin.jpg');
      await execFileAsync('ffmpeg', [
        '-y', '-loop', '1', '-i', img, '-t', dur.toFixed(3),
        '-vf', `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},fps=${FPS},eq=contrast=1.08:saturation=1.15:brightness=-0.1,format=yuv420p`,
        '-an', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', seg
      ]);
    }
    segs.push(seg);
  }
  const list = path.join(workDir, 'list.txt');
  fs.writeFileSync(list, segs.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'), 'utf-8');
  await execFileAsync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p', outMp4]);
}

function build3DOverlayHtml({ totalDur, words, shots, theme, logoUri }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;background:transparent!important;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Arial Black",Helvetica,Arial,sans-serif}
  #stage{position:relative;width:100%;height:100%;perspective:1400px;overflow:hidden}
  .scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,6,12,0.82) 0%,rgba(4,6,12,0.28) 42%,rgba(4,6,12,0.26) 66%,rgba(4,6,12,0.88) 100%)}
  #fx{position:absolute;inset:0;z-index:6}
  .flash{position:absolute;inset:0;background:#fff;z-index:40;opacity:0}
  .flag-bar{position:absolute;top:0;left:0;height:12px;width:100%;z-index:30;display:grid;grid-template-columns:1fr 1fr 1fr;transform-origin:left center}
  .header{position:absolute;top:38px;left:48px;right:48px;z-index:25;display:flex;justify-content:space-between;align-items:center}
  .brand-logo{height:112px;width:auto;max-width:560px;object-fit:contain;filter:drop-shadow(0 8px 26px rgba(0,0,0,0.92))}
  .handle{background:rgba(5,7,14,0.72);border:1.5px solid rgba(255,255,255,0.28);padding:10px 20px;border-radius:999px;font-size:19px;font-weight:800}
  .layer{position:absolute;inset:0;z-index:15;padding:210px 60px 350px;display:flex;flex-direction:column;transform-style:preserve-3d}
  .card3d{
    background:rgba(5,8,16,0.80);border:2px solid rgba(255,255,255,0.26);border-radius:30px;
    padding:42px 38px;box-shadow:0 28px 80px rgba(0,0,0,0.68);transform-style:preserve-3d;
  }
  .badge{display:inline-block;padding:11px 26px;border-radius:12px;font-size:24px;font-weight:900;letter-spacing:0.12em;background:${theme.secondary};color:#fff;margin-bottom:22px}
  .hero{font-size:88px;font-weight:900;line-height:1.03;letter-spacing:-0.03em;text-shadow:0 12px 36px rgba(0,0,0,0.9)}
  .accent-box{display:inline-block;background:${theme.accent};color:#050811;padding:2px 18px 8px;border-radius:14px;margin-top:14px;font-size:52px;font-weight:900}
  .cta-logo{width:92%;max-height:220px;object-fit:contain;display:block;margin:0 auto 22px}
  .cta-btn{display:inline-block;background:linear-gradient(90deg,${theme.secondary},${theme.accent});color:#050811;padding:24px 44px;border-radius:999px;font-size:36px;font-weight:900;margin-top:12px}
  .contact{margin-top:24px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.2);border-radius:20px;padding:18px 22px;text-align:center}
  .caps{position:absolute;left:44px;right:44px;bottom:130px;z-index:35;display:flex;flex-wrap:wrap;justify-content:center;gap:14px 20px;min-height:140px;align-items:center}
  .cw{font-size:54px;font-weight:900;text-transform:uppercase;color:#fff;text-shadow:0 6px 0 rgba(0,0,0,0.94),0 10px 28px rgba(0,0,0,0.95);display:inline-block}
  .cw.on{color:#050811;background:${theme.accent};padding:2px 16px 6px;margin:0 10px;border-radius:14px;text-shadow:none}
  .prog{position:absolute;left:52px;right:52px;bottom:72px;z-index:35;height:9px;border-radius:999px;background:rgba(255,255,255,0.22);overflow:hidden}
  .pf{height:100%;width:0%;background:linear-gradient(90deg,${theme.secondary},${theme.accent})}
  .foot{position:absolute;left:52px;right:52px;bottom:30px;z-index:35;display:flex;justify-content:space-between;font-size:21px;font-weight:800;color:#f1f5f9}
</style>
</head>
<body>
<div id="stage">
  <div class="scrim"></div>
  <canvas id="fx" width="${WIDTH}" height="${HEIGHT}"></canvas>
  <div class="flag-bar" id="fb"><div style="background:${theme.flagColors[0]}"></div><div style="background:${theme.flagColors[1]}"></div><div style="background:${theme.flagColors[2]}"></div></div>
  <div class="header"><img src="${logoUri}" class="brand-logo" alt="DREAMZ"/><div class="handle">@DreamzLanguageAcademy</div></div>
  <div id="host" class="layer"></div>
  <div id="caps" class="caps"></div>
  <div class="prog"><div id="pf" class="pf"></div></div>
  <div class="foot"><span>MODEL TOWN, ROHTAK • LIVE ONLINE</span><span>www.dreamzpower.com</span></div>
  <div id="fl" class="flash"></div>
</div>
<script>
const TOTAL=${totalDur}, SHOTS=${JSON.stringify(shots)}, WORDS=${JSON.stringify(words)}, LOGO=${JSON.stringify(logoUri)}, CTA=${JSON.stringify(theme.ctaWord)}, ACC=${JSON.stringify(theme.accent)};
const PARTS=Array.from({length:40},(_,i)=>({x:((i*97.3)%100)/100*${WIDTH},y:((i*61.7)%100)/100*${HEIGHT},r:3+(i%5)*2.5,vy:30+(i%7)*14,vx:(i%2===0?1:-1)*(8+(i%4)*4),c:i%2===0?ACC:'#ffffff',a:0.15+(i%4)*0.08}));
const CHUNKS=[]; for(let i=0;i<WORDS.length;i+=3){const s=WORDS.slice(i,i+3);CHUNKS.push({start:s[0].start,end:s[s.length-1].end+0.18,words:s});}
const ctx=document.getElementById('fx').getContext('2d'), host=document.getElementById('host'), caps=document.getElementById('caps'), fl=document.getElementById('fl'), pf=document.getElementById('pf'), fb=document.getElementById('fb');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), eob=(x)=>1+2.70158*Math.pow(x-1,3)+1.70158*Math.pow(x-1,2), esc=(s)=>String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;');
let last=-1;
function fx(t){ctx.clearRect(0,0,${WIDTH},${HEIGHT});for(const p of PARTS){ctx.beginPath();ctx.arc((p.x+p.vx*t+${WIDTH}*4)%${WIDTH},(p.y-p.vy*t+${HEIGHT}*8)%${HEIGHT},p.r,0,6.283);ctx.globalAlpha=p.a*(0.7+0.3*Math.sin(t*2.4+p.x));ctx.fillStyle=p.c;ctx.fill();}ctx.globalAlpha=1;}
window.__seekTo=function(t){
  pf.style.width=((t/TOTAL)*100).toFixed(2)+'%';
  fb.style.transform='scaleX('+clamp(t/0.45,0,1).toFixed(3)+')';
  fx(t);
  let idx=SHOTS.length-1; for(let i=0;i<SHOTS.length;i++) if(t>=SHOTS[i].start&&t<SHOTS[i].end){idx=i;break;}
  const s=SHOTS[idx], lt=Math.max(0,t-s.start);
  if(idx!==last){
    last=idx;
    if(s.isCta){
      host.innerHTML='<div class="card3d" id="c3d" style="text-align:center"><img src="'+LOGO+'" class="cta-logo"/><div class="badge">FREE '+CTA+' DEMO</div><br/><div class="cta-btn">COMMENT "'+CTA+'"</div><div class="contact"><div style="font-size:34px;font-weight:900;color:'+ACC+'">📞 +91-8519000086  |  +91-8708303603</div><div style="font-size:23px;font-weight:700;margin-top:8px">📍 1st & 2nd Floor, Dhouchak Complex (75-R Part B),<br/>Power House Chowk, Model Town, Rohtak, Haryana 124001</div><div style="font-size:26px;font-weight:800;color:#6ee7b7;margin-top:8px">www.dreamzpower.com</div></div></div>';
    } else {
      host.innerHTML='<div class="card3d" id="c3d"><div class="badge">'+esc(s.transition||'TREND CUT')+'</div><div class="hero">'+esc(s.textOnScreen||'')+'</div><div class="accent-box">'+(idx+1)+' / '+SHOTS.length+'</div></div>';
    }
  }
  fl.style.opacity=(idx>0&&lt<0.15)?((1-lt/0.15)*0.65).toFixed(3):'0';
  const c=document.getElementById('c3d');
  if(c){
    const p=clamp(lt/0.42,0,1), k=eob(p);
    // TRUE 3D perspective card fly-in + gentle floating tilt!
    const rotY=(idx%2===0?1:-1)*((1-k)*38 + Math.sin(lt*2.2)*3);
    const rotX=(1-k)*18 + Math.cos(lt*1.7)*2;
    c.style.opacity=clamp(lt/0.18,0,1).toFixed(3);
    c.style.transform='translateY('+(60*(1-k)).toFixed(1)+'px) rotateY('+rotY.toFixed(1)+'deg) rotateX('+rotX.toFixed(1)+'deg) scale('+(0.88+0.12*k).toFixed(3)+')';
  }
  const ch=CHUNKS.find(x=>t>=x.start-0.08&&t<=x.end);
  caps.innerHTML=ch?ch.words.map(w=>{const on=t>=w.start-0.04&&t<=w.end+0.08;return'<span class="cw '+(on?'on':'')+'" style="'+(on?'transform:scale(1.12) rotate(-1deg)':'')+'">'+esc(w.word)+'</span>';}).join(''):'';
};
window.__seekTo(0);
</script>
</body>
</html>`;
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

  const lang = argVal('lang', 'german');
  const refPath = argVal('ref', '');
  const audio = argVal('audio', '');
  const voice = argVal('voice', 'en-US-AndrewMultilingualNeural');
  const planOnly = hasFlag('plan-only');

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outDir = path.join(PROJECT_ROOT, 'output', `trend-${lang}-${stamp}`);
  fs.mkdirSync(outDir, { recursive: true });

  let blueprint;
  let shotsRaw;
  let modeLabel;

  if (refPath) {
    console.log(`\n🎥 DECONSTRUCTING REFERENCE VIDEO: ${refPath}`);
    const stats = await analyzeLocalReferenceVideo(refPath);
    console.log(`   ✓ Duration: ${stats.durationSec}s | Detected ${stats.cutTimestamps.length} cuts (avg ${stats.avgCutSec}s/cut)`);
    blueprint = await deconstructReference({ referenceDescription: path.basename(refPath), languageId: lang, technicalStats: stats, academy, settings });
    shotsRaw = blueprint.shotByShot || [];
    modeLabel = 'REFERENCE_CLONE';
  } else if (audio) {
    console.log(`\n🎵 ENGINEERING REEL AROUND TRENDING AUDIO: "${audio}"`);
    blueprint = await buildFromAudio({ audioName: audio, languageId: lang, academy, settings });
    shotsRaw = (blueprint.timeline || []).map((t) => ({ textOnScreen: t.textOnScreen, narration: cleanSpoken(t.narration || t.textOnScreen), transition: t.transition }));
    modeLabel = 'AUDIO_TREND';
  } else {
    console.log(`\n🔥 RESEARCHING LATEST TRENDING REELS FOR: ${lang.toUpperCase()}`);
    const res = await researchTrendingReels({ languageId: lang, academy, settings });
    blueprint = { ...res.trends[0], providerUsed: res.providerUsed, languageId: res.languageId, languageName: res.languageName };
    shotsRaw = (blueprint.timeline || []).map((t) => ({ textOnScreen: t.textOnScreen, narration: cleanSpoken(t.narration || t.textOnScreen), transition: t.transition }));
    modeLabel = 'TREND_RESEARCH';
  }

  fs.writeFileSync(path.join(outDir, 'blueprint.json'), JSON.stringify({ mode: modeLabel, blueprint }, null, 2), 'utf-8');
  if (blueprint.dreamzLinkedinPost || blueprint.linkedinCopyPaste) {
    fs.writeFileSync(path.join(outDir, 'linkedin-copy-paste.txt'), blueprint.dreamzLinkedinPost || blueprint.linkedinCopyPaste, 'utf-8');
  }
  console.log(`   ✓ Mode: ${modeLabel} | AI: ${blueprint.providerUsed}`);
  console.log(`   ✓ Blueprint & copy-paste LinkedIn post saved in: ${outDir}`);

  if (planOnly) return;

  const theme = LANG_THEMES[blueprint.languageId] || LANG_THEMES.german;
  const fullScript = cleanSpoken(shotsRaw.map((s) => s.narration || s.textOnScreen || '').filter(Boolean).join(' ')) + ` Comment ${theme.ctaWord} for a free demo class, or visit dreamzpower.com.`;
  const voiceMp3 = path.join(outDir, 'voice.mp3');
  const voiceM4a = path.join(outDir, 'voice.m4a');
  const bgmPath = path.join(outDir, 'mood_bgm.m4a');
  const wordsJson = path.join(outDir, 'words.json');

  const { stdout: ttsOut } = await execFileAsync(PY_BIN, [TTS_SCRIPT, fullScript, voice, '+10%', voiceMp3, wordsJson]);
  const ttsMeta = JSON.parse(ttsOut.trim().split('\n').pop());
  const { words } = JSON.parse(fs.readFileSync(wordsJson, 'utf-8'));

  await execFileAsync('ffmpeg', ['-y', '-i', voiceMp3, '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-ac', '2', voiceM4a]);
  const { stdout: durOut } = await execFileAsync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', voiceM4a]);
  const totalDur = Number.parseFloat(durOut.trim()) + 1.1;
  const totalFrames = Math.ceil(totalDur * FPS);
  await createMoodMusicBed(totalDur, bgmPath);

  const count = shotsRaw.length + 1; // +1 CTA outro
  const shots = shotsRaw.map((s, i) => ({
    ...s,
    start: (i / count) * totalDur,
    end: ((i + 1) / count) * totalDur,
    videoFile: i % 2 === 0 ? theme.brollPlan[i % theme.brollPlan.length] : null,
    photoFile: theme.photos[i % theme.photos.length],
    isCta: false
  }));
  shots.push({ start: ((count - 1) / count) * totalDur, end: totalDur, photoFile: theme.photos[0], isCta: true });

  const brollMp4 = path.join(outDir, 'base.mp4');
  await buildBrollBase(shots, outDir, brollMp4);

  const logoUri = b64File(path.join(PUBLIC_DIR, 'dreamz-logo-dark.png'), 'image/png');
  const htmlPath = path.join(outDir, 'overlay3d.html');
  fs.writeFileSync(htmlPath, build3DOverlayHtml({ totalDur, words, shots, theme, logoUri }), 'utf-8');

  const port = 9800 + Math.floor(Math.random() * 150);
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

  const finalMp4 = path.join(outDir, `dreamz-trend-${blueprint.languageId}.mp4`);
  const ffmpeg = spawn('ffmpeg', [
    '-y', '-i', brollMp4, '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(FPS), '-i', '-', '-i', voiceM4a, '-i', bgmPath,
    '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1[vout];[2:a]volume=1.08[va];[3:a]volume=0.85[ba];[va][ba]amix=inputs=2:duration=first:dropout_transition=1[aout]',
    '-map', '[vout]', '-map', '[aout]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'fast', '-crf', '19', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', finalMp4
  ], { stdio: ['pipe', 'ignore', 'pipe'] });

  console.log(`🎥 Compositing ${totalFrames} live 3D 30fps frames over HD video B-roll…`);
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
  for (let i = 0; i < shots.length; i++) { const seg = path.join(outDir, `b_${i}.mp4`); if (fs.existsSync(seg)) fs.unlinkSync(seg); }

  console.log(`\n✅ 3D TREND REEL READY: ${finalMp4} (voice: ${ttsMeta.voice})\n   LinkedIn post: ${path.join(outDir, 'linkedin-copy-paste.txt')}\n`);
}

main().catch((err) => { console.error('❌ Trend agent failed:', err); process.exit(1); });
