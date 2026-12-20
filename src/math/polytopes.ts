export type RotationPlane =
  | 'xw'
  | 'yw'
  | 'zw'
  | 'xy'
  | 'xz'
  | 'yz'
  | 'xv'
  | 'yv'
  | 'zv'
  | 'wv';

export type RotationAngles = Record<RotationPlane, number>;

export type ProjectionMode = 'perspective' | 'orthographic';

export type MaterialFinish = 'spectrum' | 'brass' | 'titanium' | 'cobalt';

export type RenderMode = 'volumetric' | 'sculpted';

export type MotionPresetId = 'classic' | 'double' | 'immersive' | 'static';

export type PolytopeId =
  | 'tesseract'
  | 'pentachoron'
  | 'orthoplex4'
  | 'cell24'
  | 'penteract'
  | 'hexateron'
  | 'orthoplex5'
  | 'demipenteract';

export type Vec5 = [number, number, number, number, number];

export interface PolytopeFace {
  /** 3 (triangle) or 4 (square) vertex indices in winding order */
  indices: number[];
  /** Optional cell indices sharing this face */
  cells: number[];
}

export interface PolytopeCell {
  id: number;
  label: string;
  shortLabel: string;
  description: string;
  vertexIndices: number[];
  edgeIndices: number[];
  faceIndices: number[];
}

export interface PolytopeDefinition {
  id: PolytopeId;
  name: string;
  altName: string;
  dimension: 4 | 5;
  description: string;
  vertexCount: number;
  edgeCount: number;
  faceCount: number;
  cellCountLabel: string;
  vertices: Vec5[];
  edges: Array<[number, number]>;
  faces: PolytopeFace[];
  cells: PolytopeCell[];
  /** Recommended world scale multiplier for clean framing */
  baseScale: number;
  /** Default beam thickness multiplier */
  beamScale: number;
}

export interface PlaneMeta {
  id: RotationPlane;
  label: string;
  description: string;
  dimGroup: 3 | 4 | 5;
}

export const ROTATION_PLANES: readonly PlaneMeta[] = [
  { id: 'xw', label: 'XW', description: 'Gira entre X e a 4ª dimensão (W)', dimGroup: 4 },
  { id: 'yw', label: 'YW', description: 'Gira entre Y e a 4ª dimensão (W)', dimGroup: 4 },
  { id: 'zw', label: 'ZW', description: 'Gira entre Z e a 4ª dimensão (W)', dimGroup: 4 },
  { id: 'xy', label: 'XY', description: 'Rotação no plano frontal 3D', dimGroup: 3 },
  { id: 'xz', label: 'XZ', description: 'Rotação no plano horizontal 3D', dimGroup: 3 },
  { id: 'yz', label: 'YZ', description: 'Rotação no plano lateral 3D', dimGroup: 3 },
  { id: 'xv', label: 'XV', description: 'Gira entre X e a 5ª dimensão (V)', dimGroup: 5 },
  { id: 'yv', label: 'YV', description: 'Gira entre Y e a 5ª dimensão (V)', dimGroup: 5 },
  { id: 'zv', label: 'ZV', description: 'Gira entre Z e a 5ª dimensão (V)', dimGroup: 5 },
  { id: 'wv', label: 'WV', description: 'Gira entre a 4ª (W) e a 5ª dimensão (V)', dimGroup: 5 },
];

export interface MotionPreset {
  id: MotionPresetId;
  label: string;
  rates: RotationAngles;
  description: string;
}

