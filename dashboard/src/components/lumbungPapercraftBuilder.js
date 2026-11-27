import * as THREE from 'three';

// Shared silhouette proportions matching original Silo-Guard Lumbung / Leuit geometry
export function roofArchWidth(t) {
  return 0.74 * Math.pow(Math.sin(t * Math.PI * 0.485), 0.78);
}

export function roofArchY(t, zNorm) {
  const saddleLift = 0.055 * (zNorm * zNorm) * (1 - t * 0.85);
  return 1.18 - 1.02 * Math.pow(t, 1.3) + saddleLift;
}

export function roofOverhangZ(t, zSign) {
  return zSign * (0.70 - 0.09 * t);
}

// Create ultra-subtle procedural matte paper grain textures (bump + high roughness)
export function createPaperTextures() {
  const size = 256;

  // 1. Gentle matte cellulose fiber bump map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  const bImg = bCtx.createImageData(size, size);
  const bData = bImg.data;

  // Deterministic pseudo-random PRNG for clean consistent paper texture
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < bData.length; i += 4) {
    const grain = 128 + Math.round((rand() - 0.5) * 22);
    bData[i] = grain;
    bData[i + 1] = grain;
    bData[i + 2] = grain;
    bData[i + 3] = 255;
  }
  bCtx.putImageData(bImg, 0, 0);

  // Subtle short paper fibers
  bCtx.lineWidth = 0.8;
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const ang = rand() * Math.PI * 2;
    const len = 3 + rand() * 7;
    const lum = rand() > 0.5 ? 142 : 114;
    bCtx.strokeStyle = `rgba(${lum},${lum},${lum},0.16)`;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bCtx.stroke();
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3.2, 3.2);

  // 2. High-roughness matte paper map (keeps effective roughness 0.90 - 0.99)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);
  const rData = rImg.data;

  for (let i = 0; i < rData.length; i += 4) {
    const val = 232 + Math.round(rand() * 20);
    rData[i] = val;
    rData[i + 1] = val;
    rData[i + 2] = val;
    rData[i + 3] = 255;
  }
  rCtx.putImageData(rImg, 0, 0);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3.2, 3.2);

  return { bumpMap, roughnessMap };
}

// Dual material pair: [main cardstock face, slightly darker cut paper edge]
function createPaperPair(faceHex, edgeHex, textures) {
  const faceMat = new THREE.MeshStandardMaterial({
    color: faceHex,
    roughness: 0.95,
    metalness: 0.0,
    bumpMap: textures.bumpMap,
    bumpScale: 0.0038,
    roughnessMap: textures.roughnessMap
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: edgeHex,
    roughness: 0.98,
    metalness: 0.0,
    bumpMap: textures.bumpMap,
    bumpScale: 0.0065,
    roughnessMap: textures.roughnessMap
  });
  return [faceMat, edgeMat];
}

// Create beveled extruded 2D cardstock panel centered on XY with optional taper
function createCardstockQuadGeo(widthBot, widthTop, height, thickness, bevel = 0.003) {
  const hwBot = widthBot * 0.5;
  const hwTop = widthTop * 0.5;
  const hh = height * 0.5;
  const r = Math.min(0.012, widthBot * 0.14, height * 0.14);

  const shape = new THREE.Shape();
  shape.moveTo(-hwBot + r, -hh);
  shape.lineTo(hwBot - r, -hh);
  shape.quadraticCurveTo(hwBot, -hh, hwBot, -hh + r);
  shape.lineTo(hwTop, hh - r);
  shape.quadraticCurveTo(hwTop, hh, hwTop - r, hh);
  shape.lineTo(-hwTop + r, hh);
  shape.quadraticCurveTo(-hwTop, hh, -hwTop, hh - r);
  shape.lineTo(-hwBot, -hh + r);
  shape.quadraticCurveTo(-hwBot, -hh, -hwBot + r, -hh);

  const extrudeDepth = Math.max(0.004, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 3
  });
  // Shift so back face sits cleanly at z = 0, front face at z = thickness
  geo.translate(0, 0, bevel);
  return geo;
}

// Create solid octagonal/chamfered tapered prism with clean UVs & normals
function createChamferedFrustumGeo(rxBot, rzBot, chamferBot, rxTop, rzTop, chamferTop, yBot, yTop) {
  const makeRing = (rx, rz, c, y) => {
    const cx = Math.max(0.01, rx - c);
    const cz = Math.max(0.01, rz - c);
    return [
      [cx, y, rz],
      [rx, y, cz],
      [rx, y, -cz],
      [cx, y, -rz],
      [-cx, y, -rz],
      [-rx, y, -cz],
      [-rx, y, cz],
      [-cx, y, rz]
    ];
  };

  const bot = makeRing(rxBot, rzBot, chamferBot, yBot);
  const top = makeRing(rxTop, rzTop, chamferTop, yTop);

  const positions = [];
  const uvs = [];

  const pushTri = (a, b, c, uva, uvb, uvc) => {
    positions.push(...a, ...b, ...c);
    uvs.push(...uva, ...uvb, ...uvc);
  };

  // Side walls (group 1 edge shade feel) vs top/bottom (group 0)
  const sideStart = 0;
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8;
    pushTri(bot[i], bot[n], top[n], [0, 0], [1, 0], [1, 1]);
    pushTri(bot[i], top[n], top[i], [0, 0], [1, 1], [0, 1]);
  }
  const sideCount = positions.length / 3 - sideStart;

  const capStart = positions.length / 3;
  const centerTop = [0, yTop, 0];
  const centerBot = [0, yBot, 0];
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8;
    pushTri(centerTop, top[i], top[n], [0.5, 0.5], [1, 0.5], [0.5, 1]);
    pushTri(centerBot, bot[n], bot[i], [0.5, 0.5], [0.5, 1], [1, 0.5]);
  }
  const capCount = positions.length / 3 - capStart;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.clearGroups();
  geo.addGroup(sideStart, sideCount, 0);
  geo.addGroup(capStart, capCount, 1);
  geo.computeVertexNormals();
  return geo;
}

