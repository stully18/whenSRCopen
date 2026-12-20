import test from "node:test";
import assert from "node:assert/strict";
import { snapshot, range, quick, add, scheduleReply } from "./lib/hours.js";
import { POST } from "./app/api/chat/route.js";
const holiday = "Opens Monday, Jan 4 at 7:00 AM";
const poolHoliday = "Opens Monday, Jan 4 at 9:30 AM";
for (const [time, src, pool] of [
  ["2026-12-20T18:00", "Closes 7:00 PM"],
  ["2026-12-25T12:00", holiday, poolHoliday],
  ["2026-12-28T10:00", holiday, poolHoliday],
  [
    "2027-01-09T12:00",
    "Opens Monday, Jan 11 at 7:00 AM",
    "Opens today at 2:00 PM",
  ],
  ["2027-01-23T10:00", "Closes 5:00 PM"],
  ["2027-01-02T14:00", holiday, poolHoliday],
  ["2027-01-04T09:30", "Closes 6:00 PM", "Closes 1:30 PM"],
  ["2026-12-20T19:00", "Opens Monday, Dec 21 at 7:00 AM"],
])
  test(time, () => {
    const now = snapshot(new Date(time + "-05:00"));
    for (const [key, detail] of Object.entries({ SRC: src, pool }))
      if (detail)
        assert.deepEqual(now[key], {
          open: detail.startsWith("Closes"),
          detail,
        });
    if (time.startsWith("2027-01-09"))
      assert.equal(range("pool", now.day), "2:00 PM – 5:00 PM");
    for (let i = 0; i < 5; i++) assert.ok(quick(i, now));
  });
test("AJ validation, provider quota fallback, redirects and throttling", async (t) => {
  process.env.OPENROUTER_API_KEY = "test";
  const mock = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 429 }),
  );
  const ask = (question) =>
    POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        body: JSON.stringify({ question }),
      }),
    );
  assert.equal((await ask("x".repeat(321))).status, 400);
  assert.match(
    (await (await ask("guest passes")).json()).answer,
    /609-896-7716/,
  );
  for (let i = 0; i < 6; i++)
    assert.match(
      (await (await ask("What are the weekend swim times?")).json()).answer,
      /Coppola Pool/,
    );
  assert.equal((await ask("What are the weekend swim times?")).status, 429);
  assert.equal((await ask("when are they open tomorrow")).status, 200);
  assert.equal(mock.mock.callCount(), 6);
  assert.equal(
    JSON.parse(mock.mock.calls[0].arguments[1].body).model,
    "openrouter/free",
  );
});

test("Pool holiday closure covers every day and AJ gives the correct reopening", () => {
  for (let i = 0; i < 11; i++) {
    assert.equal(range("pool", add("2026-12-24", i)), "Closed");
  }
  assert.match(quick(4, snapshot(new Date("2026-12-28T15:00Z"))),
    /Coppola Pool reopens Monday, Jan 4 at 9:30 AM/);
});

test("Typed follow-ups after the next week suggestion", () => {
  const now = snapshot(new Date("2026-12-20T18:00Z"));
  const history = ["What are the hours next week?"];
  const question = "we nis the pool and src open again";
  const answer = scheduleReply(question, history, now);
  assert.match(answer, /SRC reopens Monday, Jan 4 at 7:00 AM/);
  assert.match(answer, /Pool reopens Monday, Jan 4 at 9:30 AM/);
  const tomorrow = scheduleReply("when are they open tomorrow", [...history, question], now);
  assert.match(tomorrow, /Monday, Dec 21.*7:00 AM – 10:00 PM.*9:30 AM – 1:30 PM/);
});

test("AJ keeps swim and SRC times separate on named dates", () => {
  const now = snapshot(new Date("2026-12-20T18:00Z"));
  for (const q of ["Can I swim at noon on January 4 2027?", "What are Coppola Pool hours on January 4, 2027?"])
    assert.match(scheduleReply(q, [], now), /SRC: 7:00 AM – 6:00 PM. Coppola Pool: 9:30 AM – 1:30 PM/);
});

test("Typed schedule questions go to OpenRouter before local fallback", async t => {
  process.env.OPENROUTER_API_KEY = "test";
  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ choices: [{ message: { content: "BREAK" } }] }),
  );
  const response = await POST(new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "x-forwarded-for": "192.0.2.45" },
    body: JSON.stringify({
      question: "we nis the pool and src open again",
      previous: ["What are the hours next week?"],
    }),
  }));
  const data = await response.json();
  assert.equal(mock.mock.callCount(), 1);
  assert.equal(data.source, "openrouter");
  assert.match(data.answer, /Jan 4 at 9:30 AM/);
});

test("AJ handles clock, month remainder, ordinal and inclusive range after next week", () => {
  const now = snapshot(new Date("2026-12-20T18:00Z"));
  const previous = ["What are the hours next week?"];
  function ask(q) {
    const answer = scheduleReply(q, previous.slice(-3), now);
    previous.push(q);
    return answer;
  }
  assert.match(ask("what time is it"), /1:00 PM Eastern/);
  const dec = ask("what is the scheudle for the rest of decmeber");
  assert.match(dec, /Dec 20/);
  assert.match(dec, /Dec 24 – Dec 31 · SRC and pool: Closed/);
  assert.match(ask("what aobut he 28th"), /Dec 28, 2026.*Closed.*Closed/);
  const jan = ask("what is the scheudle for january 3rd through 23rd");
  assert.match(jan, /Jan 3 · SRC and pool: Closed/);
  assert.match(jan, /Jan 23 · SRC: 9:00 AM – 5:00 PM, pool: 2:00 PM – 5:00 PM/);
  assert.doesNotMatch(jan, /Dec|Jan 24/);
});

