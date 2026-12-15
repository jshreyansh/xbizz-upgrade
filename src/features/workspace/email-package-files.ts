/**
 * The files that go inside an email package: images fetched or drawn, the
 * thumbnail Salesforce requires, and stand-ins for library documents.
 */

export const fetchBytes = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Couldn't read ${url}`);
  return new Uint8Array(await res.arrayBuffer());
};

const FONT = "Arial, Helvetica, sans-serif";

async function drawn(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void | Promise<void>) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  await draw(ctx);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't draw the image"))), "image/jpeg", 0.85));
  return new Uint8Array(await blob.arrayBuffer());
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number, most: number) {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(" ")) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > width && current) {
      lines.push(current);
      current = word;
    } else current = next;
  }
  lines.push(current);
  lines.slice(0, most).forEach((l, i) => ctx.fillText(l, x, y + i * line));
  return Math.min(lines.length, most) * line;
}

/** Any picture as a JPEG on white. Mail apps don't show SVG, and the file's name has to match what's in it. */
export async function jpegOf(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const width = Math.min(1200, img.naturalWidth || 1200);
  const height = Math.round((width * (img.naturalHeight || width)) / (img.naturalWidth || width));
  return drawn(width, height, (ctx) => ctx.drawImage(img, 0, 0, width, height));
}

/** Library artwork that has no file of its own, drawn as a JPEG. A video's has the play button in it. */
export const artworkImage = ({ gradient, label, play }: { gradient: string; label: string; play: boolean }) =>
  drawn(1088, play ? 612 : 476, (ctx) => {
    const { width, height } = ctx.canvas;
    const colours = gradient.match(/#[0-9a-f]{6}|#[0-9a-f]{3}/gi) ?? ["#3b2370", "#7d5cc4"];
    const fill = ctx.createLinearGradient(0, 0, width, height);
    colours.forEach((c, i) => fill.addColorStop(colours.length === 1 ? 0 : i / (colours.length - 1), c));
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#ffffff";
    if (play) {
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 64, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5b21b6";
      ctx.beginPath();
      ctx.moveTo(width / 2 - 20, height / 2 - 30);
      ctx.lineTo(width / 2 + 34, height / 2);
      ctx.lineTo(width / 2 - 20, height / 2 + 30);
      ctx.fill();
    } else {
      ctx.font = `bold 56px ${FONT}`;
      ctx.textAlign = "center";
      wrap(ctx, label, width / 2, height / 2, width - 120, 64, 3);
    }
  });

/** The picture Salesforce shows for the template: 220 × 280, its recommended size. */
export const thumbnail = ({ heading, subject, hero }: { heading: string; subject: string; hero: string | null }) =>
  drawn(220, 280, async (ctx) => {
    ctx.fillStyle = "#111827";
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(heading, 14, 24, 192);
    let y = 36;
    if (hero) {
      const img = new Image();
      img.src = hero;
      await img.decode();
      ctx.drawImage(img, 0, 0, img.width, img.width / 2, 0, y, 220, 110);
      y += 110;
    }
    y += 24;
    ctx.fillStyle = "#111827";
    ctx.font = `bold 15px ${FONT}`;
    y += wrap(ctx, subject, 14, y, 192, 18, 3);
    ctx.fillStyle = "#e5e7eb";
    for (const w of [192, 178, 186, 120]) {
      if (y > 236) break;
      ctx.fillRect(14, y, w, 6);
      y += 13;
    }
    ctx.fillStyle = "#5b21b6";
    ctx.fillRect(14, 250, 84, 18);
  });

/**
 * A one-page PDF standing in for an approved library document, which the
 * prototype has no file for. It says so on the page.
 */
export function samplePdf(title: string): Uint8Array {
  const text = (s: string) => s.replace(/[^\x20-\x7e]/g, "-").replace(/([\\()])/g, "\\$1");
  const stream = `BT /F1 20 Tf 60 740 Td (${text(title)}) Tj 0 -30 Td /F1 11 Tf (Sample file from the SwishX prototype. The approved PDF goes here.) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets = objects.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(out);
}
