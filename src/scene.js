import {
  ACESFilmicToneMapping, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry,
  DataTexture, DirectionalLight, DoubleSide, EquirectangularReflectionMapping, Float32BufferAttribute, FloatType,
  FrontSide, HemisphereLight, IcosahedronGeometry, InstancedMesh, LinearFilter, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NoColorSpace, Object3D, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, RGBAFormat, Scene,
  ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3, Vector4, WebGLRenderer
} from 'three';

// World geometry is calibrated against the approved camera framing.
const WIDTH = 1671;
const HEIGHT = 941;
const HORIZON = 683;
const FOCAL = 1090;
const EYE = 2.75;

function random(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function surface(kind) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  const rand = random(241);
  const slabs = [0, 4, -3, 2, 6, -4, 2, -2];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const offset = (y * size + x) * 4;
      const course = Math.floor(y / 128);
      const horizontal = (x + (kind === 'paving' ? (course % 2) * 128 : 0)) % 256;
      const seam = Math.min(horizontal, y % 128);
      const cloud = Math.sin(x * .061 + Math.cos(y * .074) * 2) * 1.7
        + Math.sin(y * .093 + x * .047) * 1.5;
      let value = 182 + cloud + (rand() - .5) * 15;
      if (rand() < .025) value -= rand() * 28;
      if (kind !== 'plain') {
        value += slabs[course * 2 + Math.floor(x / 256)];
        if (seam === 0) value -= 31;
        if (seam === 1) value += 11;
      }
      if (kind === 'formed') {
        const tie = Math.hypot(horizontal - (horizontal < 128 ? 36 : 220), y % 128 - 30);
        if (tie < 3.3) value -= tie < 2.1 ? 48 : 15;
        if (tie >= 3.3 && tie < 4.5) value += 14;
      }
      image.data.set([value, value, value, 255], offset);
    }
  }
  ctx.putImageData(image, 0, 0);
  const color = new CanvasTexture(canvas);
  color.colorSpace = SRGBColorSpace;
  color.wrapS = color.wrapT = RepeatWrapping;
  color.anisotropy = 8;
  const relief = color.clone();
  relief.colorSpace = NoColorSpace;
  return {map: color, bumpMap: relief};
}

function reflectionMap(renderer) {
  const width = 512;
  const height = 256;
  const data = new Float32Array(width * height * 4);
  const sun = new Vector3(.49, .76, -.42).normalize();
  for (let y = 0; y < height; y++) {
    const latitude = Math.PI * (y / height - .5);
    const up = Math.sin(latitude);
    const horizon = Math.exp(-Math.abs(up) * 12);
    for (let x = 0; x < width; x++) {
      const angle = 2 * Math.PI * (x / width - .5);
      const east = Math.cos(angle) * Math.cos(latitude);
      const north = Math.sin(angle) * Math.cos(latitude);
      const disc = 105 * Math.pow(Math.max(0, east * sun.x + up * sun.y + north * sun.z), 1450);
      const cloud = Math.max(0, Math.sin(angle * 5 + up * 17) * Math.cos(angle * 2 - up * 24) - .39);
      const building = angle > -.9 && angle < 1.31 && up < .27 && up > -.24;
      const mullion = building && Math.cos(angle * 19) > .87;
      const gap = up < -.08 && up > -.28 && angle > -2.42 && angle < -.91;
      const i = (y * width + x) * 4;
      const eave = .17 + .14 * Math.sin(angle * 1.50);
      const skylight = .46 + .16 * Math.cos(angle * 1.1);
      if ((up < .34 && Math.abs(up - eave) < .037) || (up > .32 && Math.abs(up - skylight) < .063)) {
        data.set([5.5, 5.8, 6.3, 1], i);
      } else if (up < eave - .04 && up > eave - .135) {
        data.set([.016, .019, .026, 1], i);
      } else if (building || gap) {
        const glazing = building && up < .165;
        const dark = mullion || gap;
        const light = glazing && Math.abs(up - .02 - angle * .033) < .009 ? 3.4 : 0;
        data.set(dark ? [.025, .039, .048, 1]
          : glazing ? [.068 + light, .14 + light, .20 + light, 1]
            : [.50, .46, .40, 1], i);
      } else if (up < 0) {
        const sunlit = .14 + .72 * Math.cos(angle - .65) ** 2;
        data.set([sunlit, sunlit * .94, sunlit * .86, 1], i);
      } else {
        data.set([.105 + .69 * horizon + cloud * 1.35 + disc,
          .33 + .49 * horizon + cloud * 1.35 + disc,
          .72 + .23 * horizon + cloud * 1.35 + disc * .88, 1], i);
      }
    }
  }
  const source = new DataTexture(data, width, height, RGBAFormat, FloatType);
  source.mapping = EquirectangularReflectionMapping;
  source.minFilter = source.magFilter = LinearFilter;
  source.needsUpdate = true;
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(source);
  source.dispose();
  pmrem.dispose();
  return environment;
}

