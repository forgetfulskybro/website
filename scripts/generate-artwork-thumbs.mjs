import { readdir, mkdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const PUBLIC_DIR = path.resolve("public");
const OUT_DIR = path.join(PUBLIC_DIR, "thumbnails");
const MAX_SIZE = 480;
const QUALITY = 70;
const CONCURRENCY = 4;
const RASTER = /\.(png|jpe?g|webp)$/i;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (full === OUT_DIR) continue;
      files.push(...(await walk(full)));
    } else if (RASTER.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

async function isFresh(source, target) {
  if (!existsSync(target)) return false;
  try {
    const [srcStat, outStat] = await Promise.all([stat(source), stat(target)]);
    return outStat.mtimeMs >= srcStat.mtimeMs;
  } catch {
    return false;
  }
}

async function makeThumb(source) {
  const rel = path.relative(PUBLIC_DIR, source);
  const target = path.join(OUT_DIR, `${rel}.webp`);

  if (await isFresh(source, target)) return { rel, skipped: true };

  await mkdir(path.dirname(target), { recursive: true });
  await sharp(source)
    .resize({
      width: MAX_SIZE,
      height: MAX_SIZE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: QUALITY })
    .toFile(target);

  const [srcStat, outStat] = await Promise.all([stat(source), stat(target)]);
  return { rel, skipped: false, before: srcStat.size, after: outStat.size };
}

const sources = await walk(PUBLIC_DIR);

let created = 0;
let skipped = 0;
let before = 0;
let after = 0;
let failed = 0;

const queue = [...sources];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    for (let source = queue.shift(); source; source = queue.shift()) {
      try {
        const result = await makeThumb(source);
        if (result.skipped) {
          skipped += 1;
        } else {
          created += 1;
          before += result.before;
          after += result.after;
        }
      } catch (err) {
        failed += 1;
        console.warn(`  skipped ${path.relative(PUBLIC_DIR, source)}: ${err.message}`);
      }
    }
  })
);

const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1);
console.log(
  `[artwork-thumbs] ${created} thumbnails generated, ${skipped} up to date` +
    (created ? ` (${mb(before)}MB -> ${mb(after)}MB)` : "") +
    (failed ? `, ${failed} failed` : "")
);
