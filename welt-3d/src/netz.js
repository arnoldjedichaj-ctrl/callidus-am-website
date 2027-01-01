// Weiche Körper: Abstandsfunktionen werden zu einem geschlossenen Netz (Surface Nets).
import * as THREE from 'three';
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ei = (x, y, z, cx, cy, cz, rx, ry, rz) => { x -= cx; y -= cy; z -= cz; const a = Math.hypot(x / rx, y / ry, z / rz), b = Math.hypot(x / rx / rx, y / ry / ry, z / rz / rz); return b < 1e-6 ? -Math.min(rx, ry, rz) : a * (a - 1) / b; };
export const strecke = (x, y, z, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))); return [Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t), t]; };
export const glied = (x, y, z, a, b, r1, r2) => { const [d, t] = strecke(x, y, z, a, b); return d - r1 - (r2 - r1) * t; };

export function netz(f, von, bis, h) {
  const n = von.map((v, i) => Math.ceil((bis[i] - v) / h) + 1), [nx, ny, nz] = n, w = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) w[id(i, j, k)] = f(von[0] + i * h, von[1] + j * h, von[2] + k * h);
  const p = [], ix = [], zelle = new Int32Array(nx * ny * nz).fill(-1), K = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) { e[c] = w[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (e[c] < 0) m++; } if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, q = 0; for (const [a, b] of K) if (e[a] < 0 !== e[b] < 0) { const t = e[a] / (e[a] - e[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; q++; }
    zelle[id(i, j, k)] = p.length / 3; p.push(von[0] + (i + x / q) * h, von[1] + (j + y / q) * h, von[2] + (k + z / q) * h);
  }
  const viereck = (a, b, c, d, um) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; um ? ix.push(a, c, b, a, d, c) : ix.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = w[id(i, j, k)] < 0;
    if (s !== w[id(i + 1, j, k)] < 0) viereck(zelle[id(i, j - 1, k - 1)], zelle[id(i, j, k - 1)], zelle[id(i, j, k)], zelle[id(i, j - 1, k)], !s);
    if (s !== w[id(i, j + 1, k)] < 0) viereck(zelle[id(i - 1, j, k - 1)], zelle[id(i - 1, j, k)], zelle[id(i, j, k)], zelle[id(i, j, k - 1)], !s);
    if (s !== w[id(i, j, k + 1)] < 0) viereck(zelle[id(i - 1, j - 1, k)], zelle[id(i, j - 1, k)], zelle[id(i, j, k)], zelle[id(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(), N = new Float32Array(p.length), u = new Float32Array(p.length / 3 * 2), o = h * .6;
  for (let i = 0; i < p.length; i += 3) { const [x, y, z] = [p[i], p[i + 1], p[i + 2]], a = f(x + o, y, z) - f(x - o, y, z), b = f(x, y + o, z) - f(x, y - o, z), c = f(x, y, z + o) - f(x, y, z - o), l = Math.hypot(a, b, c) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = c / l; u[i / 3 * 2] = (x + z) * 5; u[i / 3 * 2 + 1] = y * 5; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
