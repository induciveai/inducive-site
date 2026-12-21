import { chromium } from 'playwright';
const b = await chromium.launch();
for (const w of [1440, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  await p.goto('http://127.0.0.1:4173/lead-response/', { waitUntil: 'networkidle' });
  for (const id of ['cost','voicemail','proof','alternatives','offer','price','faq','start']) {
    await p.locator('#'+id).screenshot({ path: `/tmp/crop-${w}-${id}.png` });
  }
}
await b.close();
