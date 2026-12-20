import * as THREE from 'three';

const BEAM_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aStart;
  attribute vec3 aEnd;
  attribute vec2 aDepthWV; // x = wStart, y = wEnd (mapped ~[-1,1])
  attribute vec2 aDepthV;  // x = vStart, y = vEnd (mapped ~[-1,1])
  attribute float aMask;   // 1 = normal/highlighted, low = dimmed when another cell selected
  attribute float aPhase;  // per-edge phase for traveling light pulse

  uniform float uThick;
  uniform float uIs5D;

  varying vec2 vLocal;     // x = position along segment [-pad, len+pad], y = perp distance
  varying float vSegLen;
  varying float vRadius;
  varying vec2 vDepthWV;
  varying vec2 vDepthV;
  varying float vMask;
  varying float vPhase;

  void main() {
    vec4 mvStart = modelViewMatrix * vec4(aStart, 1.0);
    vec4 mvEnd = modelViewMatrix * vec4(aEnd, 1.0);

    vec2 seg2D = mvEnd.xy - mvStart.xy;
    float len2D = length(seg2D);
    vec2 dir2D = len2D > 1e-4 ? seg2D / len2D : vec2(1.0, 0.0);
    vec2 perp2D = vec2(-dir2D.y, dir2D.x);

    float avgW = 0.5 * (aDepthWV.x + aDepthWV.y);
    float avgV = 0.5 * (aDepthV.x + aDepthV.y);
    float depthMod = 1.0 + 0.34 * avgW + 0.16 * avgV * uIs5D;
    float r = max(uThick * 0.42, uThick * depthMod);

    // Wide billboard margin so exponential halo never clips against quad edges
    float pad = r * 7.5;
    float along = position.x < 0.0 ? -pad : len2D + pad;
    float across = position.y * pad;

    // Linearly interpolate view-space depth Z along segment so edges sort naturally
    float tClamp = clamp(along / max(len2D, 1e-4), 0.0, 1.0);
    float viewZ = mix(mvStart.z, mvEnd.z, tClamp);

    vec2 posXY = mvStart.xy + dir2D * along + perp2D * across;
    vec4 mvPos = vec4(posXY, viewZ, 1.0);
    gl_Position = projectionMatrix * mvPos;

    vLocal = vec2(along, across);
    vSegLen = len2D;
    vRadius = r;
    vDepthWV = aDepthWV;
    vDepthV = aDepthV;
    vMask = aMask;
    vPhase = aPhase;
  }
`;

const BEAM_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uGlow;
  uniform float uTime;
  uniform float uPulseEnabled;
  uniform float uPaletteMode;
  uniform float uIs5D;
  uniform float uHasCellHighlight;

  varying vec2 vLocal;
  varying float vSegLen;
  varying float vRadius;
  varying vec2 vDepthWV;
  varying vec2 vDepthV;
  varying float vMask;
  varying float vPhase;

  vec3 spectralPalette(float t) {
    return 0.5 + 0.5 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67)));
  }

  vec3 paletteColor(float w, float v) {
    float wNorm = clamp(w * 0.5 + 0.5, 0.0, 1.0);
    float vNorm = clamp(v * 0.5 + 0.5, 0.0, 1.0);
    if (uPaletteMode < 0.5) {
      // Exact vibrant cosine spectrum keyed by W and subtle V shift for 5D
      float shift = w * 0.38 + 0.55 + v * 0.24 * uIs5D;
      return spectralPalette(shift);
    } else if (uPaletteMode < 1.5) {
      // Brass & Sapphire glass
      vec3 cool = vec3(0.30, 0.50, 0.80);
      vec3 gold = vec3(0.96, 0.78, 0.44);
      vec3 rose = vec3(0.92, 0.56, 0.48);
      vec3 base = mix(cool, gold, wNorm);
      return mix(base, rose, vNorm * 0.32 * uIs5D);
    } else if (uPaletteMode < 2.5) {
      // Titanium & Ice
      vec3 deep = vec3(0.34, 0.52, 0.78);
      vec3 ice = vec3(0.86, 0.94, 1.00);
      vec3 violet = vec3(0.62, 0.64, 0.96);
      vec3 base = mix(deep, ice, wNorm);
      return mix(base, violet, vNorm * 0.30 * uIs5D);
    } else {
      // Cobalt & Amber (high-contrast scientific)
      vec3 cobalt = vec3(0.16, 0.56, 0.98);
      vec3 amber = vec3(1.00, 0.68, 0.24);
      vec3 teal = vec3(0.20, 0.92, 0.78);
      vec3 base = mix(cobalt, amber, wNorm);
      return mix(base, teal, vNorm * 0.35 * uIs5D);
    }
  }

  void main() {
    float t = vSegLen > 1e-4 ? clamp(vLocal.x / vSegLen, 0.0, 1.0) : 0.0;
    float closestX = clamp(vLocal.x, 0.0, vSegLen);
    vec2 diff = vec2(vLocal.x - closestX, vLocal.y);
    float d = length(diff);
    float r = max(0.004, vRadius);

    // Dual-tier exponential volumetric glow matching volumeshader_bm aesthetics
    float core = exp(-(d * d) / (r * r));
    float halo = exp(-d / (r * 4.4));
    float outerFade = smoothstep(r * 7.4, r * 1.2, d);

    // Optional traveling energy pulse gliding along each edge
    float pulse = 0.0;
    if (uPulseEnabled > 0.5) {
      float pCoord = fract(uTime * 0.42 + vPhase);
      float dp = abs(t - pCoord);
      dp = min(dp, 1.0 - dp);
      pulse = exp(-(dp * dp) / 0.012) * 0.85 * core;
    }

    float g = (core * 1.15 + halo * 0.16 + pulse) * outerFade;
    if (g < 0.002) discard;

    float wVal = mix(vDepthWV.x, vDepthWV.y, t);
    float vVal = mix(vDepthV.x, vDepthV.y, t);
    vec3 c = paletteColor(wVal, vVal);

    float maskWeight = 1.0;
    if (uHasCellHighlight > 0.5) {
      maskWeight = mix(0.14, 1.5, vMask);
      if (vMask > 0.5) {
        c = mix(c, vec3(1.0, 0.92, 0.72), 0.28);
      }
    }

    vec3 beamColor = mix(c, vec3(1.0), core * 0.58 + pulse * 0.45) * g * uGlow * 0.56 * maskWeight;
    // Soft rolloff keeps overlapping bundles luminous without harsh clipping
    gl_FragColor = vec4(beamColor, 1.0);
  }
`;

