import { random } from "./noise";

/** Tower sprite layout in units of vehicle length, measured from the pad center. */
export const TOWER_BOX = { x: -0.3, y: 0, w: 1.0, h: 1.4 };

/**
 * Paints the launch tower as lighting data rather than color:
 * red is how much a surface faces the engines, green is surface tone, blue marks lamps.
 */
export function drawTower(): HTMLCanvasElement {
  const U = 700;
  const canvas = document.createElement("canvas");
  canvas.width = TOWER_BOX.w * U;
  canvas.height = TOWER_BOX.h * U;
  const g = canvas.getContext("2d")!;
  g.translate(-TOWER_BOX.x * U, canvas.height);
  g.scale(U, -U);
  const rand = random(11);
  const tone = (lit: number, t = 0.5) => `rgb(${Math.round(lit * 255)},${Math.round(t * 255)},0)`;
  const rect = (x: number, y: number, w: number, h: number, lit: number, t = 0.5) => {
    g.fillStyle = tone(lit, t);
    g.fillRect(x, y, w, h);
  };
  const beam = (x0: number, y0: number, x1: number, y1: number, w: number, lit: number) => {
    g.strokeStyle = tone(lit, 0.4);
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  };

  const x0 = 0.15, w = 0.11, h = 1.12, depth = 0.035;
  // Rear face.
  rect(x0 + depth, 0, 0.008, h, 0.05, 0.2);
  rect(x0 + w + depth - 0.008, 0, 0.008, h, 0.02, 0.2);
  const bays = 12, bh = h / bays;
  for (let i = 0; i < bays; i++) {
    const y = i * bh;
    beam(x0 + depth, y, x0 + w + depth, y + bh, 0.004, 0.04);
    beam(x0 + w, y + bh, x0 + w + depth, y + bh, 0.005, 0.05);
    beam(x0 + w, y, x0 + w + depth, y + bh, 0.004, 0.04);
  }
  // Core and pipework.
  rect(x0 + 0.04, 0, 0.022, h, 0.12, 0.3);
  rect(x0 + 0.07, 0, 0.006, h * 0.9, 0.25);
  rect(x0 + 0.082, 0, 0.004, h * 0.7, 0.2);
  // Front face.
  for (let i = 0; i < bays; i++) {
    const y = i * bh;
    rect(x0, y + bh - 0.007, w, 0.008, 0.3);
    beam(x0, y, x0 + w, y + bh, 0.005, 0.22);
    beam(x0 + w, y, x0, y + bh, 0.005, 0.18);
    if (rand() > 0.55) rect(x0 + w, y + bh - 0.03, 0.02, 0.025, 0.08, 0.6);
  }
  rect(x0, 0, 0.013, h, 0.55);
  rect(x0, 0, 0.004, h, 1.0);
  rect(x0 + w - 0.012, 0, 0.012, h, 0.2);
  // Crown and mast.
  rect(x0 - 0.008, h, w + depth + 0.016, 0.022, 0.35, 0.7);
  rect(x0 + 0.02, h + 0.022, 0.06, 0.03, 0.3, 0.6);
  beam(x0 + 0.05, h, x0 + 0.05, h + 0.24, 0.006, 0.3);

  const arm = (y: number, reach: number, thick: number) => {
    const tip = x0 - reach;
    rect(tip, y, reach, 0.009, 0.6);
    rect(tip + 0.02, y - thick, reach - 0.02, 0.006, 0.4);
    beam(tip, y, tip + 0.02, y - thick, 0.005, 0.8);
    for (let x = tip + 0.02; x < x0 - 0.01; x += 0.022) {
      beam(x, y - thick, x + 0.011, y, 0.003, 0.45);
      beam(x + 0.011, y, x + 0.022, y - thick, 0.003, 0.45);
    }
    rect(x0 - 0.012, y - thick - 0.02, 0.03, thick + 0.05, 0.5, 0.7);
  };
  arm(0.86, 0.085, 0.03);
  arm(0.64, 0.07, 0.025);

  // Launch mount and ground equipment.
  rect(-0.09, 0.07, 0.18, 0.025, 0.9);
  for (let i = 0; i < 5; i++) rect(-0.085 + i * 0.04, 0, 0.014, 0.07, 0.6);
  rect(0.36, 0, 0.12, 0.05, 0.15);
  rect(0.5, 0, 0.05, 0.13, 0.12);
  rect(0.57, 0, 0.05, 0.1, 0.1);

  g.fillStyle = "rgb(0,0,255)";
  for (const [x, y] of [[0.2, h + 0.24], [x0 + 0.03, 0.95], [x0 + 0.08, 0.52], [x0 + 0.05, 0.3], [0.42, 0.055]]) {
    g.beginPath();
    g.arc(x, y, 0.007, 0, Math.PI * 2);
    g.fill();
  }
  return canvas;
}
