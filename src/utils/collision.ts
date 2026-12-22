export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  enabled: boolean;
  blocksCamera?: boolean;
}

export function createAABBFromCenter(
  id: string,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  enabled = true,
  blocksCamera = true,
): AABB {
  return {
    id,
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minY: cy - h / 2,
    maxY: cy + h / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    enabled,
    blocksCamera,
  };
}

export function isPointInAABB(x: number, y: number, z: number, box: AABB): boolean {
  if (!box.enabled) return false;
  return (
    x >= box.minX &&
    x <= box.maxX &&
    y >= box.minY &&
    y <= box.maxY &&
    z >= box.minZ &&
    z <= box.maxZ
  );
}

/**
 * Horizontal circle-vs-AABB sliding collision resolution.
 * Mutates and returns corrected (x, z) coordinates so player slides cleanly along walls.
 */
export function resolveCircleAABBs(
  x: number,
  z: number,
  yFoot: number,
  playerHeight: number,
  radius: number,
  colliders: readonly AABB[],
): { x: number; z: number } {
  let rx = x;
  let rz = z;
  const yTop = yFoot + playerHeight;

  // Two relaxation passes eliminate corner tunneling
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (!b.enabled) continue;
      // Ignore boxes strictly above head or strictly below knees
      if (b.maxY <= yFoot + 0.25 || b.minY >= yTop) continue;

      const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));

      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        } else {
          // Center is inside box — push out along shallowest axis
          const penLeft = Math.abs(rx - b.minX);
          const penRight = Math.abs(b.maxX - rx);
          const penFront = Math.abs(rz - b.minZ);
          const penBack = Math.abs(b.maxZ - rz);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);
          if (minPen === penLeft) rx = b.minX - radius;
          else if (minPen === penRight) rx = b.maxX + radius;
          else if (minPen === penFront) rz = b.minZ - radius;
          else rz = b.maxZ + radius;
        }
      }
    }
  }

  return { x: rx, z: rz };
}

/**
 * Slab method ray-vs-AABB intersection for smooth wall-clip camera pull-in.
 * Returns nearest hit distance in [0, maxDist] or null if no hit.
 */
export function raycastAABBs(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  colliders: readonly AABB[],
): number | null {
  let nearest: number | null = null;

  for (let i = 0; i < colliders.length; i++) {
    const b = colliders[i];
    if (!b.enabled || b.blocksCamera === false) continue;

    let tmin = 0;
    let tmax = maxDist;

    // X slab
    if (Math.abs(dx) < 1e-6) {
      if (ox < b.minX || ox > b.maxX) continue;
    } else {
      const inv = 1 / dx;
      let t1 = (b.minX - ox) * inv;
      let t2 = (b.maxX - ox) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    // Y slab
    if (Math.abs(dy) < 1e-6) {
      if (oy < b.minY || oy > b.maxY) continue;
    } else {
      const inv = 1 / dy;
      let t1 = (b.minY - oy) * inv;
      let t2 = (b.maxY - oy) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    // Z slab
    if (Math.abs(dz) < 1e-6) {
      if (oz < b.minZ || oz > b.maxZ) continue;
    } else {
      const inv = 1 / dz;
      let t1 = (b.minZ - oz) * inv;
      let t2 = (b.maxZ - oz) * inv;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    if (tmin >= 0 && tmin <= maxDist) {
      if (nearest === null || tmin < nearest) {
        nearest = tmin;
      }
    }
  }

  return nearest;
}