export const MOTION_PRESETS: readonly MotionPreset[] = [
  {
    id: 'classic',
    label: 'Clássica',
    rates: {
      xw: 0.72,
      yw: 0.48,
      zw: 0.28,
      xy: 0.20,
      xz: 0,
      yz: 0,
      xv: 0.34,
      yv: 0.22,
      zv: 0,
      wv: 0.42,
    },
    description: 'Eversão contínua e fluida pelos eixos W e V',
  },
  {
    id: 'double',
    label: 'Isóclina',
    rates: {
      xw: 0.45,
      yw: 0,
      zw: 0,
      xy: 0,
      xz: 0,
      yz: 0.45,
      xv: 0.32,
      yv: 0,
      zv: 0,
      wv: 0.32,
    },
    description: 'Rotações simultâneas em planos ortogonais',
  },
  {
    id: 'immersive',
    label: 'Completa',
    rates: {
      xw: 0.34,
      yw: 0.26,
      zw: 0.19,
      xy: 0.12,
      xz: 0.16,
      yz: 0.10,
      xv: 0.25,
      yv: 0.18,
      zv: 0.14,
      wv: 0.29,
    },
    description: 'Combinação harmônica de todos os planos 4D/5D',
  },
  {
    id: 'static',
    label: 'Estática',
    rates: {
      xw: 0,
      yw: 0,
      zw: 0,
      xy: 0,
      xz: 0,
      yz: 0,
      xv: 0,
      yv: 0,
      zv: 0,
      wv: 0,
    },
    description: 'Inspeção manual ângulo por ângulo',
  },
];

export const INITIAL_ANGLES: RotationAngles = {
  xw: 0.56,
  yw: 0.26,
  zw: 0.14,
  xy: 0.08,
  xz: 0.36,
  yz: 0.16,
  xv: 0.42,
  yv: 0.18,
  zv: 0.06,
  wv: 0.32,
};

function distSq5(a: Vec5, b: Vec5): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  const dw = a[3] - b[3];
  const dv = a[4] - b[4];
  return dx * dx + dy * dy + dz * dz + dw * dw + dv * dv;
}

/** Normalizes a vertex array so every vertex lies at max radius 1.0 (or uniform circumradius) */
function normalizeVertices(verts: Vec5[]): Vec5[] {
  let maxR = 0;
  for (const v of verts) {
    const r = Math.hypot(v[0], v[1], v[2], v[3], v[4]);
    if (r > maxR) maxR = r;
  }
  const s = maxR > 1e-6 ? 1 / maxR : 1;
  return verts.map((v) => [v[0] * s, v[1] * s, v[2] * s, v[3] * s, v[4] * s]);
}

/** Connects all vertex pairs whose squared distance matches the shortest edge length */
function buildMinEdges(verts: Vec5[], tol = 1e-3): Array<[number, number]> {
  let minD = Infinity;
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      const d = distSq5(verts[i], verts[j]);
      if (d > 1e-5 && d < minD) minD = d;
    }
  }
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      const d = distSq5(verts[i], verts[j]);
      if (Math.abs(d - minD) <= tol * minD) {
        edges.push([i, j]);
      }
    }
  }
  return edges;
}

/** Finds all equilateral triangular faces (3-cliques in the edge graph) */
function buildTriangleFaces(
  vertexCount: number,
  edges: Array<[number, number]>,
  cellCheck?: (tri: [number, number, number]) => number[],
): PolytopeFace[] {
  const adj: Set<number>[] = Array.from({ length: vertexCount }, () => new Set<number>());
  for (const [a, b] of edges) {
    adj[a].add(b);
    adj[b].add(a);
  }
  const faces: PolytopeFace[] = [];
  for (let i = 0; i < vertexCount; i++) {
    for (let j = i + 1; j < vertexCount; j++) {
      if (!adj[i].has(j)) continue;
      for (let k = j + 1; k < vertexCount; k++) {
        if (adj[i].has(k) && adj[j].has(k)) {
          faces.push({
            indices: [i, j, k],
            cells: cellCheck ? cellCheck([i, j, k]) : [],
          });
        }
      }
    }
  }
  return faces;
}

