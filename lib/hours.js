import { schedule, zone, phone, winter } from "./schedule.js";
const local = new Intl.DateTimeFormat("sv-SE", {
  timeZone: zone,
  dateStyle: "short",
  timeStyle: "short",
});
// UTC is just a carrier for Eastern calendar dates, so DST never shifts a day.
export function add(day, n) {
  const d = new Date(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function label(day, weekday = "short", month = "short") {
  return new Date(day).toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday,
    month,
    day: "numeric",
  });
}
export function hours(key, day) {
  const { regular, exceptions } = schedule[key];
  const match = exceptions.find((r) => day >= r.from && day <= r.to);
  return (match ? match.week : regular)?.[new Date(day).getUTCDay()] ?? null;
}
export function clock(t) {
  const h = Number(t.slice(0, 2));
  return (h % 12 || 12) + t.slice(2) + (h < 12 ? " AM" : " PM");
}
export const range = (key, d) =>
  hours(key, d)?.map(clock).join(" – ") || "Closed";
export function status(key, day, time) {
  const slot = hours(key, day);
  if (slot && slot[0] <= time && time < slot[1])
    return { open: true, detail: "Closes " + clock(slot[1]) };
  for (let i = 0; i <= 366; i++) {
    const date = add(day, i),
      start = hours(key, date)?.[0];
    if (start && (i || start > time))
      return {
        open: false,
        detail:
          "Opens " +
          (i ? label(date, "long") : "today") +
          " at " +
          clock(start),
      };
  }
  return { open: false, detail: "Call for reopening information" };
}
export function snapshot(now) {
  const [day, time] = local.format(now).split(" ");
  return {
    day,
    time,
    SRC: status("SRC", day, time),
    pool: status("pool", day, time),
  };
}
export function fallback(day) {
  return (
    "I couldn’t confirm that answer. Today’s SRC hours: " +
    range("SRC", day) +
    ". Coppola Pool: " +
    range("pool", day) +
    ". Give " +
    phone +
    " a call for help."
  );
}
export const questions = [
  "Is the SRC open now?",
  "When do you close today?",
  "What are the pool hours?",
  "What are the hours next week?",
  "When do you reopen after break?",
];
export function quick(i, { day, SRC }) {
  if (i === 0)
    return (
      "The SRC is " +
      (SRC.open ? "open now" : "closed") +
      ". " +
      SRC.detail +
      "."
    );
  if (i === 1)
    return (
      "Today at the SRC: " +
      range("SRC", day) +
      ". Coppola Pool: " +
      range("pool", day) +
      "."
    );
  if (i === 2)
    return (
      "Today’s Coppola Pool recreational swim hours: " +
      range("pool", day) +
      "."
    );
  if (i === 3) {
    const monday = add(day, 7 - ((new Date(day).getUTCDay() + 6) % 7));
    return (
      "Next week (Eastern time)\n" +
      Array.from({ length: 7 }, (_, n) => {
        const d = add(monday, n);
        return (
          label(d) +
          " · SRC: " +
          range("SRC", d) +
          ", pool: " +
          range("pool", d)
        );
      }).join("\n")
    );
  }
  const reopen = (key) => {
    const end = schedule[key].exceptions
      .filter((x) => !x.week && x.from >= winter[0] && x.to < winter[1])
      .at(-1)?.to;
    if (!end) return "follows the posted schedule";
    return status(key, end, "23:59")
      .detail.replace("Opens", "reopens");
  };
  return (
    "After the holidays, the SRC " +
    reopen("SRC") +
    " and Coppola Pool " +
    reopen("pool") +
    ". Regular SRC hours resume " +
    label(winter[1]) +
    "."
  );
}

export function dailyReply(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      !Number.isFinite(Date.parse(day)) || add(day, 0) !== day)
    return "I don’t have a schedule for that date. Call " + phone + " to check.";
  return label(day, "long") + ", " + day.slice(0, 4) + " (ET) · SRC: " +
    range("SRC", day) + ". Coppola Pool: " + range("pool", day) + ".";
}