// Custom watertight curved cardstock shingle tier (unshared vertices between faces & cut edges)
function createCurvedRoofTierGeo({
  sideSign,
  tStart,
  tEnd,
  zScale = 1.0,
  liftStart = 0.002,
  liftEnd = 0.028,
  thickness = 0.017,
  sSteps = 6,
  zSteps = 10
}) {
  const outerGrid = [];
  const innerGrid = [];

  for (let kz = 0; kz <= zSteps; kz++) {
    const u = kz / zSteps;
    const zNorm = u * 2 - 1;
    const outerRow = [];
    const innerRow = [];

    for (let js = 0; js <= sSteps; js++) {
      const v = js / sSteps;
      const t = tStart + (tEnd - tStart) * v;

      // Evaluate base arch point + finite difference slope normal
      const dt = 0.004;
      const tA = Math.max(0.001, t - dt);
      const tB = Math.min(1.04, t + dt);

      const x0 = sideSign * roofArchWidth(t);
      const y0 = roofArchY(t, zNorm);
      const zBack = roofOverhangZ(t, -1) * zScale;
      const zFront = roofOverhangZ(t, 1) * zScale;
      const z0 = zBack + (zFront - zBack) * u;

      const dx = sideSign * (roofArchWidth(tB) - roofArchWidth(tA));
      const dy = roofArchY(tB, zNorm) - roofArchY(tA, zNorm);
      // Slope tangent along t goes down-outward; outward perpendicular is ( -dy * sideSign? Wait: for right side dx>0, dy<0 -> (-dy, dx) = (+, +)! For left side dx<0, dy<0 -> (dy, -dx) = (-, +)! )
      let nx = sideSign > 0 ? -dy : dy;
      let ny = sideSign > 0 ? dx : -dx;
      const nLen = Math.hypot(nx, ny) || 1;
      nx /= nLen;
      ny /= nLen;

      const dIn = liftStart + (liftEnd - liftStart) * v;
      const dOut = dIn + thickness;

      outerRow.push([x0 + nx * dOut, y0 + ny * dOut, z0]);
      innerRow.push([x0 + nx * dIn, y0 + ny * dIn, z0]);
    }
    outerGrid.push(outerRow);
    innerGrid.push(innerRow);
  }

  const positions = [];
  const uvs = [];
  const pushQuad = (p0, p1, p2, p3, uv0, uv1, uv2, uv3) => {
    positions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    uvs.push(...uv0, ...uv1, ...uv2, ...uv0, ...uv2, ...uv3);
  };

  // Group 0: Top & Bottom flat cardstock faces
  const surfStart = 0;
  for (let k = 0; k < zSteps; k++) {
    for (let j = 0; j < sSteps; j++) {
      const u0 = k / zSteps;
      const u1 = (k + 1) / zSteps;
      const v0 = j / sSteps;
      const v1 = (j + 1) / sSteps;

      if (sideSign > 0) {
        pushQuad(
          outerGrid[k][j],
          outerGrid[k + 1][j],
          outerGrid[k + 1][j + 1],
          outerGrid[k][j + 1],
          [u0, v0], [u1, v0], [u1, v1], [u0, v1]
        );
        pushQuad(
          innerGrid[k + 1][j],
          innerGrid[k][j],
          innerGrid[k][j + 1],
          innerGrid[k + 1][j + 1],
          [u1, v0], [u0, v0], [u0, v1], [u1, v1]
        );
      } else {
        pushQuad(
          outerGrid[k + 1][j],
          outerGrid[k][j],
          outerGrid[k][j + 1],
          outerGrid[k + 1][j + 1],
          [u1, v0], [u0, v0], [u0, v1], [u1, v1]
        );
        pushQuad(
          innerGrid[k][j],
          innerGrid[k + 1][j],
          innerGrid[k + 1][j + 1],
          innerGrid[k][j + 1],
          [u0, v0], [u1, v0], [u1, v1], [u0, v1]
        );
      }
    }
  }
  const surfCount = positions.length / 3 - surfStart;

  // Helper to build crisp planar-normal side cut edge strips cleanly
  const edgePositions = [];
  const edgeUvs = [];
  const pushEdgeQuad = (p0, p1, p2, p3) => {
    edgePositions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
    edgeUvs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  };

  // Lower overlapping cardstock cut edge (v = sSteps) & upper edge (v = 0)
  for (let k = 0; k < zSteps; k++) {
    if (sideSign > 0) {
      pushEdgeQuad(innerGrid[k][sSteps], outerGrid[k][sSteps], outerGrid[k + 1][sSteps], innerGrid[k + 1][sSteps]);
      pushEdgeQuad(outerGrid[k][0], innerGrid[k][0], innerGrid[k + 1][0], outerGrid[k + 1][0]);
    } else {
      pushEdgeQuad(innerGrid[k][sSteps], innerGrid[k + 1][sSteps], outerGrid[k + 1][sSteps], outerGrid[k][sSteps]);
      pushEdgeQuad(innerGrid[k][0], outerGrid[k][0], outerGrid[k + 1][0], innerGrid[k + 1][0]);
    }
  }

  // Front (k = zSteps) & Back (k = 0) arched paper cut edges
  for (let j = 0; j < sSteps; j++) {
    if (sideSign > 0) {
      pushEdgeQuad(outerGrid[zSteps][j], innerGrid[zSteps][j], innerGrid[zSteps][j + 1], outerGrid[zSteps][j + 1]);
      pushEdgeQuad(innerGrid[0][j], outerGrid[0][j], outerGrid[0][j + 1], innerGrid[0][j + 1]);
    } else {
      pushEdgeQuad(innerGrid[zSteps][j], outerGrid[zSteps][j], outerGrid[zSteps][j + 1], innerGrid[zSteps][j + 1]);
      pushEdgeQuad(outerGrid[0][j], innerGrid[0][j], innerGrid[0][j + 1], outerGrid[0][j + 1]);
    }
  }

  // Compute smooth normals separately for curved cardstock faces vs crisp flat cut edges
  const surfGeo = new THREE.BufferGeometry();
  surfGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  surfGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  surfGeo.computeVertexNormals();
  const surfNormals = Array.from(surfGeo.attributes.normal.array);

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
  edgeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(edgeUvs, 2));
  edgeGeo.computeVertexNormals();
  const edgeNormals = Array.from(edgeGeo.attributes.normal.array);

  const edgeCount = edgePositions.length / 3;
  const combinedGeo = new THREE.BufferGeometry();
  combinedGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([...positions, ...edgePositions], 3)
  );
  combinedGeo.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute([...surfNormals, ...edgeNormals], 3)
  );
  combinedGeo.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute([...uvs, ...edgeUvs], 2)
  );
  combinedGeo.clearGroups();
  combinedGeo.addGroup(surfStart, surfCount, 0);
  combinedGeo.addGroup(surfCount, edgeCount, 1);

  surfGeo.dispose();
  edgeGeo.dispose();
  return combinedGeo;
}