/** Builds a regular n-hypercube (n = 4 or 5) with exact cubic cells/hyperfaces */
function createHypercube(n: 4 | 5): PolytopeDefinition {
  const count = 1 << n;
  const rawVerts: Vec5[] = [];
  for (let i = 0; i < count; i++) {
    rawVerts.push([
      i & 1 ? 1 : -1,
      i & 2 ? 1 : -1,
      i & 4 ? 1 : -1,
      i & 8 ? 1 : -1,
      n === 5 ? (i & 16 ? 1 : -1) : 0,
    ]);
  }
  const vertices = normalizeVertices(rawVerts);
  const edges: Array<[number, number]> = [];
  for (let a = 0; a < count; a++) {
    for (let bit = 0; bit < n; bit++) {
      const b = a ^ (1 << bit);
      if (b > a) edges.push([a, b]);
    }
  }

  const faces: PolytopeFace[] = [];
  const fixedAxesCount = n - 2;
  const fixedCombos = 1 << fixedAxesCount;
  for (let axisA = 0; axisA < n; axisA++) {
    for (let axisB = axisA + 1; axisB < n; axisB++) {
      const fixedAxes: number[] = [];
      for (let k = 0; k < n; k++) {
        if (k !== axisA && k !== axisB) fixedAxes.push(k);
      }
      for (let mask = 0; mask < fixedCombos; mask++) {
        let base = 0;
        const cells: number[] = [];
        for (let f = 0; f < fixedAxesCount; f++) {
          const bit = (mask >> f) & 1;
          base |= bit << fixedAxes[f];
          cells.push(fixedAxes[f] * 2 + bit);
        }
        faces.push({
          indices: [base, base | (1 << axisA), base | (1 << axisA) | (1 << axisB), base | (1 << axisB)],
          cells,
        });
      }
    }
  }

  const axisNames = ['X', 'Y', 'Z', 'W', 'V'];
  const cells: PolytopeCell[] = [];
  for (let axis = 0; axis < n; axis++) {
    for (let s = 0; s < 2; s++) {
      const id = axis * 2 + s;
      const signStr = s === 1 ? '+' : '−';
      const vertexIndices: number[] = [];
      for (let v = 0; v < count; v++) {
        if (((v >> axis) & 1) === s) vertexIndices.push(v);
      }
      const edgeIndices: number[] = [];
      for (let e = 0; e < edges.length; e++) {
        const [a, b] = edges[e];
        if (((a >> axis) & 1) === s && ((b >> axis) & 1) === s) edgeIndices.push(e);
      }
      const faceIndices: number[] = [];
      for (let f = 0; f < faces.length; f++) {
        if (faces[f].cells.includes(id)) faceIndices.push(f);
      }
      cells.push({
        id,
        label: `${n === 5 ? 'Hipercélula' : 'Célula'} ${signStr}${axisNames[axis]}`,
        shortLabel: `${signStr}${axisNames[axis]}`,
        description:
          n === 5
            ? `Tesserato 4D fixado em ${axisNames[axis].toLowerCase()} = ${signStr}1`
            : `Cubo 3D fixado em ${axisNames[axis].toLowerCase()} = ${signStr}1`,
        vertexIndices,
        edgeIndices,
        faceIndices,
      });
    }
  }

  if (n === 4) {
    return {
      id: 'tesseract',
      name: 'Tesserato',
      altName: '8-células · Hipercubo 4D',
      dimension: 4,
      description: 'Dois cubos 3D conectados vértice a vértice ao longo do quarto eixo W.',
      vertexCount: 16,
      edgeCount: 32,
      faceCount: 24,
      cellCountLabel: '8 células cúbicas',
      vertices,
      edges,
      faces,
      cells,
      baseScale: 1.56,
      beamScale: 1.0,
    };
  }

  return {
    id: 'penteract',
    name: 'Penterato',
    altName: '10-hipercélulas · Hipercubo 5D',
    dimension: 5,
    description: 'Dois tesseratos 4D interligados ao longo do quinto eixo espacial V.',
    vertexCount: 32,
    edgeCount: 80,
    faceCount: 80,
    cellCountLabel: '10 tesseratos',
    vertices,
    edges,
    faces,
    cells,
    baseScale: 1.62,
    beamScale: 0.78,
  };
}

