// Orthographic projection keeps a flat game screen and the surrounding
// geometry on exactly the same scale. +Z points toward the viewer.
export function camera(yaw, pitch, roll = 0) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cx = Math.cos(pitch), sx = Math.sin(pitch);
  const cz = Math.cos(roll), sz = Math.sin(roll);
  return ([x, y, z]) => {
    const u = x * cy + z * sy;
    const w = z * cy - x * sy;
    const v = y * cx - w * sx;
    return [u * cz - v * sz, u * sz + v * cz, y * sx + w * cx];
  };
}

export function paint(ctx, vertices, color, doubleSided = false) {
  const [[x, y, z], b, c] = vertices;
  const ax = b[0] - x, ay = b[1] - y, az = b[2] - z;
  const bx = c[0] - x, by = c[1] - y, bz = c[2] - z;
  const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
  if (!doubleSided && nz <= 0) return;

  // One normal per facet, with a lavender fill and a warm upper-left light.
  const length = Math.hypot(nx, ny, nz) || 1;
  const light = (.59 * nz - .46 * nx - .76 * ny) * Math.sign(nz) / length;
  const factor = Math.max(.38, .56 + light * .74);
  const shine = Math.max(0, light - .65) * 112;
  const rgb = parseInt(color.slice(1), 16);
  const channel = shift => ((rgb >> shift) & 255) * factor + shine;
  ctx.fillStyle = ctx.strokeStyle = 'rgb(' + channel(16) + ',' + channel(8) + ',' + (channel(0) + (1 - factor) * 29) + ')';
  ctx.beginPath();
  for (const [px, py] of vertices) ctx.lineTo(px, py);
  ctx.closePath();
  ctx.fill();
  // Cover subpixel gaps between adjacent polygons.
  ctx.stroke();
}

// Join matching loops of vertices with quadrilateral faces.
export function band(a, b) {
  return a.map((p, i) => {
    const next = (i + 1) % a.length;
    return [p, a[next], b[next], b[i]];
  });
}