function sky() {
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {frame: {value: new Vector4(0, 0, 1, 1)}},
    vertexShader: 'varying vec2 uvScreen; void main(){uvScreen=uv;gl_Position=vec4(position.xy, 0., 1.);}',
    fragmentShader: /* glsl */ `
      varying vec2 uvScreen;
      uniform vec4 frame;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      void main() {
        vec2 p=frame.xy+vec2(uvScreen.x,1.-uvScreen.y)*frame.zw;
        float blue=exp(-2.4*pow(abs(p.x-.71),2.0))*clamp(1.33-p.y,0.,1.);
        float bright=exp(-4.3*max(0.,p.x))* .60 + p.y*.35;
        vec3 c=mix(vec3(.69,.84,.97),vec3(.245,.615,.925),blue);
        c=mix(c,vec3(.86,.93,1.),bright);
        c=mix(c,vec3(.77,.89,.98),smoothstep(.44,.74,p.y)*.53);
        float wash=smoothstep(.82,.99,p.x);
        if(wash>0.){
          vec2 q=vec2(p.x*28.,(p.y+.6*p.x)*39.);
          float n=noise(q)*.63+noise(q*2.14)*.24+noise(q*5.1)*.13;
          float cloud=smoothstep(.49,.75,n)*exp(-26.*abs(p.y+.6*p.x-.71))*wash;
          c=mix(c,vec3(.96,.98,1.),cloud*.89);
        }
        gl_FragColor=vec4(c,1.);
      }`});
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