/** Builds a regular n-simplex centered at the origin with unit circumradius */
function createSimplex(n: 4 | 5): PolytopeDefinition {
  const numVerts = n + 1;
  // Standard construction in R^(n+1): vertices e_i - centroid, then orthonormal basis projection
  const raw: number[][] = [];
  for (let i = 0; i < numVerts; i++) {
    const v = new Array(numVerts).fill(-1 / numVerts);
    v[i] += 1;
    raw.push(v);
  }
  // Gram-Schmidt basis orthogonal to (1,1,...,1)
  const basis: number[][] = [];
  for (let b = 0; b < n; b++) {
    const vec = new Array(numVerts).fill(0);
    vec[b] = 1;
    vec[b + 1] = -1;
    for (const prev of basis) {
      let dot = 0;
      for (let k = 0; k < numVerts; k++) dot += vec[k] * prev[k];
      for (let k = 0; k < numVerts; k++) vec[k] -= dot * prev[k];
    }
    let norm = 0;
    for (let k = 0; k < numVerts; k++) norm += vec[k] * vec[k];
    norm = Math.sqrt(norm);
    basis.push(vec.map((x) => x / norm));
  }

  const rawVerts: Vec5[] = raw.map((v) => {
    const coords: Vec5 = [0, 0, 0, 0, 0];
    for (let axis = 0; axis < n; axis++) {
      let sum = 0;
      for (let k = 0; k < numVerts; k++) sum += v[k] * basis[axis][k];
      coords[axis] = sum;
    }
    return coords;
  });
  const vertices = normalizeVertices(rawVerts);
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < numVerts; i++) {
    for (let j = i + 1; j < numVerts; j++) edges.push([i, j]);
  }
  const faces = buildTriangleFaces(numVerts, edges, (tri) => {
    const c: number[] = [];
    for (let omit = 0; omit < numVerts; omit++) {
      if (!tri.includes(omit)) c.push(omit);
    }
    return c;
  });

  // Opposite facet (simplex cell) omits vertex `omit`
  const cells: PolytopeCell[] = [];
  for (let omit = 0; omit < numVerts; omit++) {
    const vertexIndices: number[] = [];
    for (let v = 0; v < numVerts; v++) {
      if (v !== omit) vertexIndices.push(v);
    }
    const edgeIndices: number[] = [];
    for (let e = 0; e < edges.length; e++) {
      const [a, b] = edges[e];
      if (a !== omit && b !== omit) edgeIndices.push(e);
    }
    const faceIndices: number[] = [];
    for (let f = 0; f < faces.length; f++) {
      if (faces[f].cells.includes(omit)) faceIndices.push(f);
    }
    cells.push({
      id: omit,
      label: n === 5 ? `Pentácoro ${omit + 1}` : `Tetraedro ${omit + 1}`,
      shortLabel: `C${omit + 1}`,
      description:
        n === 5
          ? `4-simplexo oposto ao vértice ${omit + 1}`
          : `Tetraedro 3D oposto ao vértice ${omit + 1}`,
      vertexIndices,
      edgeIndices,
      faceIndices,
    });
  }

  if (n === 4) {
    return {
      id: 'pentachoron',
      name: 'Pentácoro',
      altName: '5-células · 4-simplexo',
      dimension: 4,
      description: 'O politopo regular mais simples da 4ª dimensão: cinco tetraedros perfeitos.',
      vertexCount: 5,
      edgeCount: 10,
      faceCount: 10,
      cellCountLabel: '5 tetraedros',
      vertices,
      edges,
      faces,
      cells,
      baseScale: 1.72,
      beamScale: 1.25,
    };
  }

  return {
    id: 'hexateron',
    name: 'Hexateron',
    altName: '6-hipercélulas · 5-simplexo',
    dimension: 5,
    description: 'Seis vértices equidistantes na 5ª dimensão formando seis pentácoros conectados.',
    vertexCount: 6,
    edgeCount: 15,
    faceCount: 20,
    cellCountLabel: '6 pentácoros',
    vertices,
    edges,
    faces,
    cells,
    baseScale: 1.72,
    beamScale: 1.15,
  };
}

