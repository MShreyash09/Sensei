import test from "node:test";
import assert from "node:assert/strict";
import {
  discussionTerms,
  relevant,
  claimSchema,
  allowed,
  normalize,
  review,
} from "./src/lib/investigate.ts";
const rate = (value) => ({
  type: "PER_CALL",
  amount: { value, currency: "USD" },
});
const info = (price) => ({
  input: { body: { properties: { query: {} } } },
  price,
});
test("claim size bounds", () => {
  for (const s of ["  ", "x".repeat(241)])
    assert.equal(claimSchema.safeParse(s).success, false);
});
test("reject unknown schemas and expensive tiers", () => {
  assert.ok(allowed(info(rate(0.008)), 0.05));
  assert.ok(!allowed(info(rate(0.008)), 0));
  assert.ok(
    !allowed(
      info({
        type: "TIERED",
        default: rate(0),
        tiers: [{ price: rate(0.07) }],
      }),
      0.05,
    ),
  );
  assert.ok(!allowed({}, 0.05));
});
const row = {
  title: "Light",
  content: "A test passage",
  url: "https://example.com/doc",
};
test("deduplicate, block unsafe links and reject spoofed social domains", () => {
  assert.equal(
    normalize("Web", [
      row,
      { ...row, url: row.url + "#abc" },
      { ...row, url: "javascript:alert(0)" },
    ]).length,
    1,
  );
  assert.equal(
    normalize("Reddit", [{ ...row, url: "https://reddit.com.fake/" }]).length,
    0,
  );
});
const data = {
  assessment: "Needs context",
  summary: "Check the boundary.",
  citations: [0],
};
test("read fenced JSON and bind citations to returned web sources", () => {
  const refs = normalize("Web", [row]);
  assert.equal(
    review("```json\n" + JSON.stringify(data) + "\n```", refs).sources[0].url,
    row.url,
  );
});
test("reject social or missing evidence as citations", () => {
  for (const refs of [[], [{ kind: "Reddit" }]])
    assert.throws(() => review(JSON.stringify(data), refs));
});

test("filter unrelated discussions using context", () => {
  const terms = discussionTerms(
    "A black hole is a super-dense point in space where gravity is strong",
  );
  assert.deepEqual(terms, ["black", "hole", "gravity"]);
  assert.ok(!relevant(terms, "Black Hole Superette album"));
  assert.ok(relevant(terms, "Gravity inside black holes"));
});
