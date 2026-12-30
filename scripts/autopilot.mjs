import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ACADEMY } from '../lib/academy.mjs';
import { loadDb } from '../lib/store.mjs';
import { generateOmnichannelPack, generateResearchRadar, generateSpicyComment } from '../lib/ai-engine.mjs';
import { buildStoryboard, renderVideoFromStoryboard } from '../lib/video-studio.mjs';
import { uploadYouTubeVideo } from '../lib/connectors.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');

function parseArg(name, fallback = '') {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

const hasFlag = (name) => process.argv.includes(`--${name}`);

async function main() {
  const db = loadDb();
  const academy = db.academy || DEFAULT_ACADEMY;
  const aiOverride = parseArg('ai', '');
  const settings = {
    ...(db.settings || {}),
    ...(aiOverride ? { aiProvider: aiOverride } : {})
  };

  const langArg = parseArg('lang', 'ielts');
  const modeArg = parseArg('mode', 'both'); // short | long | both
  const shouldUpload = hasFlag('upload');
  const privacy = parseArg('privacy', 'private');

  const radar = generateResearchRadar(academy, langArg);
  const picked = radar[0] || generateResearchRadar(academy, 'all')[0];
  const topic = parseArg('topic', picked.topic);
  const languageId = picked.languageId || langArg;

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const outDir = path.join(PROJECT_ROOT, 'output', `autopilot-${stamp}`);
  fs.mkdirSync(outDir, { recursive: true });

  console.log(`\n🚀 DREAMZ Language Academy — FULL AUTOPILOT`);
  console.log(`   Topic: ${topic}`);
  console.log(`   Course: ${languageId} | Videos: ${modeArg} | Upload: ${shouldUpload ? `YES (${privacy})` : 'LOCAL MP4 ONLY'}\n`);

  // 1) Generate all 7 platform assets + LinkedIn contrarian comment
  const pack = await generateOmnichannelPack({ topic, languageId, angle: 'contrarian', academy, settings });
  const liComment = await generateSpicyComment({
    platform: 'linkedin',
    targetCompany: 'EdTech & Coaching Industry',
    targetPostText: topic,
    style: 'contrarian',
    languageId,
    academy,
    settings
  });

  // 2) Render real MP4 videos (script -> voiceover Rishi en_IN -> Chrome HTML slides -> ffmpeg edit)
  const videos = [];
  const formats = modeArg === 'both' ? ['short', 'long'] : [modeArg];

  for (const fmt of formats) {
    console.log(`🎬 Directing & editing ${fmt.toUpperCase()} video…`);
    const storyboard = buildStoryboard(topic, languageId, fmt, academy);
    const rendered = await renderVideoFromStoryboard({
      storyboard,
      academy,
      outDir,
      filenameBase: `dreamz-${fmt}-${languageId}`,
      voice: parseArg('voice', 'en-US-AndrewMultilingualNeural')
    });
    console.log(`   ✓ Rendered: ${rendered.filePath} (${rendered.durationSec}s, ${(rendered.sizeBytes / 1024 / 1024).toFixed(2)} MB, voice: ${rendered.voice})`);

    let uploadResult = null;
    if (shouldUpload) {
      console.log(`   ⬆ Uploading ${fmt} to YouTube (@DreamzLanguageAcademy)…`);
      const ytMeta = fmt === 'short' ? pack.youtube_short : pack.youtube_long;
      uploadResult = await uploadYouTubeVideo({
        filePath: rendered.filePath,
        title: ytMeta?.title || storyboard.title,
        description: ytMeta?.description || `${topic}\n\nDREAMZ Language Academy — Model Town, Rohtak & Online.\nCall: 8519000086 / 8708303603`,
        tags: ytMeta?.tags || ['DREAMZ Language Academy', 'Rohtak', languageId],
        privacyStatus: privacy
      }, settings);
      console.log(`   ${uploadResult.ok ? '✅' : '⚠️'} ${uploadResult.message}`);
    }

    videos.push({ ...rendered, title: storyboard.title, uploadResult });
  }

  // 3) Save clean ready-to-post bundle
  const md = [
    `# DREAMZ Language Academy — Autopilot Output (${stamp})`,
    `**Topic:** ${topic}`,
    `**AI Provider:** ${pack.providerUsed}`,
    ``,
    `## LinkedIn Personal\n${pack.linkedin_personal.body}`,
    `## LinkedIn Company\n${pack.linkedin_company.body}`,
    `## LinkedIn Hot-Take Comment\n${liComment.variants[0]?.text || ''}`,
    `## X Company (@DreamzLanguageAcademy)\n${pack.x_company.body}\n\nIntent URL: ${pack.x_company.intentUrl}`,
    `## Google Business Profile (SEO/GEO/AEO: ${pack.gbp.seoAudit?.score || 0}/100)\n${pack.gbp.body}`,
    `## YouTube Long-Form\n**Title:** ${pack.youtube_long.title}\n\n${pack.youtube_long.description}`,
    `## YouTube Short\n**Title:** ${pack.youtube_short.title}\n\n${pack.youtube_short.description}`,
    `## Rendered MP4 Videos`,
    ...videos.map((v) => `- **${v.format.toUpperCase()}:** \`${v.filePath}\` (${v.durationSec}s, ${v.width}x${v.height})${v.uploadResult?.videoUrl ? ` → ${v.uploadResult.videoUrl}` : ''}`)
  ].join('\n\n---\n\n');

  fs.writeFileSync(path.join(outDir, 'posts.md'), md, 'utf-8');
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ topic, languageId, providerUsed: pack.providerUsed, videos, pack, liComment }, null, 2), 'utf-8');

  console.log(`\n✅ FULL AUTOPILOT COMPLETE!`);
  console.log(`   Folder: ${outDir}`);
  console.log(`   Posts bundle: ${path.join(outDir, 'posts.md')}\n`);
}

main().catch((err) => {
  console.error('❌ Autopilot failed:', err);
  process.exit(1);
});