// Create extruded arched gable tympanum or frame border
function createGableArchShapeGeo(scaleFactor, minY, depth, bevel = 0.003, hollowInnerFactor = null) {
  const outer = new THREE.Shape();
  const steps = 16;

  // Start at bottom-left, trace right-up-left arch cleanly
  for (let i = 0; i <= steps; i++) {
    const t = 1 - i / steps;
    const px = -roofArchWidth(t) * scaleFactor;
    const py = Math.max(minY, roofArchY(t, 1) - (1 - scaleFactor) * 0.25);
    if (i === 0) outer.moveTo(px, minY);
    outer.lineTo(px, py);
  }
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = roofArchWidth(t) * scaleFactor;
    const py = Math.max(minY, roofArchY(t, 1) - (1 - scaleFactor) * 0.25);
    outer.lineTo(px, py);
  }
  outer.lineTo(roofArchWidth(1) * scaleFactor, minY);
  outer.closePath();

  if (hollowInnerFactor) {
    const hole = new THREE.Path();
    const f = hollowInnerFactor;
    const hMinY = minY + 0.04;
    for (let i = 0; i <= steps; i++) {
      const t = 1 - i / steps;
      const px = -roofArchWidth(t) * f;
      const py = Math.max(hMinY, roofArchY(t, 1) - (1 - f) * 0.35);
      if (i === 0) hole.moveTo(px, hMinY);
      hole.lineTo(px, py);
    }
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = roofArchWidth(t) * f;
      const py = Math.max(hMinY, roofArchY(t, 1) - (1 - f) * 0.35);
      hole.lineTo(px, py);
    }
    hole.lineTo(roofArchWidth(1) * f, hMinY);
    hole.closePath();
    outer.holes.push(hole);
  }

  return new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 14
  });
}

// Folded V-cap paper ridge spline crowning apex
function createRidgeCapGeo() {
  const zSteps = 10;
  const halfW = 0.072;
  const dropY = 0.055;
  const thick = 0.018;

  const positions = [];
  const uvs = [];
  const edgePositions = [];
  const edgeUvs = [];

  const pushTri = (arr, uvArr, a, b, c, ua, ub, uc) => {
    arr.push(...a, ...b, ...c);
    uvArr.push(...ua, ...ub, ...uc);
  };

  for (let k = 0; k < zSteps; k++) {
    const u0 = k / zSteps;
    const u1 = (k + 1) / zSteps;
    const zn0 = u0 * 2 - 1;
    const zn1 = u1 * 2 - 1;

    const z0 = roofOverhangZ(0, -1) + (roofOverhangZ(0, 1) - roofOverhangZ(0, -1)) * u0;
    const z1 = roofOverhangZ(0, -1) + (roofOverhangZ(0, 1) - roofOverhangZ(0, -1)) * u1;

    const yApex0 = roofArchY(0, zn0) + 0.052;
    const yApex1 = roofArchY(0, zn1) + 0.052;

    const L0 = [-halfW, yApex0 - dropY, z0];
    const C0 = [0, yApex0, z0];
    const R0 = [halfW, yApex0 - dropY, z0];

    const L1 = [-halfW, yApex1 - dropY, z1];
    const C1 = [0, yApex1, z1];
    const R1 = [halfW, yApex1 - dropY, z1];

    const Li0 = [-halfW, yApex0 - dropY - thick, z0];
    const Ci0 = [0, yApex0 - thick, z0];
    const Ri0 = [halfW, yApex0 - dropY - thick, z0];

    const Li1 = [-halfW, yApex1 - dropY - thick, z1];
    const Ci1 = [0, yApex1 - thick, z1];
    const Ri1 = [halfW, yApex1 - dropY - thick, z1];

    // Right top & left top surfaces (clean separated normals via unshared tris)
    pushTri(positions, uvs, C0, C1, R1, [u0, 0], [u1, 0], [u1, 1]);
    pushTri(positions, uvs, C0, R1, R0, [u0, 0], [u1, 1], [u0, 1]);

    pushTri(positions, uvs, C1, C0, L0, [u1, 0], [u0, 0], [u0, 1]);
    pushTri(positions, uvs, C1, L0, L1, [u1, 0], [u0, 1], [u1, 1]);

    // Underside inner faces
    pushTri(positions, uvs, Ci1, Ci0, Ri0, [u1, 0], [u0, 0], [u0, 1]);
    pushTri(positions, uvs, Ci1, Ri0, Ri1, [u1, 0], [u0, 1], [u1, 1]);

    pushTri(positions, uvs, Ci0, Ci1, Li1, [u0, 0], [u1, 0], [u1, 1]);
    pushTri(positions, uvs, Ci0, Li1, Li0, [u0, 0], [u1, 1], [u0, 1]);

    // Cut edges left/right
    pushTri(edgePositions, edgeUvs, R0, R1, Ri1, [0, 0], [1, 0], [1, 1]);
    pushTri(edgePositions, edgeUvs, R0, Ri1, Ri0, [0, 0], [1, 1], [0, 1]);
    pushTri(edgePositions, edgeUvs, L1, L0, Li0, [0, 0], [1, 0], [1, 1]);
    pushTri(edgePositions, edgeUvs, L1, Li0, Li1, [0, 0], [1, 1], [0, 1]);

    if (k === 0) {
      pushTri(edgePositions, edgeUvs, C0, R0, Ri0, [0, 0], [1, 0], [1, 1]);
      pushTri(edgePositions, edgeUvs, C0, Ri0, Ci0, [0, 0], [1, 1], [0, 1]);
      pushTri(edgePositions, edgeUvs, L0, C0, Ci0, [0, 0], [1, 0], [1, 1]);
      pushTri(edgePositions, edgeUvs, L0, Ci0, Li0, [0, 0], [1, 1], [0, 1]);
    }
    if (k === zSteps - 1) {
      pushTri(edgePositions, edgeUvs, R1, C1, Ci1, [0, 0], [1, 0], [1, 1]);
      pushTri(edgePositions, edgeUvs, R1, Ci1, Ri1, [0, 0], [1, 1], [0, 1]);
      pushTri(edgePositions, edgeUvs, C1, L1, Li1, [0, 0], [1, 0], [1, 1]);
      pushTri(edgePositions, edgeUvs, C1, Li1, Ci1, [0, 0], [1, 1], [0, 1]);
    }
  }

  const surfGeo = new THREE.BufferGeometry();
  surfGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  surfGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  surfGeo.computeVertexNormals();
  const surfNorm = Array.from(surfGeo.attributes.normal.array);

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgePositions, 3));
  edgeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(edgeUvs, 2));
  edgeGeo.computeVertexNormals();
  const edgeNorm = Array.from(edgeGeo.attributes.normal.array);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...positions, ...edgePositions], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([...surfNorm, ...edgeNorm], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([...uvs, ...edgeUvs], 2));
  geo.clearGroups();
  geo.addGroup(0, positions.length / 3, 0);
  geo.addGroup(positions.length / 3, edgePositions.length / 3, 1);

  surfGeo.dispose();
  edgeGeo.dispose();
  return geo;
}