test("AJ answers the three follow-ups even if the model returns prose", async t => {
  const now = snapshot(new Date("2026-12-20T18:50:00Z"));
  const questions = ["ca i call the src tonight at 9", "what is your name", "is src open right now"];
  const previous = ["When do you close today?", "when is src open frorm december 23rdto januarty 5th", "how much is msmebrship"];
  const offline = questions.map(q => scheduleReply(q, previous, now));
  assert.match(offline[0], /closed at 9:00 PM.*7:00 PM.*609-896-7716/);
  assert.match(offline[1], /I’m AJ/);
  assert.match(offline[2], /SRC: Open now.*7:00 PM.*Pool: Closed.*2:00 PM/);
  process.env.OPENROUTER_API_KEY = "test";
  const replies = ["Here is my answer", '{"selector":"name"}', "**now**."];
  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ choices: [{ finish_reason: "stop", message: { content: replies.shift() } }] }));
  for (const [i, question] of questions.entries()) {
    const result = await POST(new Request("http://localhost/api/chat", {
      method: "POST", headers: { "x-forwarded-for": "192.0.2.46" },
      body: JSON.stringify({ question, previous: previous.slice(-3) }),
    }));
    const data = await result.json();
    assert.equal(data.source, i === 0 ? "schedule" : "openrouter");
    assert.match(data.answer, [/9:00 PM/, /I’m AJ/, /SRC: .*Coppola Pool:/][i]);
    previous.push(question);
  }
  assert.equal(mock.mock.callCount(), 3);
});

test("AJ retries unresolved interpretations once and renders only schedule facts", async t => {
  process.env.OPENROUTER_API_KEY = "test";
  const replies = ["UNKNOWN", '{"selector":"2026-12-25"}', "Open all night", "2027-01-04", "", "Open all night"];
  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ choices: [{ finish_reason: "stop", message: { content: replies.shift() } }] }));
  const ask = async question => (await POST(new Request("http://localhost/api/chat", {
    method: "POST", headers: { "x-forwarded-for": "192.0.2.50" },
    body: JSON.stringify({ question, previous: ["Can I swim laps?"] }),
  }))).json();
  const christmas = await ask("Could I get some laps in on Christmas Day 2026?");
  assert.match(christmas.answer, /Dec 25, 2026.*SRC: Closed.*Pool: Closed/);
  assert.equal(mock.mock.callCount(), 2);
  const retry = JSON.parse(mock.mock.calls[1].arguments[1].body);
  assert.equal(retry.response_format.type, "json_object");
  assert.deepEqual(JSON.parse(retry.messages[1].content).previous, ["Can I swim laps?"]);
  assert.match((await ask("And the first Monday of 2027?")).answer, /Jan 4.*7:00 AM.*9:30 AM/);
  const failed = await ask("And the following afternoon?");
  assert.equal(failed.source, "fallback");
  assert.doesNotMatch(failed.answer, /Open all night/);
  assert.equal(mock.mock.callCount(), 6);
});

test("AJ distinguishes the visitor from the assistant", async () => {
  const response = await POST(new Request("http://localhost/api/chat", {
    method: "POST", body: JSON.stringify({ question: "what is my name", previous: ["what is your name"] }),
  }));
  assert.match((await response.json()).answer, /don’t know your name/);
});

test("January 5 rolls forward from December even if AJ selects the wrong year", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-20T19:00Z") });
  process.env.OPENROUTER_API_KEY = "test";
  t.mock.method(globalThis, "fetch", async () => Response.json({
    choices: [{ finish_reason: "stop", message: { content: "2026-01-05" } }],
  }));
  const question = "when is src poen january 5th";
  const previous = ["When do you close today?"];
  const response = await POST(new Request("http://localhost/api/chat", {
    method: "POST", headers: { "x-forwarded-for": "192.0.2.51" },
    body: JSON.stringify({ question, previous }),
  }));
  const { answer } = await response.json();
  assert.match(answer, /Tuesday, Jan 5, 2027.*SRC: 7:00 AM – 6:00 PM.*7:00 AM – 11:00 AM/);
  const now = snapshot(new Date());
  assert.equal(scheduleReply("Jan. 5", [], now), answer);
  assert.match(scheduleReply("January 5th, 2026", [], now), /Monday, Jan 5, 2026.*10:00 PM/);
  for (let i = 0; i < 19; i++) {
    const day = add("2027-01-04", i);
    assert.equal(range("SRC", day), i % 7 < 5 ? "7:00 AM – 6:00 PM" : "Closed");
  }
  assert.equal(range("SRC", "2027-01-23"), "9:00 AM – 5:00 PM");
  assert.equal(range("SRC", "2027-01-25"), "7:00 AM – 10:00 PM");
});
