// Genera imágenes SVG deterministas como data URI (sin URLs externas).

interface PlaceholderImageOptions {
  label: string;
  hue: number;
  index: number;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function placeholderImage({ label, hue, index }: PlaceholderImageOptions): string {
  const safeLabel = escapeXml(label);
  const baseHue = ((hue % 360) + 360) % 360;
  const top = `hsl(${baseHue} 30% 16%)`;
  const bottom = `hsl(${(baseHue + 35) % 360} 38% 7%)`;
  const glow = `hsl(${(baseHue + 20) % 360} 70% 55%)`;
  const circleX = 140 + (index % 4) * 170;
  const circleY = 190 + (index % 3) * 130;
  const lineY = 560 + (index % 3) * 40;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800" role="img" aria-label="${safeLabel}">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="${top}"/>
<stop offset="1" stop-color="${bottom}"/>
</linearGradient>
</defs>
<rect width="800" height="800" fill="url(#bg)"/>
<circle cx="${circleX}" cy="${circleY}" r="150" fill="${glow}" opacity="0.1"/>
<path d="M0 ${lineY} L800 ${lineY - 120}" stroke="${glow}" stroke-opacity="0.22" stroke-width="2"/>
<text x="60" y="690" fill="#F5F6F7" font-family="Arial, Helvetica, sans-serif" font-size="40" font-weight="600">${safeLabel}</text>
<text x="60" y="734" fill="#A1A7B3" font-family="monospace" font-size="19" letter-spacing="4">MANSION INSTRUMENTAL</text>
</svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
