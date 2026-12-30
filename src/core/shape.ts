// The shapes that can be spread over a background without any picture: a dot that stretches into a line, bends into a wave, and a star.
import { SPREAD } from './spread'; import type { Ground } from './atlas';
export interface Form { kind: 'line' | 'star'; /** 0 is a dot, 1 as long as its size allows. */ length: number; bend: number; /** How many bumps. */ waves: number; /** 0 round, 1 pointed. */ sharp: number; thick: number; /** Degrees, clockwise. */ turn: number; /** 0 stands still. */ move: number; /** Of a star. */ points: number }
const RANGE = { length: [0, 1, 1], bend: [0, 1, 0], waves: [.5, 8, 2], sharp: [0, 1, 0], thick: [.01, 1, .1], turn: [-180, 180, 0], move: [0, 1, 0], points: [3, 10, 4] } as const;
/** A shape from a file, with everything missing or odd made right. */
export function shapeOf(v: unknown): Form { const o = (typeof v === 'object' && v ? v : {}) as Record<string, unknown>, out = { kind: o.kind === 'star' ? 'star' : 'line' } as Form; for (const [k, [a, b, d]] of Object.entries(RANGE) as [keyof typeof RANGE, readonly [number, number, number]][]) { const n = o[k]; out[k] = typeof n === 'number' && Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; } out.points = Math.round(out.points); return out; }
/** What moving means for it: a star twinkles, a wave rolls, and a dot or a straight line travels the way it points. */
export const wayOf = (s: Form): 'twinkle' | 'roll' | 'travel' => s.kind === 'star' ? 'twinkle' : s.bend * s.length > .01 ? 'roll' : 'travel';
export const loops = (s: Form) => s.move * .7;
/** How far travelling ones have come after t seconds. */
export function travelled(s: Form, t: number): [number, number] { if (wayOf(s) !== 'travel' || !s.move) return [0, 0]; const a = s.turn * Math.PI / 180, far = s.move ** 2 * 600 * t; return [Math.cos(a) * far, Math.sin(a) * far]; }
/** The shape around 0, 0, for an SVG path. at goes from 0 to 1 and round again. line is how thick to draw it; without it, fill it. */
export function outline(s: Form, size: number, at = 0): { d: string; line?: number } {
  const n = (v: number) => String(Math.round(v * 100) / 100), a = s.turn * Math.PI / 180, c = Math.cos(a), q = Math.sin(a), spot = (x: number, y: number) => `${n(x * c - y * q)} ${n(x * q + y * c)}`; let d = '';
  if (s.kind === 'star') { const k = s.move ? .7 + .3 * Math.cos(at * 2 * Math.PI) : 1, R = size / 2 * k, r = R * (.72 - .6 * s.sharp); for (let i = 0; i < s.points * 2; i++) { const b = i * Math.PI / s.points - Math.PI / 2, m = i % 2 ? r : R; d += `${i ? 'L' : 'M'}${spot(Math.cos(b) * m, Math.sin(b) * m)}`; } return { d: d + 'Z' }; }
  const line = Math.max(.02, size * s.thick / 2), L = Math.max(.01, (size - line) * s.length), A = s.bend * size * .25 * Math.min(1, s.length * 2); if (A < size * .001) return { d: `M${spot(-L / 2, 0)}L${spot(L / 2, 0)}`, line };
  const steps = Math.max(12, Math.ceil(s.waves * 16)); for (let i = 0; i <= steps; i++) { const x = i / steps, w = Math.sin((x * s.waves - at) * 2 * Math.PI), y = w * (1 - s.sharp) + Math.asin(w) * 2 / Math.PI * s.sharp; d += `${i ? 'L' : 'M'}${spot((x - .5) * L, y * A)}`; } return { d, line };
}
export const LOOKS: { name: string; look: Partial<Ground> & { shape: Form } }[] = ([
  ['Waves', '#5aa3b5', '#ffffff', 110, 210, .4, .45, { bend: .3, waves: 2.5, thick: .09, move: .35 }],
  ['Stars', '#141a33', '#ffffff', 26, 90, 1, 0, { kind: 'star', sharp: .8, points: 4, move: .4 }],
  ['Rain', '#4f6475', '#d5e6f2', 46, 90, 1, .4, { thick: .06, turn: 105, move: .9 }],
  ['Snow', '#7f9bb0', '#ffffff', 22, 80, 1, .1, { length: 0, thick: .8, turn: 100, move: .3 }],
  ['Sand', '#dcbf85', '#b4925a', 240, 230, .5, .5, { bend: .14, waves: 1.5, thick: .03, move: 0 }],
  ['Grass', '#9fc27c', '#5f8f45', 26, 62, 1, .35, { length: .9, bend: .3, waves: .5, thick: .16, turn: -80, move: .2 }],
] as const).map(([name, colour, tint, size, spread, mix, soften, shape]) => ({ name, look: { colour, tint, size, spread: spread || SPREAD, mix, soften, still: false, shape: shapeOf(shape) } }));
/** The look that suits a kind of map. */
export const lookFor = (level: string) => LOOKS.find((l) => l.name === (['world', 'island'].includes(level) ? 'Waves' : level === 'town' ? 'Grass' : 'Stars'))!.look;
