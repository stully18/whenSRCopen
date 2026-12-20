import "@fontsource-variable/inter/index.css";
import "@fontsource/barlow-condensed/700.css";
import "./style.css";
export const metadata = {
  title: "SRC & Pool Hours | Rider University",
  description:
    "Live Student Recreation Center and Coppola Pool hours in Eastern time.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
