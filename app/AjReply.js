// Only format known schedule replies. Leave unfamiliar messages intact.
function parseRow(line) {
  const [date, detail] = line.split(" · ");
  const both = detail?.match(/^SRC and pool: (.+)$/);
  if (both) return { date, src: both[1], pool: both[1] };
  const pair = detail?.match(/^SRC: (.+?)(?:, pool|\. Coppola Pool): (.+?)\.?$/);
  if (pair) return { date, src: pair[1], pool: pair[2] };
}

const readable = text => text.replaceAll(" – ", " to ").replace(/:00 (?=[AP]M)/g, " ");

export default function AjReply({ text }) {
  const lines = text.replace(/^Today at the SRC:/, "Today · SRC:").split("\n");
  const heading = lines.length > 1 ? lines.shift() : "Eastern time";
  const rows = lines.map(parseRow);
  if (rows.some(row => !row)) return <p>{readable(text)}</p>;
  return (
    <section className="aj-hours" aria-label="Facility hours">
      <div className="aj-title">Here you go! 👇<small>{readable(heading)}</small></div>
      {rows.map(({ date, src, pool }, i) => (
        <div className="aj-day" key={i}>
          <b>{readable(date)}</b>
          {src === "Closed" && pool === "Closed" ?
            <div className="aj-closed">Both facilities closed</div> :
            [["SRC", src], ["Coppola Pool", pool]].map(([name, time]) => (
              <div className="aj-slot" key={name}>
                <span className={name === "SRC" ? "aj-src" : "aj-pool"}>{name}</span>
                <span className={time === "Closed" ? "aj-closed" : ""}>{readable(time)}</span>
              </div>
            ))}
        </div>
      ))}
    </section>
  );
}