// Helper to create a beveled circular paper disc centered on XY then laid horizontally on XZ
function createPaperDiscGeo(radius, depth, bevel = 0.003, segs = 28) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.004, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: segs
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// Helper for extruded beveled ring (for fan cowl & sensor ring)
function createPaperRingGeo(outerR, innerR, depth, bevel = 0.0025, segs = 28) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.004, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: segs
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// Soft radial shadow disc canvas for ambient floor grounding
function createSoftShadowPlaneTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(38, 52, 43, 0.24)');
  grad.addColorStop(0.45, 'rgba(78, 94, 82, 0.11)');
  grad.addColorStop(1, 'rgba(246, 245, 241, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function buildPapercraftLumbungDiorama() {
  const root = new THREE.Group();
  const textures = createPaperTextures();
  const shadowTex = createSoftShadowPlaneTexture();
  const createdTextures = [textures.bumpMap, textures.roughnessMap, shadowTex];

  // Exact Prompt Palette -> Matte Paper Pairs [Face, Cut Edge]
  const mats = {
    forestDark: createPaperPair('#456B54', '#33523F', textures),
    forestMid: createPaperPair('#5D8169', '#496854', textures),
    sageRich: createPaperPair('#7B9681', '#637C69', textures),
    sageGreen: createPaperPair('#A9B9A1', '#8E9F86', textures),
    lightSage: createPaperPair('#C4CFBA', '#A7B49D', textures),
    warmPaper: createPaperPair('#E9E5D9', '#CFC8B5', textures),
    softCream: createPaperPair('#DDD8C9', '#C3BCA8', textures),
    grayGreen: createPaperPair('#929F91', '#778476', textures),
    grayGreenLight: createPaperPair('#A8B4A4', '#8B9887', textures),
    gableRecess: createPaperPair('#345240', '#263E30', textures),
    doorRecess: createPaperPair('#2B4335', '#1F3227', textures),
    mutedYellow: createPaperPair('#D8B66B', '#BC9B52', textures)
  };

  // Interactive & Telemetry Emissive Materials
  const sensorLedMat = new THREE.MeshStandardMaterial({
    color: 0xd6ef35,
    emissive: 0xd6ef35,
    emissiveIntensity: 0.85,
    roughness: 0.45,
    metalness: 0.0
  });

  const fanLedMat = new THREE.MeshStandardMaterial({
    color: 0x929f91,
    emissive: 0xd6ef35,
    emissiveIntensity: 0.0,
    roughness: 0.55,
    metalness: 0.0
  });

  const airflowRingMat = new THREE.MeshBasicMaterial({
    color: 0x8da391,
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });

  const addShadowMesh = (mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // ===========================================================================
  // 1. ROOF ASSEMBLY — Cascading Overlapping Cardstock Tiers + Layered Gables
  // ===========================================================================
  const roofGroup = new THREE.Group();
  root.add(roofGroup);

  // Inner solid arched under-shell backing
  const innerCoreMat = [mats.gableRecess[0], mats.gableRecess[1]];
  for (const side of [1, -1]) {
    const baseShellGeo = createCurvedRoofTierGeo({
      sideSign: side,
      tStart: 0.02,
      tEnd: 1.0,
      zScale: 0.96,
      liftStart: -0.018,
      liftEnd: -0.014,
      thickness: 0.018,
      sSteps: 8,
      zSteps: 8
    });
    roofGroup.add(addShadowMesh(new THREE.Mesh(baseShellGeo, innerCoreMat)));
  }

  // 5 Cascading Shingle Cardstock Tiers per slope (clear stepped thickness & shadow ribs)
  const shingleTiers = [
    { tStart: 0.78, tEnd: 1.03, pair: mats.lightSage, zScale: 1.0 },
    { tStart: 0.58, tEnd: 0.83, pair: mats.sageGreen, zScale: 1.005 },
    { tStart: 0.39, tEnd: 0.63, pair: mats.sageRich, zScale: 1.01 },
    { tStart: 0.21, tEnd: 0.44, pair: mats.forestMid, zScale: 1.015 },
    { tStart: 0.04, tEnd: 0.26, pair: mats.forestDark, zScale: 1.02 }
  ];

  for (const tier of shingleTiers) {
    for (const side of [1, -1]) {
      const geo = createCurvedRoofTierGeo({
        sideSign: side,
        tStart: tier.tStart,
        tEnd: tier.tEnd,
        zScale: tier.zScale,
        liftStart: 0.002,
        liftEnd: 0.029,
        thickness: 0.016,
        sSteps: 5,
        zSteps: 10
      });
      roofGroup.add(addShadowMesh(new THREE.Mesh(geo, tier.pair)));
    }
  }

  // Folded Paper Ridge Cap (Bubungan)
  const ridgeCapGeo = createRidgeCapGeo();
  roofGroup.add(addShadowMesh(new THREE.Mesh(ridgeCapGeo, mats.forestDark)));

  // Layered Front & Back Recessed Gable Tympanums (under the overhanging roof arches)
  for (const zSign of [1, -1]) {
    const gableLayer = new THREE.Group();
    const zBase = zSign * 0.43;

    // Layer 1: Dark Forest inner gable card
    const backingGeo = createGableArchShapeGeo(0.86, 0.19, 0.022, 0.003);
    const backingMesh = addShadowMesh(new THREE.Mesh(backingGeo, mats.gableRecess));
    backingMesh.position.z = zSign > 0 ? zBase - 0.022 : zBase;
    gableLayer.add(backingMesh);

    // Layer 2: Stepped Sage Green Arched Cutout Frame
    const archTrimGeo = createGableArchShapeGeo(0.86, 0.19, 0.016, 0.003, 0.66);
    const archTrimMesh = addShadowMesh(new THREE.Mesh(archTrimGeo, mats.sageGreen));
    archTrimMesh.position.z = zSign > 0 ? zBase + 0.003 : zBase - 0.019;
    gableLayer.add(archTrimMesh);

    // Layer 3: Small Warm Paper diamond emblem tucked under gable peak
    const emblemShape = new THREE.Shape();
    emblemShape.moveTo(0, 0.065);
    emblemShape.lineTo(0.052, 0);
    emblemShape.lineTo(0, -0.065);
    emblemShape.lineTo(-0.052, 0);
    emblemShape.closePath();
    const emblemGeo = new THREE.ExtrudeGeometry(emblemShape, {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 1
    });
    const emblemMesh = addShadowMesh(new THREE.Mesh(emblemGeo, mats.warmPaper));
    emblemMesh.position.set(0, 0.66, zSign > 0 ? zBase + 0.012 : zBase - 0.022);
    gableLayer.add(emblemMesh);

    roofGroup.add(gableLayer);
  }

  // ===========================================================================
  // 2. MAIN BODY — Tapered Chamber + Stepped Vertical Cardstock Wall Panels
  // ===========================================================================
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Inner airtight chamfered frustum core (inset cleanly behind layered wall panels)
  const coreGeo = createChamferedFrustumGeo(0.375, 0.315, 0.075, 0.495, 0.415, 0.095, -0.598, 0.22);
  bodyGroup.add(addShadowMesh(new THREE.Mesh(coreGeo, mats.lightSage)));

  // Helper to construct 1 sloped facade's vertically layered cardstock panels
  const buildLayeredWall = ({ widthBot, widthTop, height, zCenter, tiltX, rotY, includeDoorAndSensor }) => {
    const wallPivot = new THREE.Group();
    wallPivot.rotation.y = rotY;

    const slopeGroup = new THREE.Group();
    slopeGroup.position.set(0, -0.19, zCenter);
    slopeGroup.rotation.x = tiltX;
    wallPivot.add(slopeGroup);

    // Layer 1: Full-width Soft Cream recessed cardstock backing sheet (z: 0.002 -> 0.016)
    const backPanelGeo = createCardstockQuadGeo(widthBot, widthTop, height, 0.014, 0.0025);
    const backPanelMesh = addShadowMesh(new THREE.Mesh(backPanelGeo, mats.softCream));
    backPanelMesh.position.z = 0.002;
    slopeGroup.add(backPanelMesh);

    // Layer 2: Left & Right vertical stepped Warm Paper panels (z: 0.018 -> 0.032)
    const sideWBot = widthBot * 0.28;
    const sideWTop = widthTop * 0.28;
    const slatH = height * 0.94;
    const sideGeo = createCardstockQuadGeo(sideWBot, sideWTop, slatH, 0.014, 0.0028);

    const leftSlat = addShadowMesh(new THREE.Mesh(sideGeo, mats.warmPaper));
    leftSlat.position.set(-(widthBot + widthTop) * 0.165, 0, 0.018);
    slopeGroup.add(leftSlat);

    const rightSlat = addShadowMesh(new THREE.Mesh(sideGeo, mats.warmPaper));
    rightSlat.position.set((widthBot + widthTop) * 0.165, 0, 0.018);
    slopeGroup.add(rightSlat);

    // Layer 3: Raised Center Overlapping Vertical Paper Panel (z: 0.034 -> 0.049)
    const midWBot = widthBot * 0.42;
    const midWTop = widthTop * 0.42;
    const midGeo = createCardstockQuadGeo(midWBot, midWTop, height * 0.97, 0.015, 0.003);
    const midMesh = addShadowMesh(new THREE.Mesh(midGeo, mats.warmPaper));
    midMesh.position.set(0, 0, 0.034);
    slopeGroup.add(midMesh);

    // Layer 4: Horizontal Layered Light Sage Timber Belts framing upper & lower bands (z: 0.051 -> 0.064)
    const upperBeltGeo = createCardstockQuadGeo(widthTop * 0.98, widthTop * 1.0, 0.048, 0.013, 0.0025);
    const upperBelt = addShadowMesh(new THREE.Mesh(upperBeltGeo, mats.lightSage));
    upperBelt.position.set(0, 0.31, 0.051);
    slopeGroup.add(upperBelt);

    const lowerBeltGeo = createCardstockQuadGeo(widthBot * 0.99, widthBot * 1.02, 0.046, 0.013, 0.0025);
    const lowerBelt = addShadowMesh(new THREE.Mesh(lowerBeltGeo, mats.lightSage));
    lowerBelt.position.set(0, -0.30, 0.051);
    slopeGroup.add(lowerBelt);

    // Front Facade Exclusive: Layered Pintu Leuit + Integrated Papercraft IoT Sensor Module
    if (includeDoorAndSensor) {
      // --- A. Layered Pintu Leuit (Loft Hatch Door, offset left-center x = -0.05) ---
      const doorGroup = new THREE.Group();
      doorGroup.position.set(-0.045, 0.01, 0.052);
      slopeGroup.add(doorGroup);

      // Door outer Forest Green trim card
      const doorFrameGeo = createCardstockQuadGeo(0.22, 0.22, 0.34, 0.014, 0.003);
      doorGroup.add(addShadowMesh(new THREE.Mesh(doorFrameGeo, mats.forestDark)));

      // Door inner raised Warm Paper frame
      const doorBezelGeo = createCardstockQuadGeo(0.185, 0.185, 0.30, 0.013, 0.0025);
      const doorBezel = addShadowMesh(new THREE.Mesh(doorBezelGeo, mats.warmPaper));
      doorBezel.position.z = 0.015;
      doorGroup.add(doorBezel);

      // Deep shadowed recessed doorway card
      const doorBackGeo = createCardstockQuadGeo(0.135, 0.135, 0.245, 0.008, 0.0015);
      const doorBack = addShadowMesh(new THREE.Mesh(doorBackGeo, mats.doorRecess));
      doorBack.position.z = 0.025;
      doorGroup.add(doorBack);

      // Vertical double shutter cardstock leaves inside doorway
      const shutterGeo = createCardstockQuadGeo(0.058, 0.058, 0.225, 0.010, 0.002);
      const shutterL = addShadowMesh(new THREE.Mesh(shutterGeo, mats.sageGreen));
      shutterL.position.set(-0.033, 0, 0.032);
      doorGroup.add(shutterL);

      const shutterR = addShadowMesh(new THREE.Mesh(shutterGeo, mats.sageGreen));
      shutterR.position.set(0.033, 0, 0.032);
      doorGroup.add(shutterR);

      // Muted Yellow wooden paper latch handle
      const latchGeo = createPaperDiscGeo(0.013, 0.010, 0.002, 16);
      latchGeo.rotateX(Math.PI / 2);
      const latchMesh = addShadowMesh(new THREE.Mesh(latchGeo, mats.mutedYellow));
      latchMesh.position.set(0.016, -0.01, 0.043);
      doorGroup.add(latchMesh);

      // --- B. Integrated Layered Paper-Tech IoT Sensor Node (Front-Right Upper Panel) ---
      const sensorGroup = new THREE.Group();
      sensorGroup.name = 'IoTSensorUnit';
      sensorGroup.position.set(0.225, 0.03, 0.052);
      slopeGroup.add(sensorGroup);

      // Layer 1: Dark Forest mounting bracket plate + conduit stem up to roof eave
      const mountGeo = createCardstockQuadGeo(0.145, 0.145, 0.215, 0.012, 0.0025);
      sensorGroup.add(addShadowMesh(new THREE.Mesh(mountGeo, mats.forestDark)));

      const conduitGeo = createCardstockQuadGeo(0.022, 0.022, 0.26, 0.009, 0.002);
      const conduitMesh = addShadowMesh(new THREE.Mesh(conduitGeo, mats.forestDark));
      conduitMesh.position.set(0, 0.21, -0.002);
      sensorGroup.add(conduitMesh);

      // Layer 2: Warm Paper beveled microcontroller & DHT22/MQ-135 sensor casing
      const casingGeo = createCardstockQuadGeo(0.118, 0.118, 0.182, 0.024, 0.0035);
      const casingMesh = addShadowMesh(new THREE.Mesh(casingGeo, mats.warmPaper));
      casingMesh.position.z = 0.013;
      casingMesh.userData = { interactiveAction: 'sensor' };
      sensorGroup.add(casingMesh);

      // Layer 3: Light Sage recessed front louver faceplate
      const facePlateGeo = createCardstockQuadGeo(0.090, 0.090, 0.148, 0.011, 0.0022);
      const facePlateMesh = addShadowMesh(new THREE.Mesh(facePlateGeo, mats.lightSage));
      facePlateMesh.position.z = 0.038;
      facePlateMesh.userData = { interactiveAction: 'sensor' };
      sensorGroup.add(facePlateMesh);

      // Recessed dark sensor intake louvers (3 stepped horizontal micro-slits)
      const louverGeo = createCardstockQuadGeo(0.056, 0.056, 0.010, 0.006, 0.001);
      for (let li = 0; li < 3; li++) {
        const louver = addShadowMesh(new THREE.Mesh(louverGeo, mats.doorRecess));
        louver.position.set(0, -0.012 - li * 0.020, 0.048);
        sensorGroup.add(louver);
      }

      // Forest badge bar at top of sensor housing holding glowing Lime telemetry LED
      const ledBadgeGeo = createCardstockQuadGeo(0.068, 0.068, 0.038, 0.009, 0.002);
      const ledBadge = addShadowMesh(new THREE.Mesh(ledBadgeGeo, mats.forestDark));
      ledBadge.position.set(0, 0.036, 0.048);
      ledBadge.userData = { interactiveAction: 'sensor' };
      sensorGroup.add(ledBadge);

      const ledGeo = createPaperDiscGeo(0.012, 0.009, 0.002, 18);
      ledGeo.rotateX(Math.PI / 2);
      const ledMesh = new THREE.Mesh(ledGeo, sensorLedMat);
      ledMesh.position.set(-0.014, 0.036, 0.056);
      ledMesh.userData = { interactiveAction: 'sensor' };
      sensorGroup.add(ledMesh);

      // Secondary tiny Muted Yellow diagnostic node beside LED
      const subDotGeo = createPaperDiscGeo(0.006, 0.007, 0.0015, 14);
      subDotGeo.rotateX(Math.PI / 2);
      const subDot = new THREE.Mesh(subDotGeo, mats.mutedYellow);
      subDot.position.set(0.016, 0.036, 0.056);
      sensorGroup.add(subDot);

      // Compact external LoRa paper antenna tip protruding neatly on side of casing
      const antStickGeo = createCardstockQuadGeo(0.014, 0.011, 0.072, 0.010, 0.002);
      const antStick = addShadowMesh(new THREE.Mesh(antStickGeo, mats.forestDark));
      antStick.position.set(0.042, 0.115, 0.020);
      sensorGroup.add(antStick);
    }

    bodyGroup.add(wallPivot);
  };

  // Exact wall tilt angles matching core frustum flare
  const zTilt = Math.atan2(0.415 - 0.315, 0.82); // Front/Back flare angle
  const xTilt = Math.atan2(0.495 - 0.375, 0.82); // Left/Right flare angle

  // Front Wall (+Z) with Pintu Leuit & IoT Sensor
  buildLayeredWall({
    widthBot: 0.60,
    widthTop: 0.78,
    height: 0.79,
    zCenter: 0.365,
    tiltX: zTilt,
    rotY: 0,
    includeDoorAndSensor: true
  });

  // Back Wall (-Z)
  buildLayeredWall({
    widthBot: 0.60,
    widthTop: 0.78,
    height: 0.79,
    zCenter: 0.365,
    tiltX: zTilt,
    rotY: Math.PI,
    includeDoorAndSensor: false
  });

  // Right Wall (+X)
  buildLayeredWall({
    widthBot: 0.48,
    widthTop: 0.62,
    height: 0.79,
    zCenter: 0.435,
    tiltX: xTilt,
    rotY: Math.PI / 2,
    includeDoorAndSensor: false
  });

  // Left Wall (-X)
  buildLayeredWall({
    widthBot: 0.48,
    widthTop: 0.62,
    height: 0.79,
    zCenter: 0.435,
    tiltX: xTilt,
    rotY: -Math.PI / 2,
    includeDoorAndSensor: false
  });

  // Corner Sage Green Vertical Cardstock Corner Wraps (concealing joints cleanly)
  const cornerTilt = Math.atan2(0.11, 0.82);
  const sharedCornerWrapGeo = createCardstockQuadGeo(0.088, 0.118, 0.79, 0.015, 0.003);
  for (const ang of [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.25, -Math.PI * 0.75]) {
    const cPivot = new THREE.Group();
    cPivot.rotation.y = ang;
    const cSlope = new THREE.Group();
    cSlope.position.set(0, -0.19, 0.455);
    cSlope.rotation.x = cornerTilt;
    cPivot.add(cSlope);

    cSlope.add(addShadowMesh(new THREE.Mesh(sharedCornerWrapGeo, mats.sageGreen)));
    bodyGroup.add(cPivot);
  }

  // ===========================================================================
  // 3. SUPPORT STRUCTURE — 2-Ply Deck, 4 Laminated Stilts & 2-Ply Gelebeg
  // ===========================================================================
  const supportGroup = new THREE.Group();
  root.add(supportGroup);

  // Elevated 2-Layer Platform Deck (y: -0.60 to -0.68)
  const upperDeckGeo = createChamferedFrustumGeo(0.465, 0.405, 0.082, 0.470, 0.410, 0.084, -0.638, -0.60);
  supportGroup.add(addShadowMesh(new THREE.Mesh(upperDeckGeo, mats.warmPaper)));

  const lowerDeckGeo = createChamferedFrustumGeo(0.435, 0.375, 0.075, 0.440, 0.380, 0.076, -0.682, -0.639);
  supportGroup.add(addShadowMesh(new THREE.Mesh(lowerDeckGeo, mats.grayGreen)));

  // 4 Corner Layered Rectangular Paper Stilts + 2-Ply Gelebeg Discs
  const stiltCoords = [
    [-0.335, -0.275],
    [0.335, -0.275],
    [-0.335, 0.275],
    [0.335, 0.275]
  ];

  // Build reusable layered stilt geometries
  const upperColGeo = createCardstockQuadGeo(0.068, 0.074, 0.138, 0.068, 0.004);
  upperColGeo.translate(0, 0, -0.034);
  const lowerColGeo = createCardstockQuadGeo(0.058, 0.066, 0.305, 0.058, 0.004);
  lowerColGeo.translate(0, 0, -0.029);

  // Subtle side cardstock lamination ribs on stilts (gives authentic laminated paper look)
  const lowerRibGeo = createCardstockQuadGeo(0.034, 0.038, 0.285, 0.074, 0.003);
  lowerRibGeo.translate(0, 0, -0.037);

  // Gelebeg 2-ply beveled discs
  const gelebegBotGeo = createPaperDiscGeo(0.118, 0.018, 0.0035, 28);
  const gelebegTopGeo = createPaperDiscGeo(0.100, 0.015, 0.003, 28);

  // Layered footing pads at stilt bottom
  const footingGeo = createPaperDiscGeo(0.056, 0.016, 0.003, 20);

  for (const [sx, sz] of stiltCoords) {
    const stiltAssembly = new THREE.Group();
    stiltAssembly.position.set(sx, 0, sz);

    // Upper square collar right beneath deck (y = -0.68 to -0.81)
    const upCol = addShadowMesh(new THREE.Mesh(upperColGeo, mats.grayGreenLight));
    upCol.position.y = -0.745;
    stiltAssembly.add(upCol);

    // 2-Ply Gelebeg Anti-Pest Cardstock Disc (y = -0.81 .. -0.84)
    const gBot = addShadowMesh(new THREE.Mesh(gelebegBotGeo, mats.lightSage));
    gBot.position.y = -0.832;
    stiltAssembly.add(gBot);

    const gTop = addShadowMesh(new THREE.Mesh(gelebegTopGeo, mats.warmPaper));
    gTop.position.y = -0.813;
    stiltAssembly.add(gTop);

    // Lower laminated paper stilt column (y = -0.83 to -1.14)
    const lowCol = addShadowMesh(new THREE.Mesh(lowerColGeo, mats.grayGreen));
    lowCol.position.y = -0.985;
    stiltAssembly.add(lowCol);

    // Crossed laminated cardstock rib strips around column
    const ribA = addShadowMesh(new THREE.Mesh(lowerRibGeo, mats.grayGreenLight));
    ribA.position.y = -0.985;
    stiltAssembly.add(ribA);

    const ribB = addShadowMesh(new THREE.Mesh(lowerRibGeo, mats.grayGreenLight));
    ribB.position.y = -0.985;
    ribB.rotation.y = Math.PI / 2;
    stiltAssembly.add(ribB);

    // Rounded layered paper footing at base
    const footMesh = addShadowMesh(new THREE.Mesh(footingGeo, mats.lightSage));
    footMesh.position.y = -1.145;
    stiltAssembly.add(footMesh);

    supportGroup.add(stiltAssembly);
  }

  // ===========================================================================
  // 4. UNDER-DECK INTEGRATED VENTILATION FAN ASSEMBLY (Interactive Kipas)
  // ===========================================================================
  const fanHousingGroup = new THREE.Group();
  fanHousingGroup.name = 'VentilationFanUnit';
  fanHousingGroup.position.set(0, -0.684, 0);
  root.add(fanHousingGroup);

  // Outer Forest Green paper shroud ring
  const cowlRingGeo = createPaperRingGeo(0.20, 0.145, 0.068, 0.0035, 32);
  const cowlRingMesh = addShadowMesh(new THREE.Mesh(cowlRingGeo, mats.forestDark));
  cowlRingMesh.position.y = -0.068;
  cowlRingMesh.userData = { interactiveAction: 'fan' };
  fanHousingGroup.add(cowlRingMesh);

  // Light Sage collar flange above cowl
  const cowlCollarGeo = createPaperRingGeo(0.22, 0.165, 0.018, 0.003, 32);
  const cowlCollarMesh = addShadowMesh(new THREE.Mesh(cowlCollarGeo, mats.lightSage));
  cowlCollarMesh.position.y = -0.018;
  cowlCollarMesh.userData = { interactiveAction: 'fan' };
  fanHousingGroup.add(cowlCollarMesh);

  // Dark inner duct recess plate
  const ductBackGeo = createPaperDiscGeo(0.16, 0.010, 0.002, 24);
  const ductBackMesh = addShadowMesh(new THREE.Mesh(ductBackGeo, mats.doorRecess));
  ductBackMesh.position.y = -0.012;
  fanHousingGroup.add(ductBackMesh);

  // Spinning Fan Rotor (6 angled cardstock blades + lime hub LED)
  const fanRotor = new THREE.Group();
  fanRotor.position.y = -0.042;
  fanHousingGroup.add(fanRotor);

  const hubGeo = createPaperDiscGeo(0.042, 0.022, 0.003, 20);
  const hubMesh = addShadowMesh(new THREE.Mesh(hubGeo, mats.warmPaper));
  hubMesh.position.y = -0.011;
  hubMesh.userData = { interactiveAction: 'fan' };
  fanRotor.add(hubMesh);

  const bladeGeo = createCardstockQuadGeo(0.036, 0.024, 0.092, 0.007, 0.0015);
  bladeGeo.translate(0, 0.072, -0.0035);
  for (let bi = 0; bi < 6; bi++) {
    const bladeHolder = new THREE.Group();
    bladeHolder.rotation.y = (bi / 6) * Math.PI * 2;
    const blade = addShadowMesh(new THREE.Mesh(bladeGeo, mats.sageGreen));
    blade.rotation.x = Math.PI * 0.42;
    blade.rotation.z = 0.24;
    blade.userData = { interactiveAction: 'fan' };
    bladeHolder.add(blade);
    fanRotor.add(bladeHolder);
  }

  // Bottom emissive status ring on exhaust rim (glows lime when fanOn = true)
  const fanStatusRingGeo = createPaperRingGeo(0.155, 0.143, 0.008, 0.001, 32);
  const fanStatusRing = new THREE.Mesh(fanStatusRingGeo, fanLedMat);
  fanStatusRing.position.y = -0.072;
  fanStatusRing.userData = { interactiveAction: 'fan' };
  fanHousingGroup.add(fanStatusRing);

  // ===========================================================================
  // 5. GROUND SHADOW CATCHER & SUBTLE AMBIENT CONTACT RING
  // ===========================================================================
  const groundGroup = new THREE.Group();
  groundGroup.position.y = -1.152;

  const shadowCatcherGeo = new THREE.PlaneGeometry(4.2, 4.2);
  shadowCatcherGeo.rotateX(-Math.PI / 2);
  const shadowCatcherMat = new THREE.ShadowMaterial({
    color: 0x1e2c23,
    opacity: 0.14
  });
  const shadowCatcher = new THREE.Mesh(shadowCatcherGeo, shadowCatcherMat);
  shadowCatcher.receiveShadow = true;
  groundGroup.add(shadowCatcher);

  // Soft radial ambient contact aura beneath stilts
  const aoPlaneGeo = new THREE.PlaneGeometry(1.85, 1.65);
  aoPlaneGeo.rotateX(-Math.PI / 2);
  const aoPlaneMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false
  });
  const aoPlane = new THREE.Mesh(aoPlaneGeo, aoPlaneMat);
  aoPlane.position.y = -0.002;
  groundGroup.add(aoPlane);

  // Subtle floor airflow indicator halo when ventilation fan runs
  const airflowGeo = new THREE.RingGeometry(0.44, 0.465, 48);
  airflowGeo.rotateX(-Math.PI / 2);
  const airflowMesh = new THREE.Mesh(airflowGeo, airflowRingMat);
  airflowMesh.position.y = 0.005;
  groundGroup.add(airflowMesh);

  // Cleanup utility to prevent WebGL / GPU memory leaks on unmount
  const disposeAll = () => {
    const disposedGeos = new Set();
    const disposedMats = new Set();

    const sweep = (obj) => {
      if (obj.geometry && !disposedGeos.has(obj.geometry)) {
        disposedGeos.add(obj.geometry);
        obj.geometry.dispose();
      }
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) {
          if (m && !disposedMats.has(m)) {
            disposedMats.add(m);
            m.dispose();
          }
        }
      }
    };

    root.traverse(sweep);
    groundGroup.traverse(sweep);

    for (const tex of createdTextures) {
      tex.dispose();
    }
  };

  return {
    root,
    groundGroup,
    fanRotor,
    sensorLedMat,
    fanLedMat,
    airflowMesh,
    airflowRingMat,
    disposeAll
  };
}
