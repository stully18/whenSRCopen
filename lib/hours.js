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
      .detail.toLowerCase()
      .replace("opens", "reopens");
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