// Answer common follow-ups even when the free provider is unavailable.
export function scheduleReply(question, previous, now) {
  const q = question.toLowerCase().trim().replace(/[?.!]+$/, "");
  if (/membership|guest pass|pricing|how much|cost|fees?\b/i.test(q)) return;
  const calendar = calendarAnswer(calendarIntent(question, previous, now), now);
  if (calendar) return calendar;
  const preset = questions.findIndex(
    (item) => item.toLowerCase().replace(/\?$/, "") === q,
  );
  if (preset >= 0) return quick(preset, now);

  const date = q.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})\b/);
  if (date && /\b(swim|open|closed|close|hours|closing|opening)\b/.test(q)) {
    const month = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(date[1]) / 3 + 1;
    return dailyReply([date[3], String(month).padStart(2, "0"), date[2].padStart(2, "0")].join("-"));
  }
  const terms = new Set(
    "when what time are is the do does will be they you both it and at for about open close closed hours closing opening pool coppola swim src gym tomorrow tomorow tmr today".split(" "),
  );
  if (q.split(/\s+/).every(word => terms.has(word)) &&
      /\b(tomorrow|tomorow|tmr|today)$/.test(q)) {
    const day = q.endsWith("today") ? now.day : add(now.day, 1);
    return dailyReply(day);
  }

  if (/\b(reopen|open again|back open)\b/.test(q) &&
      !/\b(tomorrow|next month|summer|spring|fall)\b|\d/.test(q)) {
    const last = previous.at(-1) || "";
    const nextMonday = add(now.day, 7 - ((new Date(now.day).getUTCDay() + 6) % 7));
    const closure = schedule.pool.exceptions.find(r => !r.week &&
      r.from <= add(nextMonday, 6) && r.to >= nextMonday);
    if (/holiday|winter|break/.test(q) || (closure && /next week/i.test(last)))
      return quick(4, now);
    return ["SRC", "pool"].map(key => {
      const start = now[key].open ? add(now.day, 1) : now.day;
      const time = now[key].open ? "00:00" : now.time;
      const detail = status(key, start, time).detail.replace("today", label(start, "long"));
      return (key === "SRC" ? "The SRC " : "Coppola Pool ") +
        detail.replace("Opens", "opens") + ".";
    }).join(" ");
  }
}

