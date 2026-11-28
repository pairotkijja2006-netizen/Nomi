// Strips the "Nomi" wordmark from the original mascot artwork and exports
// trimmed, transparent assets. Run with: node scripts/extract-mascot.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(root, "assets/nomi-original.png");
const ALPHA_THRESHOLD = 10;
const PADDING = 12;

async function main() {
  const { data, info } = await sharp(SRC)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;

  // Label connected regions of visible pixels.
  const labels = new Int32Array(w * h).fill(-1);
  const comps = [];
  for (let i = 0; i < w * h; i++) {
    if (labels[i] >= 0 || data[i * 4 + 3] <= ALPHA_THRESHOLD) continue;
    const id = comps.length;
    const stack = [i];
    labels[i] = id;
    const c = { id, n: 0, minx: w, maxx: 0, miny: h, maxy: 0 };
    while (stack.length) {
      const p = stack.pop();
      const x = p % w;
      const y = (p / w) | 0;
      c.n++;
      c.minx = Math.min(c.minx, x);
      c.maxx = Math.max(c.maxx, x);
      c.miny = Math.min(c.miny, y);
      c.maxy = Math.max(c.maxy, y);
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= w * h || Math.abs((q % w) - x) > 1) continue;
        if (labels[q] < 0 && data[q * 4 + 3] > ALPHA_THRESHOLD) {
          labels[q] = id;
          stack.push(q);
        }
      }
    }
    comps.push(c);
  }

  // The character (body + hat + spoon + shadow) is by far the largest region.
  const body = comps.reduce((a, b) => (b.n > a.n ? b : a));
  // Keep the body plus anything sitting fully above its shadow line
  // (the little yellow "sparkle" strokes); drop the wordmark beneath.
  const cutoff = body.maxy;
  const keep = new Set(
    comps.filter((c) => c === body || c.maxy < cutoff - 40).map((c) => c.id),
  );

  let minx = w, maxx = 0, miny = h, maxy = 0;
  for (let i = 0; i < w * h; i++) {
    const l = labels[i];
    if (l >= 0 && keep.has(l)) {
      const x = i % w;
      const y = (i / w) | 0;
      minx = Math.min(minx, x);
      maxx = Math.max(maxx, x);
      miny = Math.min(miny, y);
      maxy = Math.max(maxy, y);
    } else {
      data[i * 4 + 3] = 0;
    }
  }

  const left = Math.max(0, minx - PADDING);
  const top = Math.max(0, miny - PADDING);
  const width = Math.min(w, maxx + PADDING) - left;
  const height = Math.min(h, maxy + PADDING) - top;

  const cleaned = sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left, top, width, height });
  const trimmed = await cleaned.png().toBuffer();

  await sharp(trimmed)
    .png({ compressionLevel: 9 })
    .toFile(path.join(root, "public/nomi-mascot.png"));

  const square = (size, background) =>
    sharp(trimmed)
      .resize(size, size, {
        fit: "contain",
        background: background ?? { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png({ compressionLevel: 9 });

  await square(256).toFile(path.join(root, "app/icon.png"));
  await sharp({
    create: { width: 180, height: 180, channels: 4, background: "#FFFCF7" },
  })
    .composite([{ input: await square(150).toBuffer(), gravity: "center" }])
    .png()
    .toFile(path.join(root, "app/apple-icon.png"));

  console.log(`Mascot extracted: ${width}x${height}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
