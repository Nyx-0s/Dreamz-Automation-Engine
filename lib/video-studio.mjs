import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DEFAULT_VOICE = 'Rishi'; // Crisp Indian English built into macOS!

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
          tag: 'STOP SCROLLING',
          accent: '#f59e0b',
          headline: cleanTopic,
          bullets: [`${lang.name} • ${lang.exam}`],
          narration: `Stop scrolling. If you are preparing for ${lang.exam}, listen closely. ${cleanTopic}.`
        },
        {
          tag: 'THE REAL PROBLEM',
          accent: '#ef4444',
          headline: 'Silent study kills real fluency',
          bullets: ['Too many PDFs', 'Zero live speaking pressure', 'Repeating the same mistakes'],
          narration: `Here is the real problem. Most students read PDFs silently and memorize tips, but never get corrected while speaking under real exam timing.`
        },
        {
          tag: 'DO THIS INSTEAD',
          accent: '#10b981',
          headline: 'The 20-Minute Daily Fix',
          bullets: ['Record a 2-minute answer out loud', 'Spot every pause & grammar slip', 'Repeat cleanly with real feedback'],
          narration: `Do this instead for twenty minutes every day. Record your answer out loud, spot every pause and grammar slip, and repeat it with direct mentor feedback.`
        },
        {
          tag: 'OFFLINE + ONLINE',
          accent: '#6366f1',
          headline: `Join ${academy.name}`,
          bullets: [`Model Town, ${academy.city}`, 'Live Online Classes India', 'Call: 8519000086 / 8708303603'],
          narration: `Want real feedback on your ${lang.short} prep? Join DREAMZ Language Academy offline in Model Town Rohtak or live online. Call 8 5 1 9, 0 0 0, 0 8 6, or comment your target score below.`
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
        accent: '#6366f1',
        headline: cleanTopic,
        bullets: [lang.exam, 'Offline: Model Town, Rohtak', 'Live Online Pan-India'],
        narration: `Welcome to DREAMZ Language Academy. Today we are breaking down a critical question for every ${lang.name} student: ${cleanTopic}.`
      },
      {
        tag: 'PART 1 • THE MYTH',
        accent: '#ef4444',
        headline: 'Why 80% of learners stay stuck at average scores',
        bullets: ['Passive watching feels productive', 'Memorized templates sound robotic', 'No personalized error log'],
        narration: `First, let us kill the biggest myth. Watching hours of tips and saving fifty PDFs feels productive, but under real ${lang.exam} pressure, memorized templates collapse fast.`
      },
      {
        tag: 'PART 2 • STEP ONE',
        accent: '#f59e0b',
        headline: 'Diagnose your exact bottleneck in Week 1',
        bullets: ['Speaking rhythm & pauses', 'Pronunciation clarity', 'Vocabulary vs usable fluency'],
        narration: `Step one in the DREAMZ system is an honest diagnostic. Stop guessing whether you need harder words or clearer sentence control. Fix the exact bottleneck stealing marks.`
      },
      {
        tag: 'PART 3 • STEP TWO',
        accent: '#10b981',
        headline: 'Switch from passive input to active daily output',
        bullets: ['20 min daily timed speaking', 'Immediate correction loops', 'Real-world roleplay practice'],
        narration: `Step two is active output. Just twenty minutes a day of timed speaking, immediate correction, and real-world roleplay beats six months of silent textbook reading.`
      },
      {
        tag: 'PART 4 • STEP THREE',
        accent: '#8b5cf6',
        headline: 'Simulate real exam pressure BEFORE exam day',
        bullets: ['Timed weekly mock tests', 'Detailed band / score feedback', 'Track improvement every week'],
        narration: `Step three is timed mock pressure. When you face real ${lang.exam} timing every week in a small batch, nervousness turns into predictable performance.`
      },
      {
        tag: 'START TODAY',
        accent: '#22c55e',
        headline: `Book Your Free ${lang.short} Demo Class`,
        bullets: ['Dhouchak Complex, Power House Chowk, Model Town, Rohtak', 'Live Online Interactive Batches', 'Call / WhatsApp: +91-8519000086 | +91-8708303603'],
        narration: `Ready for structured mentorship and real results? Visit DREAMZ Language Academy near Power House Chowk in Model Town Rohtak, or join our live online batches from anywhere in India. Call 8 5 1 9, 0 0 0, 0 8 6, or visit dreamzpower.com today.`
      }
    ]
  };
}

