/**
 * Deterministic decorative mesh — irregular triangulated network inside the map.
 * A jittered point grid triangulated with alternating diagonals; perfectly
 * axis-aligned lines read as graph paper, not as a data network.
 * Location: src/features/city-hero-map/mapMesh.ts
 */
import { MAP_VIEWBOX } from "./mapProjection";

export type MeshNode = { x: number; y: number; r: number; bright: boolean };

/** Mulberry32 — tiny seeded PRNG so the mesh is identical on server and client. */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STEP = 19;
const JITTER = 0.45;
/** Share of grid edges that survive. A complete grid reads as woven fabric. */
const EDGE_KEEP = 0.6;

/** Jittered grid + alternating diagonals + node dots for a cyber mesh. */
export function buildMapMesh(seed = 7): {
  lines: string[];
  nodes: MeshNode[];
} {
  const random = createRandom(seed);
  const { width: w, height: h } = MAP_VIEWBOX;
  // One extra ring of points so edges reach past the clip path.
  const cols = Math.ceil(w / STEP) + 2;
  const rows = Math.ceil(h / STEP) + 2;

  const points: { x: number; y: number }[][] = [];
  for (let row = 0; row < rows; row += 1) {
    const line: { x: number; y: number }[] = [];
    for (let col = 0; col < cols; col += 1) {
      line.push({
        x: (col - 1) * STEP + (random() - 0.5) * STEP * 2 * JITTER,
        y: (row - 1) * STEP + (random() - 0.5) * STEP * 2 * JITTER,
      });
    }
    points.push(line);
  }

  const lines: string[] = [];
  const segment = (
    a: { x: number; y: number },
    b: { x: number; y: number },
  ) => `M${a.x.toFixed(1)},${a.y.toFixed(1)} L${b.x.toFixed(1)},${b.y.toFixed(1)}`;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const p = points[row][col];
      const right = col + 1 < cols ? points[row][col + 1] : null;
      const down = row + 1 < rows ? points[row + 1][col] : null;
      if (right && random() < EDGE_KEEP) lines.push(segment(p, right));
      if (down && random() < EDGE_KEEP) lines.push(segment(p, down));
      if (right && down && random() < EDGE_KEEP) {
        // Flip the diagonal per cell so the triangles never form a pattern.
        const other = points[row + 1][col + 1];
        lines.push(random() > 0.5 ? segment(p, other) : segment(right, down));
      }
    }
  }

  const nodes: MeshNode[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const roll = random();
      if (roll > 0.72) continue;
      const bright = roll < 0.14;
      nodes.push({
        x: points[row][col].x,
        y: points[row][col].y,
        r: bright ? 1.3 : 0.75,
        bright,
      });
    }
  }

  return { lines, nodes };
}