/** Builds a regular n-orthoplex (cross-polytope / hyperoctahedron) */
function createOrthoplex(n: 4 | 5): PolytopeDefinition {
  const rawVerts: Vec5[] = [];
  for (let axis = 0; axis < n; axis++) {
    const pos: Vec5 = [0, 0, 0, 0, 0];
    const neg: Vec5 = [0, 0, 0, 0, 0];
    pos[axis] = 1;
    neg[axis] = -1;
    rawVerts.push(pos, neg);
  }
  const vertices = normalizeVertices(rawVerts);
  const edges = buildMinEdges(vertices);
  const faces = buildTriangleFaces(vertices.length, edges);

  const axisNames = ['X', 'Y', 'Z', 'W', 'V'];
  const cells: PolytopeCell[] = [];
  // Provide equatorial hemisphere slices (2*n) for clean inspection
  for (let axis = 0; axis < n; axis++) {
    for (let s = 0; s < 2; s++) {
      const targetV = axis * 2 + s;
      const oppositeV = axis * 2 + (1 - s);
      const vertexIndices: number[] = [];
      for (let v = 0; v < vertices.length; v++) {
        if (v !== oppositeV) vertexIndices.push(v);
      }
      const edgeIndices: number[] = [];
      for (let e = 0; e < edges.length; e++) {
        const [a, b] = edges[e];
        if (a === targetV || b === targetV) edgeIndices.push(e);
      }
      cells.push({
        id: targetV,
        label: `Polo ${s === 0 ? '+' : '−'}${axisNames[axis]}`,
        shortLabel: `${s === 0 ? '+' : '−'}${axisNames[axis]}`,
        description: `Estrela de arestas conectadas ao vértice ${s === 0 ? '+' : '−'}${axisNames[axis]}`,
        vertexIndices,
        edgeIndices,
        faceIndices: [],
      });
    }
  }

  if (n === 4) {
    return {
      id: 'orthoplex4',
      name: '16-células',
      altName: 'Hiperoctaedro 4D · Ortoplexo',
      dimension: 4,
      description: 'Dual do tesserato: oito vértices nos eixos formando 16 tetraedros regulares.',
      vertexCount: 8,
      edgeCount: 24,
      faceCount: 32,
      cellCountLabel: '16 tetraedros',
      vertices,
      edges,
      faces,
      cells,
      baseScale: 1.66,
      beamScale: 1.08,
    };
  }

  return {
    id: 'orthoplex5',
    name: 'Ortooplexo 5D',
    altName: 'Hiperoctaedro 5D · 32-hipercélulas',
    dimension: 5,
    description: 'Dual do penterato: dez polos ortogonais formando uma simetria cristalina em 5D.',
    vertexCount: 10,
    edgeCount: 40,
    faceCount: 80,
    cellCountLabel: '32 16-células',
    vertices,
    edges,
    faces,
    cells,
    baseScale: 1.68,
    beamScale: 0.94,
  };
}

/** Builds the extraordinary 24-cell (icositetrachoron), unique to 4 dimensions */
function create24Cell(): PolytopeDefinition {
  const rawVerts: Vec5[] = [];
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      for (const si of [-1, 1]) {
        for (const sj of [-1, 1]) {
          const v: Vec5 = [0, 0, 0, 0, 0];
          v[i] = si;
          v[j] = sj;
          rawVerts.push(v);
        }
      }
    }
  }
  const vertices = normalizeVertices(rawVerts);
  const edges = buildMinEdges(vertices);
  const faces = buildTriangleFaces(vertices.length, edges);

  // Group into the 8 axial octahedral shells (fixed nonzero coord = ±1) for intuitive inspection
  const axisNames = ['X', 'Y', 'Z', 'W'];
  const cells: PolytopeCell[] = [];
  for (let axis = 0; axis < 4; axis++) {
    for (let s = 0; s < 2; s++) {
      const sign = s === 1 ? 1 : -1;
      const vertexIndices: number[] = [];
      for (let v = 0; v < rawVerts.length; v++) {
        if (rawVerts[v][axis] === sign) vertexIndices.push(v);
      }
      const vSet = new Set(vertexIndices);
      const edgeIndices: number[] = [];
      for (let e = 0; e < edges.length; e++) {
        if (vSet.has(edges[e][0]) && vSet.has(edges[e][1])) edgeIndices.push(e);
      }
      cells.push({
        id: axis * 2 + s,
        label: `Octaedro ${sign > 0 ? '+' : '−'}${axisNames[axis]}`,
        shortLabel: `${sign > 0 ? '+' : '−'}${axisNames[axis]}`,
        description: `Célula octaédrica centrada em ${axisNames[axis].toLowerCase()} = ${sign > 0 ? '+1' : '−1'}`,
        vertexIndices,
        edgeIndices,
        faceIndices: [],
      });
    }
  }

  return {
    id: 'cell24',
    name: '24-células',
    altName: 'Icositetracoro · Exclusivo de 4D',
    dimension: 4,
    description: 'Poliedro regular autoduplo sem análogo em 3D ou 5D: 24 octaedros em harmonia perfeita.',
    vertexCount: 24,
    edgeCount: 96,
    faceCount: 96,
    cellCountLabel: '24 octaedros',
    vertices,
    edges,
    faces,
    cells,
    baseScale: 1.62,
    beamScale: 0.72,
  };
}