function renderSlideHtml(scene, idx, total, format, academy) {
  const isShort = format === 'short';
  const progress = Math.round(((idx + 1) / total) * 100);
  const accent = scene.accent || '#6366f1';

  const bulletsHtml = (scene.bullets || []).map((b) => `
    <div class="bullet">
      <span class="b-dot" style="background:${accent}"></span>
      <span>${escHtml(b)}</span>
    </div>
  `).join('');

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
      radial-gradient(circle at 15% 18%, ${accent}38, transparent 42%),
      radial-gradient(circle at 85% 82%, #6366f130, transparent 45%),
      linear-gradient(145deg, #070b14 0%, #0d1526 55%, #070b14 100%);
    color: #f8fafc;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: ${isShort ? '88px 72px 84px' : '64px 96px 56px'};
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 18px;
  }
  .logo {
    width: ${isShort ? 74 : 62}px;
    height: ${isShort ? 74 : 62}px;
    border-radius: 18px;
    background: linear-gradient(135deg, #6366f1, #8b5cf6);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 900;
    font-size: ${isShort ? 40 : 34}px;
    box-shadow: 0 12px 36px rgba(99,102,241,0.45);
  }
  .brand-name { font-size: ${isShort ? 32 : 28}px; font-weight: 800; letter-spacing: 0.04em; }
  .brand-sub { font-size: ${isShort ? 22 : 19}px; color: #94a3b8; font-weight: 500; }
  .counter {
    font-size: ${isShort ? 26 : 22}px;
    color: #cbd5e1;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.14);
    padding: 12px 24px;
    border-radius: 999px;
    font-weight: 700;
  }
  .center {
    display: flex;
    flex-direction: column;
    gap: ${isShort ? 44 : 30}px;
    margin: auto 0;
  }
  .tag {
    display: inline-flex;
    align-self: flex-start;
    font-size: ${isShort ? 26 : 21}px;
    font-weight: 800;
    letter-spacing: 0.12em;
    color: #fff;
    background: ${accent};
    padding: 12px 28px;
    border-radius: 999px;
    box-shadow: 0 10px 30px ${accent}55;
  }
  .headline {
    font-size: ${isShort ? 80 : 72}px;
    font-weight: 900;
    line-height: 1.08;
    letter-spacing: -0.025em;
    max-width: ${isShort ? '940px' : '1480px'};
  }
  .bullets {
    display: flex;
    flex-direction: column;
    gap: ${isShort ? 22 : 16}px;
    margin-top: 8px;
  }
  .bullet {
    display: flex;
    align-items: center;
    gap: 20px;
    font-size: ${isShort ? 36 : 30}px;
    font-weight: 600;
    color: #e2e8f0;
    background: rgba(15, 23, 42, 0.72);
    border: 1px solid rgba(148, 163, 184, 0.22);
    padding: ${isShort ? '24px 30px' : '18px 28px'};
    border-radius: 20px;
  }
  .b-dot {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .caption-box {
    background: rgba(2, 6, 23, 0.72);
    border-left: 6px solid ${accent};
    padding: ${isShort ? '24px 28px' : '18px 26px'};
    border-radius: 14px;
    font-size: ${isShort ? 29 : 23}px;
    color: #cbd5e1;
    line-height: 1.42;
    margin-bottom: 24px;
  }
  .progress-bg {
    width: 100%;
    height: 10px;
    border-radius: 999px;
    background: rgba(255,255,255,0.1);
    overflow: hidden;
    margin-bottom: 20px;
  }
  .progress-fill {
    width: ${progress}%;
    height: 100%;
    background: linear-gradient(90deg, ${accent}, #6366f1);
  }
  .footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: ${isShort ? 24 : 21}px;
    color: #94a3b8;
    font-weight: 600;
  }
  .footer strong { color: #f1f5f9; }
</style>
</head>
<body>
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
    <div class="bullets">${bulletsHtml}</div>
  </div>

  <div>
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

async function synthesizeAudio(text, aiffPath, m4aPath, voice = DEFAULT_VOICE) {
  await execFileAsync('/usr/bin/say', ['-v', voice, '-r', '172', '-o', aiffPath, text]);
  await execFileAsync('ffmpeg', [
    '-y',
    '-i', aiffPath,
    '-c:a', 'aac',
    '-b:a', '128k',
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
  return Math.max(1.5, Number.parseFloat(stdout.trim()) + 0.35);
}

export async function renderVideoFromStoryboard({ storyboard, academy, outDir, filenameBase, voice = DEFAULT_VOICE }) {
  fs.mkdirSync(outDir, { recursive: true });
  const workDir = path.join(outDir, `_work_${filenameBase}`);
  fs.mkdirSync(workDir, { recursive: true });

  const segmentPaths = [];
  let totalDuration = 0;

  for (let i = 0; i < storyboard.scenes.length; i++) {
    const scene = storyboard.scenes[i];
    const htmlPath = path.join(workDir, `scene_${i}.html`);
    const pngPath = path.join(workDir, `scene_${i}.png`);
    const aiffPath = path.join(workDir, `scene_${i}.aiff`);
    const m4aPath = path.join(workDir, `scene_${i}.m4a`);
    const segPath = path.join(workDir, `seg_${i}.mp4`);

    fs.writeFileSync(htmlPath, renderSlideHtml(scene, i, storyboard.scenes.length, storyboard.format, academy), 'utf-8');
    await renderHtmlToPng(htmlPath, pngPath, storyboard.width, storyboard.height);
    const dur = await synthesizeAudio(scene.narration, aiffPath, m4aPath, voice);
    totalDuration += dur;

    const fadeOutStart = Math.max(0.1, dur - 0.3);
    const vf = `format=yuv420p,fade=t=in:st=0:d=0.25,fade=t=out:st=${fadeOutStart.toFixed(2)}:d=0.25`;
    await execFileAsync('ffmpeg', [
      '-y',
      '-loop', '1',
      '-i', pngPath,
      '-i', m4aPath,
      '-vf', vf,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '22',
      '-r', '30',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-t', dur.toFixed(2),
      '-shortest',
      segPath
    ]);
    segmentPaths.push(segPath);
  }

  const concatList = path.join(workDir, 'concat.txt');
  fs.writeFileSync(concatList, segmentPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'), 'utf-8');

  const finalPath = path.join(outDir, `${filenameBase}.mp4`);
  await execFileAsync('ffmpeg', [
    '-y',
    '-f', 'concat',
    '-safe', '0',
    '-i', concatList,
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-movflags', '+faststart',
    finalPath
  ]);

  // Clean intermediate work files to save disk space
  fs.rmSync(workDir, { recursive: true, force: true });

  const stat = fs.statSync(finalPath);
  return {
    filePath: finalPath,
    format: storyboard.format,
    width: storyboard.width,
    height: storyboard.height,
    durationSec: Number(totalDuration.toFixed(1)),
    sizeBytes: stat.size,
    sceneCount: storyboard.scenes.length,
    voice
  };
}
