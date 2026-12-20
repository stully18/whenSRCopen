// Campus wall times (24-hour HH:mm). Weeks run Sunday through Saturday.
// null means closed. Inclusive ISO date ranges override regular hours, first match wins.
export const zone = "America/New_York";
export const phone = "609-896-7716";
const long = ["07:00", "22:00"],
  short = ["07:00", "18:00"];
const lap = ["09:30", "13:30"],
  early = ["07:00", "11:00"],
  weekend = ["14:00", "17:00"];
export const schedule = {
  SRC: {
    regular: [
      ["11:00", "19:00"],
      long,
      long,
      long,
      long,
      short,
      ["09:00", "17:00"],
    ],
    exceptions: [
      // Dec 20–23 follow regular hours. Regular semester resumes Jan 23.
      { from: "2026-12-24", to: "2027-01-03", week: null },
      {
        from: "2027-01-04",
        to: "2027-01-22",
        week: [null, short, short, short, short, short, null],
      },
    ],
  },
  pool: {
    regular: [weekend, lap, early, lap, early, lap, weekend],
    exceptions: [
      { from: "2026-12-24", to: "2026-12-26", week: null },
      // Regular recreational swim Dec 27–30 and from Jan 2 onward.
      { from: "2026-12-31", to: "2027-01-01", week: null },
    ],
  },
};
export const winter = ["2026-12-20", "2027-01-23"];
