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
    "I’m having trouble connecting. Today’s SRC hours: " +
    range("SRC", day) +
    ". Coppola Pool: " +
    range("pool", day) +
    " — call " +
    phone +
    " for help."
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
          " — SRC: " +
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
  return label(day, "long") + ", " + day.slice(0, 4) + " (ET) — SRC: " +
    range("SRC", day) + ". Coppola Pool: " + range("pool", day) + ".";
}

// Answer common follow-ups even when the free provider is unavailable.
export function scheduleReply(question, previous, now) {
  const q = question.toLowerCase().trim().replace(/[?.!]+$/, "");
  if (/membership|guest pass|pricing|how much|cost|fees?\b/i.test(q)) return;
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
