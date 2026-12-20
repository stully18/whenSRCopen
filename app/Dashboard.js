"use client";
import AjReply from "./AjReply";
import { useEffect, useState, useRef } from "react";
import {
  Phone,
  Clock3,
  Waves,
  Dumbbell,
  CalendarDays,
  Snowflake,
  ArrowUp,
  Info,
  MessageCircleMore,
  ChevronRight,
} from "lucide-react";
import {
  snapshot,
  range,
  clock,
  label,
  add,
  questions,
  scheduleReply,
  fallback,
} from "../lib/hours";
import { phone, winter } from "../lib/schedule";

function Chat() {
  const [log, setLog] = useState([]),
    [busy, setBusy] = useState(false);
  const box = useRef();
  useEffect(() => {
    const panel = box.current;
    const last = panel.lastElementChild;
    panel.scrollTop = log.length && last.scrollHeight > panel.clientHeight
      ? panel.scrollTop + last.getBoundingClientRect().top - panel.getBoundingClientRect().top
      : panel.scrollHeight;
  }, [log]);
  async function ask(question, preset = false) {
    if (!question || busy) return;
    const now = snapshot(new Date());
    setBusy(true);
    setLog([...log, question]);
    let answer;
    const previous = log.filter((_, i) => i % 2 === 0).slice(-3);
    try {
      if (preset) answer = scheduleReply(question, previous, now);
      if (!answer) {
        const result = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            previous,
          }),
          signal: AbortSignal.timeout(15000),
        });
        answer = (await result.json()).answer;
      }
    } catch {
      answer = scheduleReply(question, previous, now);
    }
    setLog([...log, question, answer || fallback(now.day)]);
    setBusy(false);
  }
  return (
    <aside id="aj">
      <div className="intro">
        <div className="avatar">AJ</div>
        <div>
          <h2>Chat with AJ</h2>
          <small>SRC hours assistant</small>
        </div>
      </div>
      <div ref={box} className="messages" aria-live="polite">
        <p>Hey, I’m AJ 👋 Planning a workout or a swim? Ask me when to swing by!</p>
        {!log.length &&
          questions.map((q) => (
            <button className="question" key={q} onClick={() => ask(q, true)}>
              {q}
              <ChevronRight size={16} />
            </button>
          ))}
        {log.map((m, i) => (
          i % 2 ? <AjReply key={i} text={m} /> : <p className="mine" key={i}>{m}</p>
        ))}
        {busy && <p>Let me check…</p>}
      </div>
      {!!log.length && (
        <button className="reset" disabled={busy} onClick={() => setLog([])}>
          Show suggested questions
        </button>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(e.target.q.value.trim());
          e.target.reset();
        }}
      >
        <input
          name="q"
          aria-label="Question for AJ"
          placeholder="Ask AJ about hours…"
          required
          maxLength={320}
          disabled={busy}
        />
        <button aria-label="Send" disabled={busy}>
          <ArrowUp size={21} />
        </button>
      </form>
    </aside>
  );
}

export default function Dashboard({ initial, children }) {
  const [chatVisible, setChatVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setChatVisible(entry.isIntersecting));
    observer.observe(document.getElementById("aj"));
    return () => observer.disconnect();
  }, []);
  const [now, setNow] = useState(initial),
    [breakView, toggle] = useState(false);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 10000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const data = snapshot(new Date(now)),
    { day, time } = data;
  const days = [];
  for (
    let d = breakView ? winter[0] : day;
    d <= (breakView ? winter[1] : add(day, 7));
    d = add(d, 1)
  )
    days.push(d);
  return (
    <>
      <header>
        <div className="wrap bar">
          <div className="brand">
            RIDER<span>UNIVERSITY</span>
          </div>
          <strong>Student Recreation Center</strong>
          <a href={"tel:+1" + phone}>
            <Phone size={16} />
            {phone}
          </a>
        </div>
      </header>
      <main>
        <section className="hero">
          {children}
          <div className="wrap">
            <div className="date">
              <Clock3 size={16} />
              {label(day, "long", "long")} <b>·</b> {clock(time)} ET
            </div>
            <h1>SRC &amp; Pool Hours</h1>
            {["SRC", "pool"].map((key, i) => {
              const { open, detail } = data[key];
              return (
                <div className="status" key={key}>
                  <strong>
                    {i ? <Waves /> : <Dumbbell />}
                    {i ? "Coppola Pool" : "SRC"}
                  </strong>
                  <span className={open ? "open" : "closed"}>
                    {open ? "Open now" : "Closed"}
                  </span>
                  <div>{detail}</div>
                </div>
              );
            })}
          </div>
        </section>
        <div className="wrap grid">
          <section className="hours">
            <div className="tabs">
              <button aria-pressed={!breakView} onClick={() => toggle(false)}>
                <CalendarDays />
                Upcoming hours
              </button>
              <button aria-pressed={breakView} onClick={() => toggle(true)}>
                <Snowflake />
                Winter break
              </button>
            </div>
            {breakView && (
              <p>
                Winter 2026–27 · Regular
                SRC hours resume {label(winter[1])}.
              </p>
            )}
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>SRC</th>
                  <th>
                    Coppola Pool<small>Recreational swim</small>
                  </th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d} className={d === day ? "today" : ""}>
                    <th>
                      {d === day ? "Today" : label(d).split(",")[0]}
                      <small>{label(d).split(", ")[1]}</small>
                    </th>
                    {["SRC", "pool"].map((k) => (
                      <td key={k}>
                        {range(k, d)
                          .split(" – ")
                          .map((t, i) => (
                            <span key={t}>
                              {i ? " – " : ""}
                              {t.replace(" ", "\u00a0")}
                            </span>
                          ))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <footer>
              <Info size={17} />
              <div>
                All hours are Eastern time and may change for weather or
                maintenance. Call <a href={"tel:+1" + phone}>{phone}</a> to
                confirm.
              </div>
            </footer>
          </section>
          <Chat />
        </div>
        {!chatVisible && <a className="jump" href="#aj">
          <MessageCircleMore size={18} /> Ask AJ
        </a>}
      </main>
    </>
  );
}
