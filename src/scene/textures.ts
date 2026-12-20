import * as THREE from 'three';

/**
 * Generates a high-resolution calibrated radial dial floor texture
 * resembling a dark anodized optical bench beneath the hovering tesseract.
 */
export function createStageFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle concentric dark slate gradient base
  const baseGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.48);
  baseGrad.addColorStop(0, 'rgba(30, 38, 52, 0.42)');
  baseGrad.addColorStop(0.55, 'rgba(18, 23, 33, 0.24)');
  baseGrad.addColorStop(0.85, 'rgba(11, 14, 21, 0.06)');
  baseGrad.addColorStop(1, 'rgba(9, 12, 18, 0.0)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Fine radial calibration rings
  const ringRadii = [110, 195, 285, 375, 455];
  ringRadii.forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 2
      ? 'rgba(212, 175, 106, 0.22)'
      : 'rgba(184, 198, 222, 0.11)';
    ctx.lineWidth = idx === 2 ? 1.5 : 1;
    ctx.stroke();
  });

  // Subtle degree tick marks along the outer ring
  const outerR = 375;
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const isMid = deg % 15 === 0;
    const len = isMajor ? 16 : isMid ? 10 : 5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * (outerR - len), cy + Math.sin(rad) * (outerR - len));
    ctx.lineTo(cx + Math.cos(rad) * outerR, cy + Math.sin(rad) * outerR);
    ctx.strokeStyle = isMajor
      ? 'rgba(212, 175, 106, 0.30)'
      : 'rgba(184, 198, 222, 0.10)';
    ctx.lineWidth = isMajor ? 1.5 : 1;
    ctx.stroke();
  }

  // Orthogonal crosshair axes extending softly across the plate
  ctx.strokeStyle = 'rgba(184, 198, 222, 0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 455, cy);
  ctx.lineTo(cx + 455, cy);
  ctx.moveTo(cx, cy - 455);
  ctx.lineTo(cx, cy + 455);
  ctx.stroke();

  // Diagonal 45-degree reference rays (dashed)
  ctx.save();
  ctx.setLineDash([4, 8]);
  ctx.strokeStyle = 'rgba(184, 198, 222, 0.06)';
  const diag = 455 * Math.SQRT1_2;
  ctx.beginPath();
  ctx.moveTo(cx - diag, cy - diag);
  ctx.lineTo(cx + diag, cy + diag);
  ctx.moveTo(cx - diag, cy + diag);
  ctx.lineTo(cx + diag, cy - diag);
  ctx.stroke();
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Soft radial contact shadow decal beneath the hovering hypercube.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
  grad.addColorStop(0, 'rgba(2, 4, 8, 0.62)');
  grad.addColorStop(0.35, 'rgba(2, 4, 8, 0.34)');
  grad.addColorStop(0.7, 'rgba(2, 4, 8, 0.09)');
  grad.addColorStop(1, 'rgba(2, 4, 8, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Soft luminous point sprite for subtle spatial parallax dust around the stage.
 */
export function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
  grad.addColorStop(0, 'rgba(255, 250, 240, 0.95)');
  grad.addColorStop(0.28, 'rgba(210, 222, 244, 0.45)');
  grad.addColorStop(1, 'rgba(210, 222, 244, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
