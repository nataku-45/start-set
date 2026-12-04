import { useEffect, useRef } from 'react';

type V = [number, number, number];
type Vertex = { offset: V; offsetQuarter: V; normal: V; normalQuarter: V; strip: number };
const TAU = Math.PI * 2;
const slices = 144, sides = 32;
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scale = (v: V, k: number): V => [v[0] * k, v[1] * k, v[2] * k];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const unit = (v: V): V => scale(v, 1 / (Math.hypot(...v) || 1));
const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));

function spine(t: number): V {
  const r = 1.12 + .44 * Math.cos(3 * t);
  return [r * Math.cos(2 * t), r * Math.sin(2 * t), .49 * Math.sin(3 * t)];
}

function geometry() {
  return Array.from({ length: slices }, (_, i) => {
    const t = i * TAU / slices;
    const p = spine(t);
    const tangent = unit(add(spine(t + .001), scale(spine(t - .001), -1)));
    const a = unit(cross(tangent, p));
    const b = cross(tangent, a);
    const roll = t * 2 + .25;
    const u = add(scale(a, Math.cos(roll)), scale(b, Math.sin(roll)));
    const v = cross(tangent, u);
    const width = .34 + .065 * Math.sin(t * 3 + .7);
    const height = .155;
    const ring = Array.from({ length: sides }, (_, j): Vertex => {
      const angle = j * TAU / sides;
      const c = Math.cos(angle), s = Math.sin(angle);
      const offset = add(scale(u, width * c), scale(v, height * s));
      const normal = unit(add(scale(u, c / width), scale(v, s / height)));
      return {
        offset, normal,
        offsetQuarter: cross(tangent, offset),
        normalQuarter: cross(tangent, normal),
        // Put flutes on the surface, so the material visibly travels with each local turn.
        strip: .55 * Math.cos(6 * angle - 9 * t) + .2 * Math.sin(3 * angle + 6 * t),
      };
    });
    return { p, ring };
  });
}

const mesh = geometry();
const key = unit([-.6, .8, 1.1]);
const fill = unit([.9, -.45, .35]);
const reflection = unit([.45, .93, .9]);

function draw(ctx: CanvasRenderingContext2D, w: number, h: number, seconds: number) {
  ctx.clearRect(0, 0, w, h);
  const size = Math.min(w * .222, h * .228);
  const yaw = -.55 + .15 * Math.sin(seconds * TAU / 14);
  const pitch = .34 + .12 * Math.sin(seconds * TAU / 14 - .4);
  const tilt = -.36 + .1 * Math.sin(seconds * TAU / 14);
  const cx = Math.cos(pitch), sx = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), cz = Math.cos(tilt), sz = Math.sin(tilt);
  const rotate = ([x, y, z]: V): V => {
    const yp = y * cx - z * sx, zp = y * sx + z * cx;
    const xp = x * cy + zp * sy;
    return [xp * cz - yp * sz, xp * sz + yp * cz, zp * cy - x * sy];
  };
  // Rotate the ribbon around its local axis without moving the knot's centreline.
  const phase = -seconds * TAU / 6.4;
  const c = Math.cos(phase), s = Math.sin(phase);
  const twist = (v: V, quarter: V): V => [v[0] * c + quarter[0] * s, v[1] * c + quarter[1] * s, v[2] * c + quarter[2] * s];
  const projected = mesh.map(({ p, ring }) => ring.map(({ offset, offsetQuarter, normal, normalQuarter, strip }) => {
    const point = add(p, twist(offset, offsetQuarter));
    const [x, y, z] = rotate(point);
    const k = size * 5.1 / (5.1 - z);
    return { x: w / 2 + x * k, y: h / 2 - y * k, z, normal: rotate(twist(normal, normalQuarter)), strip };
  }));
  type P = typeof projected[number][number];
  const faces: { points: [P, P, P, P]; depth: number; color: string }[] = [];
  for (let i = 0; i < slices; i++) {
    const row = projected[i], next = projected[(i + 1) % slices];
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      const a = row[j], b = next[j], c = next[k], d = row[k];
      if ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) <= 0) continue;
      const n = unit(add(a.normal, c.normal));
      const diffuse = Math.max(0, dot(n, key));
      const bounce = Math.max(0, dot(n, fill));
      const band = Math.pow(Math.max(0, dot(n, reflection)), 17);
      const rim = Math.pow(1 - clamp(n[2]), 3);
      const groove = (a.strip + c.strip) * (5 + 5 * diffuse);
      const tint = (value: number) => Math.round(clamp(value + groove, 0, 255));
      const color = `rgb(${tint(19 + 31 * diffuse + 20 * bounce + 135 * band + 37 * rim)},${tint(30 + 63 * diffuse + 32 * bounce + 144 * band + 45 * rim)},${tint(96 + 126 * diffuse + 44 * bounce + 50 * band + 76 * rim)})`;
      faces.push({ points: [a, b, c, d], depth: (a.z + b.z + c.z + d.z) / 4, color });
    }
  }
  faces.sort((a, b) => a.depth - b.depth);
  ctx.lineWidth = .85;
  ctx.lineJoin = 'round';
  for (const { points: [a, b, c, d], color } of faces) {
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function Sculpture({ animate }: { animate: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let width = 0, height = 0, visible = false, raf = 0, elapsed = 0, previous: number | null = null;
    const paint = () => { if (width && height) draw(ctx, width, height, elapsed); };
    const sync = () => {
      const running = animate && visible && !document.hidden;
      if (running && !raf) raf = requestAnimationFrame(frame);
      if (!running) { cancelAnimationFrame(raf); raf = 0; previous = null; }
    };
    function frame(time: number) {
      if (previous === null || time - previous >= 29) {
        elapsed += previous === null ? 0 : Math.min(.05, (time - previous) / 1000);
        previous = time;
        paint();
      }
      raf = requestAnimationFrame(frame);
    }
    const resize = new ResizeObserver(([entry]) => {
      ({ width, height } = entry.contentRect);
      if (!width || !height) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      paint();
    });
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    resize.observe(canvas);
    intersection.observe(canvas);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [animate]);
  return <canvas className="sculpture" ref={ref} />;
}
