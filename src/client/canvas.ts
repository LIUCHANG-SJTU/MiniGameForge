import type { Surface } from './view';

export class CanvasSurface implements Surface {
  constructor(private context: CanvasRenderingContext2D) {}

  rect(x: number, y: number, w: number, h: number, radius: number, color: string) {
    const d = this.context;
    d.fillStyle = color;
    if (!radius) { d.fillRect(x, y, w, h); return; }
    if (w <= 0 || h <= 0) return;
    const r = Math.min(radius, w / 2, h / 2);
    d.beginPath();
    d.moveTo(x + r, y);
    d.arcTo(x + w, y, x + w, y + h, r);
    d.arcTo(x + w, y + h, x, y + h, r);
    d.arcTo(x, y + h, x, y, r);
    d.arcTo(x, y, x + w, y, r);
    d.closePath();
    d.fill();
  }

  ellipse(x: number, y: number, rx: number, ry: number, color: string) {
    const d = this.context;
    d.save();
    d.translate(x, y);
    d.scale(1, ry / rx);
    d.beginPath();
    d.arc(0, 0, rx, 0, 2 * Math.PI);
    d.fillStyle = color;
    d.fill();
    d.restore();
  }

  poly(points: number[], color: string) {
    const d = this.context;
    d.beginPath();
    d.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) d.lineTo(points[i], points[i + 1]);
    d.closePath();
    d.fillStyle = color;
    d.fill();
  }

  line(x: number, y: number, tx: number, ty: number, width: number, color: string) {
    const d = this.context;
    d.beginPath();
    d.moveTo(x, y);
    d.lineTo(tx, ty);
    d.lineWidth = width;
    d.strokeStyle = color;
    d.stroke();
  }

  text(value: string, x: number, y: number, size: number, color: string, bold = false,
    align: 'left' | 'center' | 'right' = 'center') {
    const d = this.context;
    d.font = `${bold ? 'bold ' : ''}${size}px sans-serif`;
    d.fillStyle = color;
    d.textAlign = align;
    d.textBaseline = 'middle';
    d.fillText(value, x, y);
  }
}