const NODE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aCenter;
  attribute vec2 aNodeWV;  // x = w in [-1,1], y = v in [-1,1]
  attribute float aNodeMask;
  attribute float aNodeActive;

  uniform float uNodeSize;
  uniform float uIs5D;

  varying vec2 vUv;
  varying vec2 vNodeWV;
  varying float vNodeMask;
  varying float vNodeActive;

  void main() {
    vec4 mvCenter = modelViewMatrix * vec4(aCenter, 1.0);
    float depthMod = 1.0 + 0.32 * aNodeWV.x + 0.15 * aNodeWV.y * uIs5D;
    float s = uNodeSize * max(0.55, depthMod) * (1.0 + aNodeActive * 0.75);
    mvCenter.xy += position.xy * s;
    gl_Position = projectionMatrix * mvCenter;

    vUv = position.xy; // [-1, 1]
    vNodeWV = aNodeWV;
    vNodeMask = aNodeMask;
    vNodeActive = aNodeActive;
  }
`;

const NODE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uGlow;
  uniform float uPaletteMode;
  uniform float uIs5D;
  uniform float uHasCellHighlight;

  varying vec2 vUv;
  varying vec2 vNodeWV;
  varying float vNodeMask;
  varying float vNodeActive;

  vec3 spectralPalette(float t) {
    return 0.5 + 0.5 * cos(6.2831853 * (t + vec3(0.0, 0.33, 0.67)));
  }

  vec3 paletteColor(float w, float v) {
    float wNorm = clamp(w * 0.5 + 0.5, 0.0, 1.0);
    float vNorm = clamp(v * 0.5 + 0.5, 0.0, 1.0);
    if (uPaletteMode < 0.5) {
      return spectralPalette(w * 0.38 + 0.55 + v * 0.24 * uIs5D);
    } else if (uPaletteMode < 1.5) {
      return mix(vec3(0.32, 0.52, 0.82), vec3(0.96, 0.78, 0.44), wNorm);
    } else if (uPaletteMode < 2.5) {
      return mix(vec3(0.36, 0.54, 0.82), vec3(0.88, 0.94, 1.0), wNorm);
    } else {
      return mix(vec3(0.18, 0.58, 1.0), vec3(1.0, 0.70, 0.26), wNorm);
    }
  }

  void main() {
    float d = length(vUv);
    if (d > 1.0) discard;

    // Bright incandescent star core + wide soft bloom
    float core = exp(-d * d * 24.0);
    float halo = exp(-d * 4.5) * 0.35;

    // Delicate 4-point optical diffraction flare on prominent nodes
    float ax = exp(-abs(vUv.y) * 28.0) * exp(-abs(vUv.x) * 3.8);
    float ay = exp(-abs(vUv.x) * 28.0) * exp(-abs(vUv.y) * 3.8);
    float flare = (ax + ay) * (0.14 + vNodeActive * 0.42);

    float intensity = (core * 1.15 + halo + flare) * smoothstep(1.0, 0.55, d);
    vec3 c = paletteColor(vNodeWV.x, vNodeWV.y);

    float maskWeight = 1.0;
    if (uHasCellHighlight > 0.5) {
      maskWeight = mix(0.16, 1.45, vNodeMask);
    }
    if (vNodeActive > 0.5) {
      c = vec3(1.0, 0.95, 0.82);
      maskWeight = 1.85;
    }

    vec3 outCol = mix(c, vec3(1.0), core * 0.72) * intensity * uGlow * 0.55 * maskWeight;
    gl_FragColor = vec4(outCol, 1.0);
  }
`;

const BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform float uPaletteMode;
  uniform float uAspect;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float r = length(p);
    float glow = exp(-r * r * 1.65);

    vec3 centerTint;
    vec3 edgeTint = vec3(0.012, 0.014, 0.024);
    if (uPaletteMode < 0.5) {
      centerTint = vec3(0.036, 0.028, 0.072);
    } else if (uPaletteMode < 1.5) {
      centerTint = vec3(0.048, 0.038, 0.028);
    } else if (uPaletteMode < 2.5) {
      centerTint = vec3(0.026, 0.036, 0.058);
    } else {
      centerTint = vec3(0.022, 0.040, 0.068);
    }

    vec3 col = mix(edgeTint, centerTint, glow);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const MAX_VOL_EDGES = 128;
export const MAX_VOL_NODES = 48;

export interface VolumetricSystem {
  group: THREE.Group;
  backdropMesh: THREE.Mesh;
  backdropMaterial: THREE.ShaderMaterial;
  beamMesh: THREE.Mesh;
  beamGeo: THREE.InstancedBufferGeometry;
  beamMaterial: THREE.ShaderMaterial;
  nodeMesh: THREE.Mesh;
  nodeGeo: THREE.InstancedBufferGeometry;
  nodeMaterial: THREE.ShaderMaterial;
  // Mutable typed attribute arrays (zero GC)
  aStart: THREE.InstancedBufferAttribute;
  aEnd: THREE.InstancedBufferAttribute;
  aDepthWV: THREE.InstancedBufferAttribute;
  aDepthV: THREE.InstancedBufferAttribute;
  aMask: THREE.InstancedBufferAttribute;
  aCenter: THREE.InstancedBufferAttribute;
  aNodeWV: THREE.InstancedBufferAttribute;
  aNodeMask: THREE.InstancedBufferAttribute;
  aNodeActive: THREE.InstancedBufferAttribute;
  dispose: () => void;
}