/** Builds the 5-demicube (demipenteract): even-parity half of the 5-cube */
function createDemipenteract(): PolytopeDefinition {
  const rawVerts: Vec5[] = [];
  for (let i = 0; i < 32; i++) {
    let parity = 0;
    for (let b = 0; b < 5; b++) parity ^= (i >> b) & 1;
    if (parity === 0) {
      rawVerts.push([
        i & 1 ? 1 : -1,
        i & 2 ? 1 : -1,
        i & 4 ? 1 : -1,
        i & 8 ? 1 : -1,
        i & 16 ? 1 : -1,
      ]);
    }
  }
  const vertices = normalizeVertices(rawVerts);
  const edges = buildMinEdges(vertices);
  const faces = buildTriangleFaces(vertices.length, edges);

  const axisNames = ['X', 'Y', 'Z', 'W', 'V'];
  const cells: PolytopeCell[] = [];
  for (let axis = 0; axis < 5; axis++) {
    for (let s = 0; s < 2; s++) {
      const sign = s === 1 ? 1 : -1;
      const vertexIndices: number[] = [];
      for (let v = 0; v < rawVerts.length; v++) {
        if (rawVerts[v][axis] === sign) vertexIndices.push(v);
      }
      const vSet = new Set(vertexIndices);
      const edgeIndices: number[] = [];
      for (let e = 0; e < edges.length; e++) {
        if (vSet.has(edges[e][0]) && vSet.has(edges[e][1])) edgeIndices.push(e);
      }
      cells.push({
        id: axis * 2 + s,
        label: `16-células ${sign > 0 ? '+' : '−'}${axisNames[axis]}`,
        shortLabel: `${sign > 0 ? '+' : '−'}${axisNames[axis]}`,
        description: `Seção em ${axisNames[axis].toLowerCase()} = ${sign > 0 ? '+1' : '−1'} (hiperoctaedro inscrito)`,
        vertexIndices,
        edgeIndices,
        faceIndices: [],
      });
    }
  }

  return {
    id: 'demipenteract',
    name: 'Demipenterato',
    altName: '5-demicubo · Meio-hipercubo 5D',
    dimension: 5,
    description: 'Metade alternada dos vértices do penterato, revelando uma teia triangular em 5D.',
    vertexCount: 16,
    edgeCount: 80,
    faceCount: 160,
    cellCountLabel: '26 hipercélulas',
    vertices,
    edges,
    faces,
    cells,
    baseScale: 1.62,
    beamScale: 0.72,
  };
}

export const POLYTOPES: readonly PolytopeDefinition[] = [
  createHypercube(4),
  create24Cell(),
  createOrthoplex(4),
  createSimplex(4),
  createHypercube(5),
  createDemipenteract(),
  createOrthoplex(5),
  createSimplex(5),
];

export const POLYTOPE_MAP: Record<PolytopeId, PolytopeDefinition> = POLYTOPES.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<PolytopeId, PolytopeDefinition>,
);

/**
 * Rotates vertices of any 4D or 5D polytope in SO(5), then applies cascading
 * 5D -> 4D -> 3D projection into caller-allocated typed arrays (zero GC).
 */
