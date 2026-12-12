import qrcode from 'qrcode-generator';
import { useMemo } from 'react';

/** Draws a QR code as one SVG path. Returns null if the text is too long for any QR version. */
export function qrInfo(text: string): { size: number; version: number; path: string } | null {
  try {
    const qr = qrcode(0, 'L');
    qr.addData(text, 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    let path = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`;
    return { size: n, version: (n - 17) / 4, path };
  } catch {
    return null;
  }
}

export function Qr({ text, label }: { text: string; label: string }) {
  const q = useMemo(() => qrInfo(text), [text]);
  if (!q) return <p className="qr-none">Too long for a QR code. Shorten the lesson to print one.</p>;
  return (
    <svg className="qr" viewBox={`-4 -4 ${q.size + 8} ${q.size + 8}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x={-4} y={-4} width={q.size + 8} height={q.size + 8} fill="#fff" />
      <path d={q.path} fill="#000" />
    </svg>
  );
}
