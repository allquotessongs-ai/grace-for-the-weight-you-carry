import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the complete devotional", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Grace for the Weight You Carry<\/title>/i);
  assert.match(html, /A Morning Devotional for Rochelle/);
  assert.match(html, /Come to me, all you who are weary and burdened/);
  assert.match(html, /Matthew 11:28–30/);
  assert.match(html, /God is our refuge and strength/);
  assert.match(html, /Psalm 46:1/);
  assert.match(html, /Rochelle, you are allowed to be tired/);
  assert.match(html, /What burden can you give to Jesus before you begin today/);
  assert.match(html, /Give me today’s reminder/);
  assert.match(html, /A prayer for your shift/);
  assert.match(html, /Go with me as I enter the hospital/);
  assert.match(html, /Play Gratitude/);
  assert.match(html, /gratitude-brandon-lake\.mp3/);
  assert.match(html, /Open a hidden message for Rochelle/);
  assert.match(html, /I love you, Rochelle/);
  assert.match(html, /From Raheed/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/);
});

test("includes device-only reflection and accessible interaction safeguards", async () => {
  const [page, css] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(page, /rochelle-devotional-reflection-v1/);
  assert.match(page, /window\.localStorage\.setItem/);
  assert.match(page, /window\.localStorage\.removeItem/);
  assert.match(page, /JSON\.parse/);
  assert.match(page, /navigator\.clipboard/);
  assert.match(page, /role="status"/);
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /IntersectionObserver/);
  assert.match(page, /HTMLAudioElement/);
  assert.match(page, /audio\.play\(\)/);
  assert.match(page, /audio\.volume/);
  assert.match(page, /attemptAutoplay/);
  assert.match(page, /Music will begin after your first tap or keypress\./);
  assert.match(page, /window\.addEventListener\("pointerdown", unlockMusic\)/);
  assert.match(page, /window\.addEventListener\("keydown", unlockMusic\)/);
  assert.doesNotMatch(page, /AudioContext/);
  assert.match(page, /aria-pressed=\{musicPlaying\}/);
  assert.match(page, /swanFlying/);
  assert.match(page, /I love you, Rochelle/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /@keyframes swan-flight/);
  assert.match(css, /@media \(max-width: 560px\)/);

  await access(new URL("../public/hero-dawn.png", import.meta.url));
  await access(new URL("../public/audio/gratitude-brandon-lake.mp3", import.meta.url));
  await assert.rejects(access(new URL("../app/_sites-preview", import.meta.url)));
});