export function transformAndProjectPolytope(
  polytope: PolytopeDefinition,
  angles: RotationAngles,
  cameraW: number,
  cameraV: number,
  perspBlend: number,
  scale: number,
  out5D: Float32Array,
  out3D: Float32Array,
  outDepthW: Float32Array,
  outDepthV: Float32Array,
): void {
  const cxy = Math.cos(angles.xy), sxy = Math.sin(angles.xy);
  const cxz = Math.cos(angles.xz), sxz = Math.sin(angles.xz);
  const cyz = Math.cos(angles.yz), syz = Math.sin(angles.yz);
  const cxw = Math.cos(angles.xw), sxw = Math.sin(angles.xw);
  const cyw = Math.cos(angles.yw), syw = Math.sin(angles.yw);
  const czw = Math.cos(angles.zw), szw = Math.sin(angles.zw);

  const is5D = polytope.dimension === 5;
  const cxv = is5D ? Math.cos(angles.xv) : 1, sxv = is5D ? Math.sin(angles.xv) : 0;
  const cyv = is5D ? Math.cos(angles.yv) : 1, syv = is5D ? Math.sin(angles.yv) : 0;
  const czv = is5D ? Math.cos(angles.zv) : 1, szv = is5D ? Math.sin(angles.zv) : 0;
  const cwv = is5D ? Math.cos(angles.wv) : 1, swv = is5D ? Math.sin(angles.wv) : 0;

  // Normalize cameras so circumscribed radius=1 polytopes maintain balanced framing
  const camW = cameraW / 1.85;
  const camV = cameraV / 1.85;
  const perspNorm4 = camW * 0.88;
  const perspNorm5 = camV * 0.92;
  const orthoScale = 0.88;

  const verts = polytope.vertices;
  for (let i = 0; i < verts.length; i++) {
    let x = verts[i][0];
    let y = verts[i][1];
    let z = verts[i][2];
    let w = verts[i][3];
    let v = verts[i][4];
    let t = 0;

    // 3D rotations
    t = x * cxy - y * sxy;
    y = x * sxy + y * cxy;
    x = t;

    t = x * cxz - z * sxz;
    z = x * sxz + z * cxz;
    x = t;

    t = y * cyz - z * syz;
    z = y * syz + z * cyz;
    y = t;

    // 4D W-plane rotations
    t = x * cxw - w * sxw;
    w = x * sxw + w * cxw;
    x = t;

    t = y * cyw - w * syw;
    w = y * syw + w * cyw;
    y = t;

    t = z * czw - w * szw;
    w = z * szw + w * czw;
    z = t;

    // 5D V-plane rotations (only for 5D polytopes)
    if (is5D) {
      t = x * cxv - v * sxv;
      v = x * sxv + v * cxv;
      x = t;

      t = y * cyv - v * syv;
      v = y * syv + v * cyv;
      y = t;

      t = z * czv - v * szv;
      v = z * szv + v * czv;
      z = t;

      t = w * cwv - v * swv;
      v = w * swv + v * cwv;
      w = t;
    }

    const i5 = i * 5;
    out5D[i5] = x;
    out5D[i5 + 1] = y;
    out5D[i5 + 2] = z;
    out5D[i5 + 3] = w;
    out5D[i5 + 4] = v;

    // Step 1: 5D -> 4D projection along V
    let s5 = 1.0;
    if (is5D) {
      const denom5 = Math.max(0.32, camV - v);
      const p5 = perspNorm5 / denom5;
      s5 = orthoScale + (p5 - orthoScale) * perspBlend;
    }
    const x4 = x * s5;
    const y4 = y * s5;
    const z4 = z * s5;
    const w4 = w * s5;

    // Step 2: 4D -> 3D projection along W
    const denom4 = Math.max(0.32, camW - w4);
    const p4 = perspNorm4 / denom4;
    const s4 = (orthoScale + (p4 - orthoScale) * perspBlend) * scale;

    const i3 = i * 3;
    out3D[i3] = x4 * s4;
    out3D[i3 + 1] = y4 * s4;
    out3D[i3 + 2] = z4 * s4;

    const nw = (w + 0.92) / 1.84;
    const nv = (v + 0.92) / 1.84;
    outDepthW[i] = nw < 0 ? 0 : nw > 1 ? 1 : nw;
    outDepthV[i] = nv < 0 ? 0 : nv > 1 ? 1 : nv;
  }
}

export function formatCoord(value: number): string {
  const rounded = Math.abs(value) < 0.005 ? 0 : value;
  return `${rounded >= 0 ? '+' : ''}${rounded.toFixed(2)}`;
}

export function radToDegNormalized(rad: number): number {
  const deg = (rad * 180) / Math.PI;
  return Math.round(((deg % 360) + 360) % 360);
}
