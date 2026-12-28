import assert from "node:assert/strict";
import { test } from "node:test";
import { isBest, pointsFor, summarize } from "../src/lib/scoring.ts";
import type { SectionConfig } from "../src/lib/types.ts";

const section = (code: SectionConfig["code"], count: number, passing: number | null): SectionConfig => ({
  code, name: code, bankId: 1, count, passing, correct: 5, wrong: 0,
});
const SKD = [section("TWK", 30, 65), section("TIU", 35, 80), section("TKP", 45, 166)];

const items = (code: string, count: number, score: number) =>
  Array.from({ length: count }, (_, i) => {
    const points = Math.min(5, Math.max(0, score - i * 5));
    return { section: code, choice: 0, points, best: points === 5 };
  });
const skd = (twk: number, tiu: number, tkp: number) =>
  summarize(SKD, [...items("TWK", 30, twk), ...items("TIU", 35, tiu), ...items("TKP", 45, tkp)], "user");

test("lolos hanya kalau ketiga subtest mencapai passing grade", () => {
  assert.equal(skd(65, 80, 166).passed, true);
  assert.equal(skd(60, 175, 225).passed, false);
  assert.equal(skd(150, 75, 225).passed, false);
  assert.equal(skd(150, 175, 165).passed, false);
});

test("nilai maksimal dan total SKD", () => {
  const result = skd(150, 175, 225);
  assert.deepEqual([result.total, result.max], [550, 550]);
});

test("TKP memakai poin opsi, TWK dan TIU memakai kunci", () => {
  const tkp = { answer: null, options: [3, 5, 1, 2, 4].map((points) => ({ text: "x", image: null, points })) };
  assert.deepEqual([0, 1, 2, 3, 4].map((c) => pointsFor(tkp, c, SKD[2])), [3, 5, 1, 2, 4]);
  assert.equal(isBest(tkp, 1, "TKP"), true);
  assert.equal(isBest(tkp, 0, "TKP"), false);

  const twk = { answer: 2, options: Array(5).fill({ text: "x", image: null }) };
  assert.equal(pointsFor(twk, 2, SKD[0]), 5);
  assert.equal(pointsFor(twk, 1, SKD[0]), 0);
  assert.equal(pointsFor(twk, null, { ...SKD[0], wrong: -1 }), 0);
});

test("SKB tanpa passing grade tidak diberi status lolos", () => {
  assert.equal(summarize([section("SKB", 80, null)], [], "time").passed, null);
});