function meshBox(scene, size, position, material, {angle = 0, tile = 0, cast = true} = {}) {
  const geometry = new BoxGeometry(...size);
  if (tile) {
    const uv = geometry.attributes.uv;
    for (let face = 0; face < 6; face++) {
      const dims = face < 2 ? [size[2], size[1]] : face < 4 ? [size[0], size[2]] : [size[0], size[1]];
      for (let i = face * 4; i < face * 4 + 4; i++) {
        uv.setXY(i, uv.getX(i) * dims[0] / tile, uv.getY(i) * dims[1] / tile);
      }
    }
  }
  const mesh = new Mesh(geometry, material);
  mesh.position.copy(position);
  mesh.rotation.y = angle;
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function buildCourtyard(scene, at, ground) {
  const paving = new MeshStandardMaterial({
    color: 0xfafcff, ...surface('paving'), roughness: .76, bumpScale: .025
  });
  const concrete = new MeshStandardMaterial({
    color: 0xd9e2ee, ...surface('formed'), roughness: .88, bumpScale: .032
  });
  const stair = new MeshStandardMaterial({
    color: 0xe8edf6, ...surface('plain'), roughness: .79, bumpScale: .021
  });
  const trim = new MeshStandardMaterial({color: 0x15232c, roughness: .27, metalness: .75});
  const ceiling = new MeshStandardMaterial({color: 0x465e71, roughness: .87, emissive: 0x142536, emissiveIntensity: .22});
  const strip = new MeshBasicMaterial({color: 0xf2f3e6});
  const nosingMaterial = new MeshStandardMaterial({color: 0xd9e6f7, roughness: .32});
  const glaze = new MeshPhysicalMaterial({
    color: 0x3f91cd, metalness: .55, roughness: .105, opacity: .51,
    transparent: true, depthWrite: false, side: FrontSide, envMapIntensity: 1.35,
    clearcoat: .55, clearcoatRoughness: .12
  });
  const coord = (x, y, z) => new Vector3(x, y, z);
  meshBox(scene, [125, .24, 92], coord(0, -.13, -43), paving, {tile: 5.5, cast: false});

  const outer = at(928, 525, (9.2 - EYE) * FOCAL / (HORIZON - 525));
  const far = at(1800, 174, (9.2 - EYE) * FOCAL / (HORIZON - 174));
  const along = far.clone().sub(outer).normalize();
  const inside = coord(along.z, 0, -along.x);
  const angle = Math.atan2(-along.z, along.x);
  const length = outer.distanceTo(far);
  function building(width, height, depth, x, y, z, material, tile = 0, cast = true) {
    const position = outer.clone().addScaledVector(along, x).addScaledVector(inside, z);
    position.y = y;
    return meshBox(scene, [width, height, depth], position, material, {angle, tile, cast});
  }

  building(length + 12, 1.46, 18, (length + 12) / 2, 8.47, 9, concrete, 4.1);
  const glazingDepth = 10.3;
  const facadeStart = -8.25;
  const facadeLength = length + 15.65;
  const facadeMiddle = facadeStart + facadeLength / 2;
  const sill = x => 1.52 + Math.max(0, x + 1) * .062;
  building(facadeLength, 6.16, .35, facadeMiddle, 4.66, glazingDepth + 5.4, ceiling);
  building(facadeLength, .15, 5.8, facadeMiddle, 7.5, glazingDepth + 2.9, ceiling);
  building(.08, 5.98, 5.4, facadeStart, 4.63, glazingDepth + 2.7, glaze, 0, false);
  building(8, 1.82, 2.0, facadeStart - 4, .91, glazingDepth + .7, concrete, 4.2);

  for (let offset = 0; offset < facadeLength; offset += .86) {
    const x = facadeStart + offset;
    const base = sill(x);
    const bay = Math.min(.86, facadeLength - offset);
    const height = 7.54 - base;
    building(bay + .015, base, 5.45, x + bay / 2, base / 2, glazingDepth + 2.69, concrete, 4.7);
    building(bay, height, .04, x + bay / 2, base + height / 2, glazingDepth, glaze, 0, false);
    building(.044, height, .10, x, base + height / 2, glazingDepth - .02, trim);
    building(bay, .048, .12, x + bay / 2, base + .018, glazingDepth - .025, trim);
    if (Math.round(offset / .86) % 4 === 0) {
      building(.15, height, .28, x, base + height / 2, glazingDepth + .43, trim);
    }
  }
  for (const y of [4.05, 7.55]) {
    building(facadeLength, .045, .12, facadeMiddle, y, glazingDepth - .02, trim);
  }
  for (const z of [1.07, 2.67, 4.43]) {
    building(facadeLength, .039, .045, facadeMiddle, 7.39, glazingDepth + z, strip, 0, false);
  }
  for (const z of [0, 1.5, 3.15, 4.85]) {
    building(.06, 6.0, .1, facadeStart, 4.62, glazingDepth + z, trim);
  }

  const rand = random(17);
  const leaves = new InstancedMesh(new IcosahedronGeometry(1, 1),
    new MeshStandardMaterial({roughness: .91}), 480);
  const tuft = new Object3D();
  for (let i = 0; i < 480; i++) {
    const grove = Math.floor(i / 24);
    const x = facadeStart + .38 + grove * 2.0 + rand() * 1.42;
    tuft.position.copy(outer).addScaledVector(along, x).addScaledVector(inside, glazingDepth + .65 + rand() * 3.1);
    tuft.position.y = sill(x) + .27 + rand() * 1.49 + .39 * Math.sin(grove * 2);
    tuft.rotation.set(rand(), rand() * 7, rand());
    tuft.scale.set(.14 + rand() * .32, .13 + rand() * .32, .17 + rand() * .36);
    tuft.updateMatrix();
    leaves.setMatrixAt(i, tuft.matrix);
    leaves.setColorAt(i, new Color().setHSL(.17 + rand() * .12, .53 + rand() * .27, .16 + rand() * .20));
  }
  leaves.receiveShadow = true;
  scene.add(leaves);

  // The retaining wall and steps meet the same ground plane as the sculpture.
  const corner = ground(-110, 815);
  const end = ground(928, 769);
  const wallAxis = end.clone().sub(corner);
  const barrier = meshBox(scene, [wallAxis.length(), 2.21, .46],
    corner.clone().lerp(end, .5).setY(1.10), concrete,
    {angle: Math.atan2(-wallAxis.z, wallAxis.x), tile: 4.5});
  const barrierVertices = barrier.geometry.attributes.position;
  for (let i = 0; i < barrierVertices.count; i++) {
    if (barrierVertices.getY(i) > 0) {
      const t = barrierVertices.getX(i) / wallAxis.length() + .5;
      barrierVertices.setY(i, 1.74 - t * .86);
    }
  }
  barrier.geometry.computeVertexNormals();

  const first = ground(1137, 795);
  const stepEdge = ground(1700, 827).sub(first).normalize();
  const uphill = coord(stepEdge.z, 0, -stepEdge.x);
  const stepAngle = Math.atan2(-stepEdge.z, stepEdge.x);
  for (let i = 0; i < 17; i++) {
    const depth = .46;
    const height = (i + 1) * .222;
    const leftInset = i * .40;
    const width = 17 - leftInset;
    const center = first.clone().addScaledVector(uphill, (i + .5) * depth)
      .addScaledVector(stepEdge, leftInset + width / 2).setY(height / 2);
    meshBox(scene, [width, height, depth + .018], center, stair, {angle: stepAngle, tile: 4.3});
    const nosing = center.clone().addScaledVector(uphill, -depth / 2).setY(height - .016);
    meshBox(scene, [width, .034, .07], nosing, nosingMaterial, {angle: stepAngle, cast: false});
  }
}

function buildLandscape(scene, at) {
  const rand = random(91);
  for (let layer = 0; layer < 3; layer++) {
    const vertices = [];
    const depth = 170 - layer * 36;
    for (let i = 0; i < 56; i++) {
      const profile = 7 * Math.sin(i * .4 + layer) + 3 * Math.sin(i * .91 + layer);
      const point = at(-280 + i * 42, 697 + layer * 4 - profile - rand() * 8, depth);
      const base = point.clone().setY(-8);
      vertices.push(...base, ...point);
    }
    const indices = [];
    for (let i = 0; i < 110; i += 2) indices.push(i, i + 2, i + 1, i + 2, i + 3, i + 1);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    scene.add(new Mesh(geometry, new MeshBasicMaterial({
      color: [0xb0d6f2, 0x8bbbe3, 0x78aedb][layer], side: DoubleSide
    })));
  }
}

function buildSculpture(scene, at) {
  const jointAtHeight = (x, y, height) => at(x, y, (height - EYE) * FOCAL / (HORIZON - y));
  const points = [
    at(680, 230, 32), at(1048, 82, 38), at(1231, 431, 20),
    jointAtHeight(1009, 785, .48), at(548, 694, 26), jointAtHeight(854, 769, .45)
  ];
  const chrome = new MeshPhysicalMaterial({
    color: 0xf5f2eb, metalness: 1, roughness: .086, envMapIntensity: 1.5,
    clearcoat: .65, clearcoatRoughness: .085
  });
  const connector = new MeshStandardMaterial({
    color: 0x424850, metalness: .94, roughness: .24, envMapIntensity: 1.4
  });
  const silver = new MeshStandardMaterial({
    color: 0xc8ccd1, metalness: .85, roughness: .24, envMapIntensity: 1.38
  });
  const pale = new MeshStandardMaterial({
    color: 0xf2e9d7, metalness: .56, roughness: .21, envMapIntensity: 1.35
  });
  function cylinder(a, b, radius, material, sides = 24, cast = true) {
    const delta = b.clone().sub(a);
    const mesh = new Mesh(new CylinderGeometry(radius, radius, delta.length(), sides), material);
    mesh.position.copy(a).lerp(b, .5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize());
    mesh.castShadow = cast;
    scene.add(mesh);
  }
  const radii = [.61, .63, .37, .47, .46, .45];
  for (const [index, point] of points.entries()) {
    const joint = new Mesh(new SphereGeometry(radii[index], 32, 20), chrome);
    joint.position.copy(point);
    joint.castShadow = true;
    scene.add(joint);
  }

  for (const [start, end, radius] of [[0, 2, .325], [0, 3, .355], [1, 5, .296], [4, 2, .296]]) {
    const a = points[start];
    const b = points[end];
    const axis = b.clone().sub(a).normalize();
    const from = a.clone().addScaledVector(axis, radii[start] * .66);
    const to = b.clone().addScaledVector(axis, -radii[end] * .66);
    cylinder(from, to, radius * .69, silver);
    cylinder(from.clone().addScaledVector(axis, .40), to.clone().addScaledVector(axis, -.40), radius, chrome, 48);
    for (const [endpoint, dir] of [[from, 1], [to, -1]]) {
      const length = d => endpoint.clone().addScaledVector(axis, d * dir);
      cylinder(length(.05), length(.27), radius * .82, chrome);
      cylinder(length(.25), length(.34), radius * .98, connector);
      cylinder(length(.34), length(.43), radius * 1.035, silver);
    }
  }

  const cables = [[0,1],[0,4],[0,5],[1,2],[1,3],[1,4],[2,3],[2,5],[3,4],[3,5],[4,5]];
  for (const [index, [a, b]] of cables.entries()) {
    const axis = points[b].clone().sub(points[a]).normalize();
    const start = points[a].clone().addScaledVector(axis, radii[a] * .89);
    const end = points[b].clone().addScaledVector(axis, -radii[b] * .89);
    cylinder(start, end, index === 1 || index === 6 ? .023 : .0155, index % 3 === 1 ? silver : pale, 8, false);
    for (const [point, direction] of [[start, 1], [end, -1]]) {
      cylinder(point, point.clone().addScaledVector(axis, direction * .28), .062, connector, 10, false);
      cylinder(point.clone().addScaledVector(axis, direction * .23),
        point.clone().addScaledVector(axis, direction * .44), .040, silver, 10, false);
    }
  }
  const ties = [[0,2,.23,1,3,.37],[0,5,.56,2,5,.42],[0,3,.28,2,4,.21],
    [0,4,.64,1,5,.47],[0,3,.72,2,5,.48],[1,2,.46,3,4,.25],[0,2,.62,4,5,.69],
    [0,4,.49,3,5,.50],[0,2,.35,2,3,.40],[1,4,.6,3,4,.17],[0,2,.75,3,4,.58]];
  for (const [a,b,t,c,d,u] of ties) {
    const start = points[a].clone().lerp(points[b], t);
    const end = points[c].clone().lerp(points[d], u);
    cylinder(start, end, .0085, pale, 6, false);
    const clamp = new Mesh(new SphereGeometry(.041, 8, 6), connector);
    clamp.position.copy(end);
    scene.add(clamp);
  }

  for (const index of [3, 5]) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(12,24,43,.55)');
    gradient.addColorStop(1, 'rgba(12,24,43,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    const shadow = new Mesh(new PlaneGeometry(2.2, 1.6), new MeshBasicMaterial({
      map: new CanvasTexture(canvas), transparent: true, depthWrite: false, polygonOffset: true,
      polygonOffsetFactor: -1, polygonOffsetUnits: -1
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.copy(points[index]).setY(.005);
    scene.add(shadow);
  }
}

export function renderCourtyard(canvas) {
  const renderer = new WebGLRenderer({canvas, antialias: true, powerPreference: 'low-power'});
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const backdrop = sky();
  scene.add(backdrop);
  const environment = reflectionMap(renderer);
  scene.environment = environment.texture;
  scene.environmentIntensity = .74;
  const camera = new PerspectiveCamera(2 * Math.atan(HEIGHT / (2 * FOCAL)) * 180 / Math.PI,
    WIDTH / HEIGHT, .13, 270);
  camera.position.y = EYE;
  const at = (x, y, depth) => new Vector3((x - WIDTH / 2) * depth / FOCAL,
    EYE + (HORIZON - y) * depth / FOCAL, -depth);
  const ground = (x, y) => at(x, y, EYE * FOCAL / (y - HORIZON));
  buildLandscape(scene, at);
  buildCourtyard(scene, at, ground);
  buildSculpture(scene, at);

  scene.add(new HemisphereLight(0xd6e8ff, 0xa4b6d1, 1.64));
  const sun = new DirectionalLight(0xfff4e3, 3.4);
  sun.target.position.set(3, 0, -26);
  sun.position.copy(sun.target.position).add(new Vector3(20, 22, 16));
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -26, right: 26, top: 24, bottom: -24, near: 1, far: 70});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .045;
  sun.shadow.bias = -.00012;
  scene.add(sun.target, sun);

  function draw() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const mobile = window.matchMedia('(max-width: 800px)').matches;
    const frame = mobile ? [375, 0, 1060, HEIGHT] : [0, 0, WIDTH, HEIGHT];
    const [left, top, width, height] = frame;
    camera.updateProjectionMatrix();
    const projection = camera.projectionMatrix.elements;
    projection[0] = 2 * FOCAL / width;
    projection[5] = 2 * FOCAL / height;
    projection[8] = (2 * left + width - WIDTH) / width;
    projection[9] = 2 * (HORIZON - top) / height - 1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    backdrop.material.uniforms.frame.value.set(left / WIDTH, top / HEIGHT, width / WIDTH, height / HEIGHT);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(2_450_000 / (w * h))));
    renderer.setSize(w, h, false);
    renderer.render(scene, camera);
    canvas.dataset.rendered = 'true';
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    delete canvas.dataset.rendered;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    renderer.shadowMap.needsUpdate = true;
    draw();
  });
  renderer.shadowMap.needsUpdate = true;
  draw();
  new ResizeObserver(draw).observe(canvas);
}
