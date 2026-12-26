// Bildschärfe: Langsame Geräte zeichnen gröber, aber nie unter der einfachen Auflösung, sonst wirkt alles unscharf.
export const pixel = (dpr, anteil) => Math.max(Math.min(dpr, 2) * anteil, Math.min(dpr, 1));
// Meldet true, wenn das Gerät dauerhaft nicht nachkommt. Die ersten Sekunden (Laden) zählen nicht, ein einzelner Hänger auch nicht.
export function erstelleTaktwaechter() {
  let zeit = 0; let bilder = 0; let dauer = 0; let langsam = 0;
  return (roh) => {
    if (!(roh > 0 && roh < 0.4)) return false; zeit += roh; if (zeit < 4) return false; bilder += 1; dauer += roh; if (bilder < 90) return false;
    langsam = dauer / bilder > 0.036 ? langsam + 1 : 0; bilder = 0; dauer = 0; if (langsam < 2) return false; langsam = 0; return true;
  };
}