const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const monthPattern = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i;
const iso = (year, month, day) =>
  [year, String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-");

// Check explicit calendar constraints against the model's selection.
// Use the same interpretation when the provider is unavailable.
export function calendarIntent(question, previous, now) {
  const q = question.toLowerCase().trim().replace(/[?.!]+$/, "");
  if (/^(what(?:'s| is) the (current )?time|what time is it|current time|time now)( right now| now| at rider| in nj)?$/.test(q))
    return "TIME";
  const [year, month] = now.day.split("-").map(Number);
  if (/^(?:what(?: is|['’]s) your name|who are you|your name|what should i call you)$/.test(q))
    return "NAME";
  if (/\b(?:open|closed)\b/.test(q) && /\b(?:now|currently|at the moment)\b/.test(q) &&
      !/\b(?:tomorrow|yesterday|tonight|until)\b|\d/.test(q))
    return "NOW";
  const call = callIntent(q, now);
  if (call) return call;
  const ordinal = q.match(/^(?:what\s+)?(?:about|aobut|on)?\s*(?:the|he)?\s*(\d{1,2})(?:st|nd|rd|th)$/);
  const context = ordinal && previous.slice().reverse().find(p => monthPattern.test(p));
  const text = context ? context.toLowerCase() : q;
  const name = text.match(monthPattern);
  const m = name ? months.indexOf(name[1]) + 1 : month;
  const y = Number(text.match(/\b20\d\d\b/)?.[0]) || year + (m < month ? 1 : 0);
  if (ordinal) return iso(y, m, ordinal[1]);
  if (/\b(rest|remainder) of (the )?(this )?/.test(q) && (name || /month/.test(q))) {
    const start = m === month && y === year ? now.day : iso(y, m, 1);
    const end = add(iso(y + Number(m === 12), m % 12 + 1, 1), -1);
    return "RANGE " + start + " " + end;
  }
  if (!name) return;
  const tail = q.slice(name.index + name[0].length);
  const days = tail.match(
    /^\s+(\d{1,2})(?:st|nd|rd|th)?\s*(?:through|thru|to|[-–])\s*(?:([a-z]+)\s+)?(\d{1,2})(?:st|nd|rd|th)?\b/,
  );
  if (days) {
    const endMonth = days[2] ? months.indexOf(days[2].slice(0, 3)) + 1 : m;
    return "RANGE " + iso(y, m, days[1]) + " " +
      iso(y + Number(endMonth < m), endMonth, days[3]);
  }

  // Anchor a single named date to the campus calendar, just like a range.
  // Leave relative dates, multiple dates and call-time requests to the model.
  const single = tail.match(/^\.?\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\b/);
  if (single && !monthPattern.test(tail) &&
      !/\b(?:last|past|previous|ago|was|were|next year|this year|call|phone|reach|ring|until|through|before|after)\b/.test(q) &&
      !/^\s*(?:and|or|to\b|thru|[-–]|,\s*\d{1,2}\b)/.test(tail.slice(single[0].length))) {
    return iso(y, m, single[1]);
  }
}

export function calendarAnswer(intent, now) {
  if (intent === "VISITOR") return "I don’t know your name, but hey, nice to meet you! 👋";
  if (intent === "HELLO") return "Hey there! 👋 Gym day or pool day?";
  if (intent === "THANKS") return "Anytime! 😊";
  if (intent === "NAME") return "I’m AJ 👋 Your go-to for gym and pool hours!";
  if (intent === "NOW") {
    const state = s => (s.open ? "Open now" : "Closed") + ". " + s.detail;
    return "SRC: " + state(now.SRC) + ". Coppola Pool: " + state(now.pool) + ".";
  }
  const call = intent?.match(/^CALL (\d{4}-\d{2}-\d{2}) ((?:[01]\d|2[0-3]):[0-5]\d)$/);
  if (call) {
    const [, day, time] = call;
    if (!Number.isFinite(Date.parse(day)) || add(day, 0) !== day) return dailyReply("UNKNOWN");
    const slot = hours("SRC", day);
    const open = slot && slot[0] <= time && time < slot[1];
    const when = day === now.day ? "today" : "on " + label(day);
    const detail = slot ? "SRC hours are " + range("SRC", day) : "The SRC is closed all day";
    const advice = now.SRC.open ? "You can try calling " + phone + " now."
      : "The SRC " + now.SRC.detail.replace("Opens", "opens") + ". Try " + phone + " then.";
    return "The SRC is " + (open ? "open" : "closed") + " at " + clock(time) + " ET " + when +
      ". " + detail + ". " + advice;
  }
  if (intent === "TIME") return "It’s " + clock(now.time) + " Eastern time at Rider.";
  if (/^\d{4}-\d{2}-\d{2}$/.test(intent)) return dailyReply(intent);
  const dates = intent?.match(/^RANGE (\d{4}-\d{2}-\d{2}) (\d{4}-\d{2}-\d{2})$/);
  if (!dates) return;
  const [, start, end] = dates;
  if ([start, end].some(d => !Number.isFinite(Date.parse(d)) || add(d, 0) !== d) || end < start)
    return dailyReply("UNKNOWN");
  if (end > add(start, 365)) return "Please ask for up to a year of hours at a time.";
  const rows = [];
  const stamp = d => label(d, undefined).split(", ").pop();
  for (let day = start; day <= end; day = add(day, 1)) {
    const src = range("SRC", day), pool = range("pool", day);
    const value = src === pool ? "SRC and pool: " + src : "SRC: " + src + ", pool: " + pool;
    if (rows.at(-1)?.value === value) rows.at(-1).end = day;
    else rows.push({ start: day, end: day, value });
  }
  return "Eastern time · " + start.slice(0, 4) +
    (start.slice(0, 4) === end.slice(0, 4) ? "" : "–" + end.slice(0, 4)) + "\n" +
    rows.map(r => stamp(r.start) + (r.start === r.end ? "" : " – " + stamp(r.end)) +
      " · " + r.value).join("\n");
}

// Parse a campus phone-hours question. No separate phone staffing hours are published.
function callIntent(q, now) {
  if (!/\b(call|phone|reach|ring)\b/.test(q)) return;
  const match = q.match(/\b(?:at|around|tonight|today|tomorrow)\s+(\d{1,2})(?::([0-5]\d))?\s*([ap])?\.?m?\b/);
  if (!match || /\b(?:mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/.test(q)) return;
  const period = match[3] || (/tonight|evening|afternoon/.test(q) ? "p" : /morning/.test(q) ? "a" : "");
  let h = Number(match[1]);
  if (period && h >= 1 && h <= 12) h = h % 12 + (period === "p" ? 12 : 0);
  else if (period || h > 23 || (h > 0 && h <= 12 && !match[2])) return;
  const day = /tomorrow/.test(q) ? add(now.day, 1) : now.day;
  return "CALL " + day + " " + String(h).padStart(2, "0") + ":" + (match[2] || "00");
}
