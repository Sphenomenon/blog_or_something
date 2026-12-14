import { MusicEasterEgg } from "../../../../src/components/MusicEasterEgg.jsx";

export default function Layout({ children }) {
  return (
    <div className="app-shell">
      <main className="route-stage">{children}</main>
      <MusicEasterEgg variant="mini" isHomeReady />
    </div>
  );
}