export function createVolumetricSystem(): VolumetricSystem {
  const group = new THREE.Group();

  // Deep-space radial indigo/slate nebula backdrop
  const backdropGeo = new THREE.PlaneGeometry(2, 2);
  const backdropMaterial = new THREE.ShaderMaterial({
    vertexShader: BACKDROP_VERTEX_SHADER,
    fragmentShader: BACKDROP_FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uPaletteMode: { value: 0 },
      uAspect: { value: 1.77 },
    },
  });
  const backdropMesh = new THREE.Mesh(backdropGeo, backdropMaterial);
  backdropMesh.frustumCulled = false;
  backdropMesh.renderOrder = -10;
  group.add(backdropMesh);

  // Instanced volumetric light-beam quads
  const baseBeam = new THREE.PlaneGeometry(1, 2);
  const beamGeo = new THREE.InstancedBufferGeometry();
  beamGeo.index = baseBeam.index;
  beamGeo.attributes.position = baseBeam.attributes.position;
  beamGeo.instanceCount = 0;

  const aStart = new THREE.InstancedBufferAttribute(new Float32Array(MAX_VOL_EDGES * 3), 3);
  const aEnd = new THREE.InstancedBufferAttribute(new Float32Array(MAX_VOL_EDGES * 3), 3);
  const aDepthWV = new THREE.InstancedBufferAttribute(new Float32Array(MAX_VOL_EDGES * 2), 2);
  const aDepthV = new THREE.InstancedBufferAttribute(new Float32Array(MAX_VOL_EDGES * 2), 2);
  const aMask = new THREE.InstancedBufferAttribute(new Float32Array(MAX_VOL_EDGES), 1);
  const phases = new Float32Array(MAX_VOL_EDGES);
  for (let i = 0; i < MAX_VOL_EDGES; i++) {
    // Golden-ratio distribution keeps pulses organically staggered
    phases[i] = (i * 0.6180339887) % 1;
  }
  const aPhase = new THREE.InstancedBufferAttribute(phases, 1);

  aStart.setUsage(THREE.DynamicDrawUsage);
  aEnd.setUsage(THREE.DynamicDrawUsage);
  aDepthWV.setUsage(THREE.DynamicDrawUsage);
  aDepthV.setUsage(THREE.DynamicDrawUsage);
  aMask.setUsage(THREE.DynamicDrawUsage);

  beamGeo.setAttribute('aStart', aStart);
  beamGeo.setAttribute('aEnd', aEnd);
  beamGeo.setAttribute('aDepthWV', aDepthWV);
  beamGeo.setAttribute('aDepthV', aDepthV);
  beamGeo.setAttribute('aMask', aMask);
  beamGeo.setAttribute('aPhase', aPhase);

  const beamMaterial = new THREE.ShaderMaterial({
    vertexShader: BEAM_VERTEX_SHADER,
    fragmentShader: BEAM_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    uniforms: {
      uThick: { value: 0.025 },
      uGlow: { value: 1.0 },
      uTime: { value: 0 },
      uPulseEnabled: { value: 1.0 },
      uPaletteMode: { value: 0.0 },
      uIs5D: { value: 0.0 },
      uHasCellHighlight: { value: 0.0 },
    },
  });

  const beamMesh = new THREE.Mesh(beamGeo, beamMaterial);
  beamMesh.frustumCulled = false;
  beamMesh.renderOrder = 2;
  group.add(beamMesh);

  // Instanced vertex star-node flares
  const baseNode = new THREE.PlaneGeometry(2, 2);
  const nodeGeo = new THREE.InstancedBufferGeometry();
  nodeGeo.index = baseNode.index;
  nodeGeo.attributes.position = baseNode.attributes.position;
  nodeGeo.instanceCount = 0;

  const aCenter = new THREE.InstancedBufferAttribute(new Float32Array(MAX_VOL_NODES * 3), 3);
  const aNodeWV = new THREE.InstancedBufferAttribute(new Float32Array(MAX_VOL_NODES * 2), 2);
  const aNodeMask = new THREE.InstancedBufferAttribute(new Float32Array(MAX_VOL_NODES), 1);
  const aNodeActive = new THREE.InstancedBufferAttribute(new Float32Array(MAX_VOL_NODES), 1);

  aCenter.setUsage(THREE.DynamicDrawUsage);
  aNodeWV.setUsage(THREE.DynamicDrawUsage);
  aNodeMask.setUsage(THREE.DynamicDrawUsage);
  aNodeActive.setUsage(THREE.DynamicDrawUsage);

  nodeGeo.setAttribute('aCenter', aCenter);
  nodeGeo.setAttribute('aNodeWV', aNodeWV);
  nodeGeo.setAttribute('aNodeMask', aNodeMask);
  nodeGeo.setAttribute('aNodeActive', aNodeActive);

  const nodeMaterial = new THREE.ShaderMaterial({
    vertexShader: NODE_VERTEX_SHADER,
    fragmentShader: NODE_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    uniforms: {
      uNodeSize: { value: 0.24 },
      uGlow: { value: 1.0 },
      uPaletteMode: { value: 0.0 },
      uIs5D: { value: 0.0 },
      uHasCellHighlight: { value: 0.0 },
    },
  });

  const nodeMesh = new THREE.Mesh(nodeGeo, nodeMaterial);
  nodeMesh.frustumCulled = false;
  nodeMesh.renderOrder = 3;
  group.add(nodeMesh);

  return {
    group,
    backdropMesh,
    backdropMaterial,
    beamMesh,
    beamGeo,
    beamMaterial,
    nodeMesh,
    nodeGeo,
    nodeMaterial,
    aStart,
    aEnd,
    aDepthWV,
    aDepthV,
    aMask,
    aCenter,
    aNodeWV,
    aNodeMask,
    aNodeActive,
    dispose: () => {
      backdropGeo.dispose();
      backdropMaterial.dispose();
      baseBeam.dispose();
      beamGeo.dispose();
      beamMaterial.dispose();
      baseNode.dispose();
      nodeGeo.dispose();
      nodeMaterial.dispose();
    },
  };
}
