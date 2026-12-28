import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import {
  LAKE_CENTER_X,
  LAKE_CENTER_Z,
  LAKE_LEVEL,
  LAKE_RADIUS_X,
  LAKE_RADIUS_Z,
  ROAD_HALF_WIDTH,
  RallyInputState,
  RallyToggles,
  RallyVehicleState,
  createInitialVehicleState,
  fbm2D,
  getRoadPoint,
  lakeNormDistance,
  queryNearestRoad,
  sampleTerrain,
  stepRallyVehicle,
} from './rallyLogic';
import { RallyTexturePack, createRallyTexturePack } from './rallyTextures';

export interface RallyTelemetry {
  speedKmh: number;
  autoPilot: boolean;
  isSoftwareGl: boolean;
  cameraMode: 'chase' | 'orbit';
}

export interface RallySceneController {
  setToggles: (toggles: RallyToggles) => void;
  setAutoPilot: (enabled: boolean) => void;
  setCameraMode: (mode: 'chase' | 'orbit') => void;
  setQualityMode: (mode: 'standard' | 'ultra') => void;
  getCanvas: () => HTMLCanvasElement;
  resetVehicle: () => void;
  dispose: () => void;
}

const SUN_DIRECTION = new THREE.Vector3(0.68, 0.24, -0.69).normalize();

const CINEMATIC_POST_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uMotionBlur: { value: 1.0 },
    uColorGrade: { value: 1.0 },
    uSpeedNorm: { value: 0.55 },
    uTime: { value: 0.0 },
    uCarUv: { value: new THREE.Vector2(0.5, 0.36) },
    uVanishUv: { value: new THREE.Vector2(0.5, 0.54) },
    uCarRadius: { value: new THREE.Vector2(0.14, 0.17) },
    uTexelSize: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uMotionBlur;
    uniform float uColorGrade;
    uniform float uSpeedNorm;
    uniform float uTime;
    uniform vec2 uCarUv;
    uniform vec2 uVanishUv;
    uniform vec2 uCarRadius;
    uniform vec2 uTexelSize;
    varying vec2 vUv;

    float randGrain(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233)) + uTime * 37.0) * 43758.5453);
    }

    vec3 acesToneMap(vec3 x) {
      float a = 2.51;
      float b = 0.03;
      float c = 2.43;
      float d = 0.59;
      float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    void main() {
      vec3 rawCol = texture2D(tDiffuse, vUv).rgb;
      vec3 col = rawCol;
      float blurMask = 0.0;

      // Prompt 11: Smooth 11-tap weighted velocity motion blur keeping the lead 4x4 tack-sharp
      if (uMotionBlur > 0.5 && uSpeedNorm > 0.04) {
        vec2 carDelta = (vUv - uCarUv) / max(uCarRadius, vec2(0.05));
        float carMask = smoothstep(0.65, 1.38, length(carDelta));
        vec2 dir = vUv - uVanishUv;
        float edgeWeight = smoothstep(0.035, 0.52, length(dir));
        blurMask = clamp(carMask * edgeWeight * uSpeedNorm, 0.0, 1.0);
        vec2 blurStep = dir * (0.026 * uSpeedNorm * carMask * edgeWeight);

        vec3 accum = rawCol * 1.4;
        float totalW = 1.4;
        const int SAMPLES = 11;
        for (int i = 1; i < SAMPLES; i++) {
          float fi = float(i) / float(SAMPLES - 1);
          float w = 1.0 - fi * 0.55;
          vec2 sampleUv = clamp(vUv - blurStep * fi, vec2(0.002), vec2(0.998));
          accum += texture2D(tDiffuse, sampleUv).rgb * w;
          totalW += w;
        }
        col = accum / totalW;
      }

      // Prompt 12: Crisp micro-clarity + Film color grade (warm highlights, blue shadows, contrast curve, vignette, grain)
      if (uColorGrade > 0.5) {
        // Luminance-only micro-clarity strictly on sharp non-motion-blurred pixels (prevents dark particle halos)
        vec3 nSum =
          texture2D(tDiffuse, clamp(vUv + vec2(uTexelSize.x, 0.0), vec2(0.002), vec2(0.998))).rgb +
          texture2D(tDiffuse, clamp(vUv - vec2(uTexelSize.x, 0.0), vec2(0.002), vec2(0.998))).rgb +
          texture2D(tDiffuse, clamp(vUv + vec2(0.0, uTexelSize.y), vec2(0.002), vec2(0.998))).rgb +
          texture2D(tDiffuse, clamp(vUv - vec2(0.0, uTexelSize.y), vec2(0.002), vec2(0.998))).rgb;
        float detailLuma = dot(rawCol - (nSum * 0.25), vec3(0.299, 0.587, 0.114));
        float safeDetail = clamp(detailLuma, -0.035, 0.035) * (1.0 - blurMask * 0.85);
        col = max(vec3(0.0), col + vec3(safeDetail * 0.35));

        col = acesToneMap(col * 1.14);
        float luma = dot(col, vec3(0.299, 0.587, 0.114));

        // Split toning: cool alpine blue shadows, warm golden-rose highlights
        vec3 shadowTint = vec3(0.83, 0.92, 1.11);
        vec3 highlightTint = vec3(1.10, 1.00, 0.90);
        vec3 graded = mix(col * shadowTint, col * highlightTint, smoothstep(0.18, 0.84, luma));

        // Gentle film S-curve contrast
        vec3 curved = graded * graded * (3.0 - 2.0 * graded);
        col = mix(graded, curved, 0.34);

        // Soft film vignette
        vec2 centered = vUv - 0.5;
        float vig = smoothstep(0.86, 0.24, dot(centered, centered) * 1.36);
        col *= mix(0.70, 1.0, vig);

        // Fine film grain
        float grain = (randGrain(vUv * 640.0) - 0.5) * 0.026;
        col = clamp(col + grain, 0.0, 1.0);
      } else {
        col = clamp(col, 0.0, 1.0);
      }

      // Linear -> sRGB encoding
      col = pow(col, vec3(1.0 / 2.2));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

function createTerrainMesh(textures: RallyTexturePack, isSoftwareGl: boolean) {
  const size = 310;
  const segs = isSoftwareGl ? 96 : 164;
  const geom = new THREE.PlaneGeometry(size, size, segs, segs);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position as THREE.BufferAttribute;
  const uv = geom.attributes.uv as THREE.BufferAttribute;
  const count = pos.count;

  const flatHeights = new Float32Array(count);
  const noisyHeights = new Float32Array(count);
  const noiseDeltaY = new Float32Array(count);
  const roadTrackData = new Float32Array(count * 4); // x: roadMask, y: tyreTrackMask, z: sssBankMask, w: snowColorVar
  const roadUvAttr = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const sample = sampleTerrain(x, z);
    const road = queryNearestRoad(x, z);

    const flatY = sample.flatY;
    const noisyY = sample.flatY + sample.noiseDeltaY;
    flatHeights[i] = flatY;
    noisyHeights[i] = noisyY;
    noiseDeltaY[i] = sample.noiseDeltaY;
    pos.setY(i, flatY);

    // Dual wheel tracks along road at lateral offsets +/- 0.92 around car line
    const leftRut = Math.exp(-Math.pow((road.signedLateral + 0.45) / 0.38, 2));
    const rightRut = Math.exp(-Math.pow((road.signedLateral - 1.35) / 0.38, 2));
    const twinTrack = Math.min(1, leftRut + rightRut) * sample.roadBlend;

    // Bank crest thickness proxy for SSS + high snow ridge glow
    const sssCrest = Math.min(1, sample.bankMask * 1.15 + Math.max(0, (noisyY - 12) / 36) * 0.55);

    roadTrackData[i * 4 + 0] = sample.roadBlend;
    roadTrackData[i * 4 + 1] = twinTrack;
    roadTrackData[i * 4 + 2] = sssCrest;
    roadTrackData[i * 4 + 3] = sample.snowVariation;

    roadUvAttr[i * 2 + 0] = road.signedLateral * 0.55;
    roadUvAttr[i * 2 + 1] = road.t * 145.0;
    uv.setXY(i, x * 0.045, z * 0.045);
  }

  // Compute accurate normals for flat terrain
  geom.computeVertexNormals();
  const flatNormals = new Float32Array((geom.attributes.normal as THREE.BufferAttribute).array);

  // Compute accurate normals for noisy terrain
  for (let i = 0; i < count; i++) {
    pos.setY(i, noisyHeights[i]);
  }
  geom.computeVertexNormals();
  const noisyNormals = new Float32Array((geom.attributes.normal as THREE.BufferAttribute).array);

  // Restore base position to flatY (shader displaces by aNoiseDeltaY * uNoiseAmount)
  for (let i = 0; i < count; i++) {
    pos.setY(i, flatHeights[i]);
  }
  geom.setAttribute('normal', new THREE.BufferAttribute(flatNormals, 3));
  geom.setAttribute('aNoiseDeltaY', new THREE.BufferAttribute(noiseDeltaY, 1));
  geom.setAttribute('aNoisyNormal', new THREE.BufferAttribute(noisyNormals, 3));
  geom.setAttribute('aRoadTrackData', new THREE.BufferAttribute(roadTrackData, 4));
  geom.setAttribute('aRoadUv', new THREE.BufferAttribute(roadUvAttr, 2));

  const uniforms = {
    uNoiseAmount: { value: 1.0 },
    uNormalAmount: { value: 1.0 },
    uRoughnessAmount: { value: 1.0 },
    uAoAmount: { value: 1.0 },
    uSssAmount: { value: 1.0 },
    uFlatShading: { value: 0.0 },
    uSunDir: { value: SUN_DIRECTION.clone() },
    uSnowGrainNormal: { value: textures.snowGrainNormalMap },
    uTyreTreadNormal: { value: textures.tyreTreadNormalMap },
    uSnowRoughMap: { value: textures.snowRoughnessMap },
  };

  const material = new THREE.MeshStandardMaterial({
    color: 0xeaf2fb,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 1.0,
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        attribute float aNoiseDeltaY;
        attribute vec3 aNoisyNormal;
        attribute vec4 aRoadTrackData;
        attribute vec2 aRoadUv;
        uniform float uNoiseAmount;
        varying vec4 vRoadData;
        varying vec2 vRoadUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNorm;
        varying vec3 vViewRight;
        varying vec3 vViewForward;
      `
      )
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `
        vec3 objectNormal = normalize(mix(vec3(normal), aNoisyNormal, uNoiseAmount));
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif
      `
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        transformed.y += aNoiseDeltaY * uNoiseAmount;
        vRoadData = aRoadTrackData;
        vRoadUv = aRoadUv;
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        vWorldPos = wp.xyz;
        vWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
        vViewRight = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
        vViewForward = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
      `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uNoiseAmount;
        uniform float uNormalAmount;
        uniform float uRoughnessAmount;
        uniform float uAoAmount;
        uniform float uSssAmount;
        uniform float uFlatShading;
        uniform vec3 uSunDir;
        uniform sampler2D uSnowGrainNormal;
        uniform sampler2D uTyreTreadNormal;
        uniform sampler2D uSnowRoughMap;
        varying vec4 vRoadData;
        varying vec2 vRoadUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNorm;
        varying vec3 vViewRight;
        varying vec3 vViewForward;
      `
      )
      .replace(
        '#include <normal_fragment_begin>',
        /* glsl */ `
        #include <normal_fragment_begin>
        if (uFlatShading > 0.5) {
          normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
          nonPerturbedNormal = normal;
        }
      `
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        // Base road vs snow colors
        vec3 roadSnow = vec3(0.79, 0.85, 0.93);
        vec3 freshSnow = vec3(0.92, 0.95, 0.99);
        vec3 rockyCliff = vec3(0.28, 0.34, 0.44);

        float slopeFactor = clamp(1.0 - vWorldNorm.y, 0.0, 1.0);
        float cliffMask = smoothstep(0.36, 0.72, slopeFactor) * smoothstep(3.5, 16.0, vWorldPos.y);
        vec3 baseAlbedo = mix(freshSnow, roadSnow, vRoadData.x);
        baseAlbedo = mix(baseAlbedo, rockyCliff, cliffMask * 0.78);

        // Prompt 1: Procedural snow colour variation
        if (uNoiseAmount > 0.01) {
          float tint = vRoadData.w;
          vec3 coolBlue = vec3(0.82, 0.89, 0.99);
          vec3 warmCream = vec3(0.98, 0.96, 0.95);
          vec3 varied = mix(coolBlue, warmCream, tint * 0.5 + 0.5);
          baseAlbedo = mix(baseAlbedo, varied * (1.0 - cliffMask * 0.55), uNoiseAmount * 0.75 * (1.0 - cliffMask));
        }

        // Prompt 4: Soft blue-grey ambient occlusion inside tyre tracks & bank edges (never black)
        if (uAoAmount > 0.01) {
          float rutAo = vRoadData.y * 0.34;
          float bankCreaseAo = smoothstep(0.2, 0.8, vRoadData.z) * (1.0 - vRoadData.x) * 0.14;
          float aoWeight = clamp(rutAo + bankCreaseAo, 0.0, 0.48) * uAoAmount;
          vec3 blueGreyAo = vec3(0.33, 0.43, 0.58);
          baseAlbedo = mix(baseAlbedo, baseAlbedo * blueGreyAo + blueGreyAo * 0.18, aoWeight);
        }

        diffuseColor.rgb = baseAlbedo;
      `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        float roughnessFactor = roughness;
        if (uRoughnessAmount > 0.01) {
          float rPatch = texture2D(uSnowRoughMap, vWorldPos.xz * 0.06).r;
          // Loose snow ~0.90, glazed ice patches / compacted tracks ~0.22
          float trackIce = mix(rPatch, 0.24, vRoadData.y * 0.82);
          roughnessFactor = mix(0.88, trackIce, uRoughnessAmount);
        }
      `
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `
        #include <normal_fragment_maps>
        if (uNormalAmount > 0.01) {
          vec3 grainN = texture2D(uSnowGrainNormal, vWorldPos.xz * 0.45).xyz * 2.0 - 1.0;
          vec3 treadN = texture2D(uTyreTreadNormal, vec2(vRoadUv.x * 1.15, vRoadUv.y * 0.85)).xyz * 2.0 - 1.0;
          vec3 worldPerturb = mix(
            vec3(grainN.x, 0.0, grainN.y) * 0.34,
            vec3(treadN.x, 0.0, treadN.y) * 0.92,
            clamp(vRoadData.y * 1.25, 0.0, 1.0)
          );
          normal = normalize(normal + (vViewRight * worldPerturb.x + vViewForward * worldPerturb.z) * uNormalAmount);
        }
      `
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #include <emissivemap_fragment>
        // Prompt 8: Snow subsurface scattering (warm pink inner glow at thin bank tops + wrap light)
        if (uSssAmount > 0.01) {
          vec3 V = normalize(cameraPosition - vWorldPos);
          float backLit = pow(clamp(dot(V, -uSunDir) * 0.5 + 0.5, 0.0, 1.0), 2.4);
          float wrapTerm = clamp((dot(vWorldNorm, uSunDir) + 0.45) / 1.45, 0.0, 1.0);
          float crestMask = clamp(vRoadData.z, 0.0, 1.0);
          vec3 warmPinkSss = vec3(1.0, 0.54, 0.58) * (0.28 * crestMask * (0.35 + backLit * 0.95) + 0.09 * wrapTerm * (1.0 - vRoadData.x));
          totalEmissiveRadiance += warmPinkSss * uSssAmount;
        }
      `
      );
  };

  const mesh = new THREE.Mesh(geom, material);
  mesh.receiveShadow = true;
  return { mesh, material, uniforms };
}

interface RallyCarRig {
  group: THREE.Group;
  wheelGroups: THREE.Group[];
  frontPivots: THREE.Group[];
  paintMaterial: THREE.MeshStandardMaterial;
  glassMaterial: THREE.MeshStandardMaterial;
  rubberMaterial: THREE.MeshStandardMaterial;
  snowPatchesGroup: THREE.Group;
  aoShadowMesh: THREE.Mesh;
  headlightBeams: THREE.Mesh[];
  spotLights: THREE.SpotLight[];
}

function buildRally4x4(textures: RallyTexturePack): RallyCarRig {
  const group = new THREE.Group();

  const paintMaterial = new THREE.MeshStandardMaterial({
    color: 0xb93c28,
    roughness: 0.25,
    metalness: 0.35,
    envMapIntensity: 1.4,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x20252e,
    roughness: 0.78,
    metalness: 0.15,
  });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x162438,
    roughness: 0.07,
    metalness: 0.22,
    envMapIntensity: 1.8,
  });
  const rubberMaterial = new THREE.MeshStandardMaterial({
    color: 0x1a1d22,
    roughness: 0.95,
    metalness: 0.02,
  });
  const rimMaterial = new THREE.MeshStandardMaterial({
    color: 0xc8d0da,
    roughness: 0.32,
    metalness: 0.75,
  });
  const snowPatchMat = new THREE.MeshStandardMaterial({
    color: 0xf1f6fd,
    roughness: 0.9,
    metalness: 0.0,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff5da,
    emissive: 0xffdfa0,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0x771111,
    emissive: 0xff2b1a,
    emissiveIntensity: 1.6,
    roughness: 0.3,
  });

  // 1. Lower chassis & flared wheel arches
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.56, 4.18), paintMaterial);
  chassis.position.set(0, 0.74, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 4.26), trimMaterial);
  lowerSkirt.position.set(0, 0.48, 0);
  lowerSkirt.castShadow = true;
  group.add(lowerSkirt);

  // 2. Boxy Defender/Bronco-inspired cabin greenhouse
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.76, 2.48), paintMaterial);
  cabin.position.set(0, 1.38, -0.35);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  group.add(cabin);

  // Tinted windshield & side/rear windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.56, 0.08), glassMaterial);
  windshield.position.set(0, 1.39, 0.91);
  windshield.rotation.x = -0.18;
  group.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.52, 0.08), glassMaterial);
  rearGlass.position.set(0, 1.39, -1.6);
  group.add(rearGlass);

  const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(1.81, 0.48, 2.02), glassMaterial);
  sideWindows.position.set(0, 1.39, -0.36);
  group.add(sideWindows);

  // 3. Sculpted hood bulge & front grille + heavy steel bullbar
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 1.24), paintMaterial);
  hood.position.set(0, 1.05, 1.44);
  hood.castShadow = true;
  group.add(hood);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.34, 0.1), trimMaterial);
  grille.position.set(0, 0.82, 2.11);
  group.add(grille);

  const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 0.24), trimMaterial);
  bullbar.position.set(0, 0.55, 2.18);
  bullbar.castShadow = true;
  group.add(bullbar);

  // 4. Roof rack + expedition crate + LED lightbar + 2 amber rally lamps + side mirrors
  const roofRack = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.08, 2.1), trimMaterial);
  roofRack.position.set(0, 1.81, -0.35);
  roofRack.castShadow = true;
  group.add(roofRack);

  const roofCrate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.2, 0.96), trimMaterial);
  roofCrate.position.set(-0.22, 1.93, -0.68);
  roofCrate.castShadow = true;
  group.add(roofCrate);

  const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.09, 0.12), headlightMat);
  ledBar.position.set(0, 1.88, 0.68);
  group.add(ledBar);

  for (const sx of [-0.99, 0.99]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.12), trimMaterial);
    mirror.position.set(sx, 1.24, 0.85);
    group.add(mirror);
  }

  // 5. Rear tailgate spare tyre + dual red tail lights + mudflaps
  const spareHub = new THREE.Group();
  const spareTyre = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 16), rubberMaterial);
  spareTyre.rotation.x = Math.PI / 2;
  const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 12), rimMaterial);
  spareRim.rotation.x = Math.PI / 2;
  spareHub.add(spareTyre, spareRim);
  spareHub.position.set(0, 0.95, -2.18);
  spareHub.castShadow = true;
  group.add(spareHub);

  for (const sx of [-0.74, 0.74]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), tailLightMat);
    tail.position.set(sx, 0.82, -2.12);
    group.add(tail);

    const mudflap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.04), trimMaterial);
    mudflap.position.set(sx * 1.38, 0.28, -1.84);
    mudflap.rotation.x = 0.2;
    group.add(mudflap);
  }

  // 6. Front headlights + volumetric cones + SpotLights (Prompt 10)
  const headlightBeams: THREE.Mesh[] = [];
  const spotLights: THREE.SpotLight[] = [];
  const beamShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xfff0cc) },
      uOpacity: { value: 0.28 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float axial = pow(1.0 - vUv.y, 1.85);
        float edge = pow(abs(dot(vNormalView, vViewDir)), 1.35);
        float alpha = axial * edge * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const beamGeom = new THREE.ConeGeometry(2.6, 17.5, 24, 1, true);
  // Shift cone so apex is at origin (0,0,0) and opens toward +Z
  beamGeom.translate(0, -8.75, 0);
  beamGeom.rotateX(-Math.PI / 2);

  for (const sx of [-0.66, 0.66]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 14), headlightMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(sx, 0.84, 2.13);
    group.add(lamp);

    const beam = new THREE.Mesh(beamGeom, beamShaderMat);
    beam.position.set(sx, 0.84, 2.15);
    beam.rotation.x = 0.06;
    group.add(beam);
    headlightBeams.push(beam);

    const spot = new THREE.SpotLight(0xffe7b8, 28, 38, Math.PI / 6, 0.65, 1.4);
    spot.position.set(sx, 0.88, 2.1);
    spot.target.position.set(sx * 1.4, -0.3, 18);
    group.add(spot);
    group.add(spot.target);
    spotLights.push(spot);
  }

  // 7. Snow patches on hood, roof, and bumper (Prompt 1: Procedural noise)
  const snowPatchesGroup = new THREE.Group();
  const hoodSnow = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.045, 0.92), snowPatchMat);
  hoodSnow.position.set(0.08, 1.13, 1.45);
  const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.055, 1.15), snowPatchMat);
  roofSnow.position.set(0.05, 1.79, 0.05);
  const bumperSnow = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 0.14), snowPatchMat);
  bumperSnow.position.set(0, 0.67, 2.17);
  snowPatchesGroup.add(hoodSnow, roofSnow, bumperSnow);
  group.add(snowPatchesGroup);

  // 8. 4 articulated wheels
  const wheelGroups: THREE.Group[] = [];
  const frontPivots: THREE.Group[] = [];
  const wheelCoords: Array<{ x: number; z: number; front: boolean }> = [
    { x: -1.04, z: 1.38, front: true },
    { x: 1.04, z: 1.38, front: true },
    { x: -1.04, z: -1.36, front: false },
    { x: 1.04, z: -1.36, front: false },
  ];

  for (const wc of wheelCoords) {
    const pivot = new THREE.Group();
    pivot.position.set(wc.x, 0.44, wc.z);

    const spinGroup = new THREE.Group();
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.34, 20), rubberMaterial);
    tyre.rotation.z = Math.PI / 2;
    tyre.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.36, 12), rimMaterial);
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.39, 8), trimMaterial);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(tyre, rim, hub);

    pivot.add(spinGroup);
    group.add(pivot);
    wheelGroups.push(spinGroup);
    if (wc.front) frontPivots.push(pivot);
  }

  // 9. Soft blue-grey AO contact disc beneath the 4x4 (Prompt 4)
  const aoMat = new THREE.MeshBasicMaterial({
    map: textures.aoDiscTexture,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const aoShadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.4), aoMat);
  aoShadowMesh.rotation.x = -Math.PI / 2;
  aoShadowMesh.position.set(0, 0.05, 0);
  group.add(aoShadowMesh);

  return {
    group,
    wheelGroups,
    frontPivots,
    paintMaterial,
    glassMaterial,
    rubberMaterial,
    snowPatchesGroup,
    aoShadowMesh,
    headlightBeams,
    spotLights,
  };
}

function buildDeodarForest(scene: THREE.Scene, textures: RallyTexturePack) {
  const treePositions: Array<{ x: number; y: number; z: number; scale: number; rot: number }> = [];
  // Deterministic scenic alpine placement flanking road & frozen lake
  for (let i = 0; i < 140 && treePositions.length < 72; i++) {
    const angle = (i / 140) * Math.PI * 2 + fbm2D(i * 1.7, 3.1, 2) * 0.14;
    const r = 46 + (i % 5) * 14 + fbm2D(i * 3.1, 9.7, 2) * 12;
    const x = Math.cos(angle) * r * 1.18;
    const z = Math.sin(angle) * r * 0.94;
    const road = queryNearestRoad(x, z);
    const lakeD = lakeNormDistance(x, z);
    if (road.distance > ROAD_HALF_WIDTH + 5.6 && lakeD > 1.25 && Math.hypot(x, z) < 126) {
      const tSample = sampleTerrain(x, z);
      const groundY = tSample.flatY + tSample.noiseDeltaY * 0.7;
      treePositions.push({
        x,
        y: groundY - 0.15,
        z,
        scale: 0.85 + ((i * 37) % 100) / 145,
        rot: (i * 1.37) % (Math.PI * 2),
      });
    }
  }

  const count = treePositions.length;
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3528, roughness: 0.92 });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x1e4031,
    roughness: 0.86,
    metalness: 0.02,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xedf4fc, roughness: 0.9 });

  const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.38, 3.4, 7), trunkMat, count);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  const tierRadii = [2.4, 2.0, 1.55, 1.12, 0.72];
  const tierHeights = [2.7, 2.4, 2.1, 1.8, 1.5];
  const tierYs = [2.9, 4.3, 5.6, 6.8, 7.8];
  const foliageInsts = tierRadii.map((r, ti) => {
    const m = new THREE.InstancedMesh(new THREE.ConeGeometry(r, tierHeights[ti], 8), foliageMat, count);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  });

  const snowCapInsts = [1, 3, 4].map((ti) => {
    const m = new THREE.InstancedMesh(
      new THREE.ConeGeometry(tierRadii[ti] * 0.82, tierHeights[ti] * 0.48, 8),
      snowCapMat,
      count
    );
    m.castShadow = false;
    m.receiveShadow = true;
    return m;
  });

  const aoMat = new THREE.MeshBasicMaterial({
    map: textures.aoDiscTexture,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const aoInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.6, 5.6), aoMat, count);

  const dummy = new THREE.Object3D();
  treePositions.forEach((tp, idx) => {
    dummy.position.set(tp.x, tp.y + 1.5 * tp.scale, tp.z);
    dummy.rotation.set(0, tp.rot, 0);
    dummy.scale.setScalar(tp.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    tierYs.forEach((ty, ti) => {
      dummy.position.set(tp.x, tp.y + ty * tp.scale, tp.z);
      dummy.rotation.set(0, tp.rot + ti * 0.45, 0);
      dummy.scale.setScalar(tp.scale);
      dummy.updateMatrix();
      foliageInsts[ti].setMatrixAt(idx, dummy.matrix);
    });

    [1, 3, 4].forEach((ti, si) => {
      dummy.position.set(tp.x, tp.y + (tierYs[ti] + tierHeights[ti] * 0.25) * tp.scale, tp.z);
      dummy.rotation.set(0, tp.rot + ti * 0.45, 0);
      dummy.scale.setScalar(tp.scale);
      dummy.updateMatrix();
      snowCapInsts[si].setMatrixAt(idx, dummy.matrix);
    });

    dummy.position.set(tp.x, tp.y + 0.12, tp.z);
    dummy.rotation.set(-Math.PI / 2, tp.rot, 0);
    dummy.scale.setScalar(tp.scale);
    dummy.updateMatrix();
    aoInst.setMatrixAt(idx, dummy.matrix);
  });

  scene.add(trunkInst);
  foliageInsts.forEach((m) => scene.add(m));
  snowCapInsts.forEach((m) => scene.add(m));
  scene.add(aoInst);

  return { foliageMat, trunkMat, snowCapInsts, aoInst };
}

function buildKashmiriWoodenHuts(scene: THREE.Scene, textures: RallyTexturePack) {
  const hutsGroup = new THREE.Group();
  const roofSnowMeshes: THREE.Mesh[] = [];
  const aoMeshes: THREE.Mesh[] = [];

  const timberMat = new THREE.MeshStandardMaterial({ color: 0x6b452d, roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c6472, roughness: 0.92 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a2d28, roughness: 0.84 });
  const snowRoofMat = new THREE.MeshStandardMaterial({ color: 0xf0f5fd, roughness: 0.9 });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xffa448,
    emissiveIntensity: 1.9,
    roughness: 0.3,
  });

  const hutPlacements = [
    { x: -48, z: -26, rot: 0.45 },
    { x: 14, z: -8, rot: -1.35 },
    { x: 8, z: 16, rot: -2.45 },
    { x: -42, z: 24, rot: -0.65 },
    { x: 34, z: -48, rot: -0.35 },
  ];

  for (const hp of hutPlacements) {
    const s = sampleTerrain(hp.x, hp.z);
    const y = s.flatY;
    const hut = new THREE.Group();
    hut.position.set(hp.x, y, hp.z);
    hut.rotation.y = hp.rot;

    // 1. Stone foundation plinth seated securely into terrain
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.8, 5.2), stoneMat);
    plinth.position.y = -0.05;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    hut.add(plinth);

    // 2. Timber cabin walls
    const walls = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.7, 4.4), timberMat);
    walls.position.y = 2.15;
    walls.castShadow = true;
    walls.receiveShadow = true;
    hut.add(walls);

    // 3. Pitched gable roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.3, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.45;
    roof.castShadow = true;
    hut.add(roof);

    // 4. Snow cap atop roof (Prompt 1)
    const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(4.7, 2.05, 4), snowRoofMat);
    roofSnow.rotation.y = Math.PI / 4;
    roofSnow.position.y = 4.62;
    roofSnowMeshes.push(roofSnow);
    hut.add(roofSnow);

    // 5. Stone chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.1, 0.65), stoneMat);
    chimney.position.set(1.5, 4.6, -0.7);
    chimney.castShadow = true;
    hut.add(chimney);

    // 6. Cozy glowing cabin windows
    for (const wx of [-1.3, 1.3]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.14), warmWindowMat);
      win.position.set(wx, 2.25, 2.22);
      hut.add(win);
    }

    // 7. Base blue-grey AO contact shadow
    const ao = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 8.2),
      new THREE.MeshBasicMaterial({
        map: textures.aoDiscTexture,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.08;
    aoMeshes.push(ao);
    hut.add(ao);

    hutsGroup.add(hut);
  }

  scene.add(hutsGroup);
  return { roofSnowMeshes, aoMeshes, timberMat, stoneMat, roofMat };
}

function buildFrozenLake(scene: THREE.Scene, textures: RallyTexturePack, isSoftwareGl: boolean) {
  const rtSize = isSoftwareGl ? 256 : 512;
  const reflectTarget = new THREE.WebGLRenderTarget(rtSize, rtSize, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });

  // Oval lake surface tucked cleanly inside the depressed snow basin
  const geom = new THREE.CircleGeometry(1, 56);
  geom.rotateX(-Math.PI / 2);
  geom.scale(LAKE_RADIUS_X * 0.94, 1, LAKE_RADIUS_Z * 0.94);

  const uniforms = {
    uReflectMap: { value: reflectTarget.texture },
    uCrackMap: { value: textures.lakeCrackTexture },
    uSnowPatchMap: { value: textures.lakeSnowPatchTexture },
    uRoughMap: { value: textures.snowRoughnessMap },
    uReflectViewProj: { value: new THREE.Matrix4() },
    uPlanarEnabled: { value: 1.0 },
    uRoughnessEnabled: { value: 1.0 },
    uSunDir: { value: SUN_DIRECTION.clone() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform mat4 uReflectViewProj;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying vec4 vReflectClip;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vReflectClip = uReflectViewProj * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uReflectMap;
      uniform sampler2D uCrackMap;
      uniform sampler2D uSnowPatchMap;
      uniform sampler2D uRoughMap;
      uniform float uPlanarEnabled;
      uniform float uRoughnessEnabled;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying vec4 vReflectClip;

      void main() {
        vec3 baseIce = vec3(0.46, 0.62, 0.78);
        vec3 col = baseIce;

        if (uPlanarEnabled > 0.5) {
          vec3 N = vec3(0.0, 1.0, 0.0);
          vec3 V = normalize(cameraPosition - vWorldPos);
          float fresnel = mix(0.54, 0.98, pow(1.0 - max(dot(N, V), 0.0), 2.1));

          vec2 projUv = (vReflectClip.xy / max(vReflectClip.w, 0.0001)) * 0.5 + 0.5;
          vec2 clampedUv = clamp(projUv, vec2(0.004), vec2(0.996));
          vec3 refl = texture2D(uReflectMap, clampedUv).rgb;

          vec3 deepIceTint = vec3(0.24, 0.40, 0.58);
          col = mix(deepIceTint, refl * 1.22, fresnel);

          // Ice specular sun glint (stronger when Roughness map sets ice ~0.2)
          vec3 H = normalize(V + uSunDir);
          float specPower = uRoughnessEnabled > 0.5 ? 72.0 : 12.0;
          float spec = pow(max(dot(N, H), 0.0), specPower) * (uRoughnessEnabled > 0.5 ? 0.72 : 0.14);
          col += vec3(1.0, 0.82, 0.64) * spec;

          // White ice cracks
          vec4 crack = texture2D(uCrackMap, vWorldPos.xz * 0.055);
          col = mix(col, vec3(0.93, 0.97, 1.0), crack.a * 0.74);

          // Thin wind-blown snow patches on the frozen lake
          vec4 snowPatch = texture2D(uSnowPatchMap, vWorldPos.xz * 0.032 + vec2(0.2, 0.4));
          col = mix(col, vec3(0.89, 0.93, 0.98), snowPatch.a * 0.48);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geom, material);
  mesh.position.set(LAKE_CENTER_X, LAKE_LEVEL, LAKE_CENTER_Z);
  scene.add(mesh);

  return { mesh, reflectTarget, uniforms };
}

function buildWheelParticles(scene: THREE.Scene, textures: RallyTexturePack) {
  const GRAIN_COUNT = 2200;
  const PUFF_COUNT = 130;
  const FLURRY_COUNT = 320;

  const grainPositions = new Float32Array(GRAIN_COUNT * 3);
  const grainVel = new Float32Array(GRAIN_COUNT * 3);
  const grainLife = new Float32Array(GRAIN_COUNT);

  const puffPositions = new Float32Array(PUFF_COUNT * 3);
  const puffVel = new Float32Array(PUFF_COUNT * 3);
  const puffLife = new Float32Array(PUFF_COUNT);

  const flurryPositions = new Float32Array(FLURRY_COUNT * 3);
  const flurrySeed = new Float32Array(FLURRY_COUNT);

  for (let i = 0; i < GRAIN_COUNT; i++) grainLife[i] = -1;
  for (let i = 0; i < PUFF_COUNT; i++) puffLife[i] = -1;
  for (let i = 0; i < FLURRY_COUNT; i++) {
    flurryPositions[i * 3 + 0] = (Math.random() - 0.5) * 44;
    flurryPositions[i * 3 + 1] = 0.5 + Math.random() * 14;
    flurryPositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    flurrySeed[i] = Math.random() * 6.28;
  }

  const grainGeom = new THREE.BufferGeometry();
  grainGeom.setAttribute('position', new THREE.BufferAttribute(grainPositions, 3));
  const grainMat = new THREE.PointsMaterial({
    map: textures.snowGrainSprite,
    size: 0.16,
    color: 0xf4f9ff,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const grainPoints = new THREE.Points(grainGeom, grainMat);
  grainPoints.frustumCulled = false;

  const puffGeom = new THREE.BufferGeometry();
  puffGeom.setAttribute('position', new THREE.BufferAttribute(puffPositions, 3));
  const puffMat = new THREE.PointsMaterial({
    map: textures.snowPuffSprite,
    size: 1.75,
    color: 0xe3eefc,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const puffPoints = new THREE.Points(puffGeom, puffMat);
  puffPoints.frustumCulled = false;

  const flurryGeom = new THREE.BufferGeometry();
  flurryGeom.setAttribute('position', new THREE.BufferAttribute(flurryPositions, 3));
  const flurryMat = new THREE.PointsMaterial({
    map: textures.snowGrainSprite,
    size: 0.12,
    color: 0xf8fbff,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const flurryPoints = new THREE.Points(flurryGeom, flurryMat);
  flurryPoints.frustumCulled = false;

  scene.add(grainPoints, puffPoints, flurryPoints);

  let grainCursor = 0;
  let puffCursor = 0;

  const stepParticles = (
    dt: number,
    enabled: boolean,
    wheelWorldCoords: THREE.Vector3[],
    backDir: THREE.Vector3,
    speed: number,
    carPos?: THREE.Vector3
  ) => {
    grainPoints.visible = enabled;
    puffPoints.visible = enabled;
    flurryPoints.visible = enabled;
    if (!enabled) return;

    const emitStrength = Math.max(0.15, Math.min(1.0, Math.abs(speed) / 14));
    const grainsPerFrame = Math.floor(32 * emitStrength);

    for (let s = 0; s < grainsPerFrame; s++) {
      const w = wheelWorldCoords[s % wheelWorldCoords.length];
      const idx = grainCursor;
      grainCursor = (grainCursor + 1) % GRAIN_COUNT;

      grainPositions[idx * 3 + 0] = w.x + (Math.random() - 0.5) * 0.28;
      grainPositions[idx * 3 + 1] = w.y + 0.08 + Math.random() * 0.18;
      grainPositions[idx * 3 + 2] = w.z + (Math.random() - 0.5) * 0.28;

      const throwSpeed = 3.2 + Math.random() * 4.8 * emitStrength;
      grainVel[idx * 3 + 0] = backDir.x * throwSpeed + (Math.random() - 0.5) * 2.2;
      grainVel[idx * 3 + 1] = 1.6 + Math.random() * 3.4 * emitStrength;
      grainVel[idx * 3 + 2] = backDir.z * throwSpeed + (Math.random() - 0.5) * 2.2;
      grainLife[idx] = 0.65 + Math.random() * 0.65;
    }

    if (Math.random() < 0.85 * emitStrength) {
      const w = wheelWorldCoords[2 + (puffCursor % 2)]; // Rear roostertails primarily
      const idx = puffCursor;
      puffCursor = (puffCursor + 1) % PUFF_COUNT;
      puffPositions[idx * 3 + 0] = w.x;
      puffPositions[idx * 3 + 1] = w.y + 0.25;
      puffPositions[idx * 3 + 2] = w.z;

      const mistSpeed = 1.8 + Math.random() * 2.1 * emitStrength;
      puffVel[idx * 3 + 0] = backDir.x * mistSpeed + (Math.random() - 0.5) * 1.1;
      puffVel[idx * 3 + 1] = 0.85 + Math.random() * 1.2;
      puffVel[idx * 3 + 2] = backDir.z * mistSpeed + (Math.random() - 0.5) * 1.1;
      puffLife[idx] = 1.1 + Math.random() * 0.7;
    }

    const grainDrag = Math.exp(-1.7 * dt);
    for (let i = 0; i < GRAIN_COUNT; i++) {
      if (grainLife[i] <= 0) {
        grainPositions[i * 3 + 1] = -999;
        continue;
      }
      grainLife[i] -= dt;
      grainVel[i * 3 + 0] *= grainDrag;
      grainVel[i * 3 + 1] = grainVel[i * 3 + 1] * grainDrag - 9.2 * dt;
      grainVel[i * 3 + 2] *= grainDrag;

      grainPositions[i * 3 + 0] += grainVel[i * 3 + 0] * dt;
      grainPositions[i * 3 + 1] += grainVel[i * 3 + 1] * dt;
      grainPositions[i * 3 + 2] += grainVel[i * 3 + 2] * dt;
    }

    const puffDrag = Math.exp(-3.1 * dt);
    for (let i = 0; i < PUFF_COUNT; i++) {
      if (puffLife[i] <= 0) {
        puffPositions[i * 3 + 1] = -999;
        continue;
      }
      puffLife[i] -= dt;
      puffVel[i * 3 + 0] *= puffDrag;
      puffVel[i * 3 + 1] = puffVel[i * 3 + 1] * puffDrag - 0.45 * dt;
      puffVel[i * 3 + 2] *= puffDrag;

      puffPositions[i * 3 + 0] += puffVel[i * 3 + 0] * dt;
      puffPositions[i * 3 + 1] += puffVel[i * 3 + 1] * dt;
      puffPositions[i * 3 + 2] += puffVel[i * 3 + 2] * dt;
    }

    if (carPos) {
      for (let i = 0; i < FLURRY_COUNT; i++) {
        flurrySeed[i] += dt * 1.4;
        flurryPositions[i * 3 + 0] += Math.sin(flurrySeed[i]) * 0.9 * dt;
        flurryPositions[i * 3 + 1] -= 1.35 * dt;
        flurryPositions[i * 3 + 2] += Math.cos(flurrySeed[i] * 0.7) * 0.9 * dt;

        // Wrap drifting snow flurries smoothly inside a 44m volume around the 4x4
        const dx = flurryPositions[i * 3 + 0] - carPos.x;
        const dz = flurryPositions[i * 3 + 2] - carPos.z;
        if (Math.abs(dx) > 22) flurryPositions[i * 3 + 0] = carPos.x + (Math.random() - 0.5) * 40;
        if (Math.abs(dz) > 22) flurryPositions[i * 3 + 2] = carPos.z + (Math.random() - 0.5) * 40;
        if (flurryPositions[i * 3 + 1] < carPos.y - 0.5) {
          flurryPositions[i * 3 + 1] = carPos.y + 8 + Math.random() * 8;
          flurryPositions[i * 3 + 0] = carPos.x + (Math.random() - 0.5) * 40;
          flurryPositions[i * 3 + 2] = carPos.z + (Math.random() - 0.5) * 40;
        }
      }
      (flurryGeom.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    (grainGeom.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (puffGeom.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  };

  return {
    stepParticles,
    dispose: () => {
      grainGeom.dispose();
      grainMat.dispose();
      puffGeom.dispose();
      puffMat.dispose();
      flurryGeom.dispose();
      flurryMat.dispose();
    },
  };
}

function buildVolumetricAtmosphere(scene: THREE.Scene) {
  const group = new THREE.Group();

  // Low-lying valley cold ground haze sheet above snow & lake
  const hazeMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xcbdcf0) },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        float radial = smoothstep(0.5, 0.12, length(vUv - 0.5));
        float wisp = 0.72 + 0.28 * sin(vWorldPos.x * 0.05 + uTime * 0.35) * cos(vWorldPos.z * 0.06 - uTime * 0.22);
        gl_FragColor = vec4(uColor, radial * wisp * 0.12);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const hazePlane = new THREE.Mesh(new THREE.PlaneGeometry(230, 230), hazeMat);
  hazePlane.rotation.x = -Math.PI / 2;
  hazePlane.position.set(0, 1.35, 0);
  group.add(hazePlane);

  // Sun shafts with deodar tree shadow bands cutting through evening sunlight
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunColor: { value: new THREE.Color(0xffc994) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunColor;
      varying vec2 vUv;
      void main() {
        float vert = pow(1.0 - vUv.y, 1.4) * smoothstep(0.0, 0.18, vUv.y);
        float horiz = sin(vUv.x * 3.14159);
        // Tree-shadow bands cutting diagonally through the golden shafts
        float rays = smoothstep(0.32, 0.85, sin(vUv.x * 26.0 + vUv.y * 5.0) * 0.5 + 0.5);
        float alpha = vert * horiz * rays * 0.16;
        gl_FragColor = vec4(uSunColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const shaftPositions = [
    { x: 24, y: 12, z: -38, ry: -0.65 },
    { x: -16, y: 13, z: -48, ry: -0.82 },
    { x: 46, y: 14, z: 10, ry: -0.45 },
    { x: -46, y: 12, z: 18, ry: -0.75 },
  ];
  for (const sp of shaftPositions) {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(34, 26), shaftMat);
    shaft.position.set(sp.x, sp.y, sp.z);
    shaft.rotation.y = sp.ry;
    shaft.rotation.z = -0.38;
    group.add(shaft);
  }

  scene.add(group);
  return {
    group,
    updateTime: (t: number) => {
      hazeMat.uniforms.uTime.value = t;
    },
  };
}

export function mountKashmirRallyScene(
  container: HTMLElement,
  initialToggles: RallyToggles,
  onTelemetry: (telemetry: RallyTelemetry) => void
): RallySceneController {
  const width = Math.max(320, container.clientWidth);
  const height = Math.max(240, container.clientHeight);

  // Detect software WebGL (SwiftShader/llvmpipe) to ensure crisp pacing without headless stalls
  const probeCanvas = document.createElement('canvas');
  const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
  const debugExt = probeGl ? probeGl.getExtension('WEBGL_debug_renderer_info') : null;
  const rendererName = debugExt && probeGl ? String(probeGl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
  const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // EffectComposer post shader encodes sRGB cleanly
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fb4cc);
  const baseFog = new THREE.FogExp2(0x9fb4cc, 0.0042);
  scene.fog = baseFog;

  const camera = new THREE.PerspectiveCamera(56, width / height, 0.25, 420);
  const reflectCamera = new THREE.PerspectiveCamera(56, width / height, 0.25, 420);

  const textures = createRallyTexturePack();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRenderTarget = pmrem.fromEquirectangular(textures.hdriSkyTexture);
  scene.environment = envRenderTarget.texture;

  // Sky dome for evening Kashmir sky (Prompt 5)
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(240, 32, 20),
    new THREE.MeshBasicMaterial({ map: textures.hdriSkyTexture, side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);

  // Lighting setup: Base simple light vs HDRI evening sun + sky hemisphere
  const baseLight = new THREE.DirectionalLight(0xf6f8ff, 1.45);
  baseLight.position.set(22, 34, 18);
  const baseAmbient = new THREE.AmbientLight(0xcfd8e6, 0.65);
  scene.add(baseLight, baseAmbient);

  const hemiLight = new THREE.HemisphereLight(0x7aa4e8, 0x3b4d6b, 1.15);
  const sunLight = new THREE.DirectionalLight(0xffb47d, 2.35);
  sunLight.castShadow = true;
  const shadowSize = isSoftwareGl ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 160;
  sunLight.shadow.camera.left = -46;
  sunLight.shadow.camera.right = 46;
  sunLight.shadow.camera.top = 46;
  sunLight.shadow.camera.bottom = -46;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.radius = 4.2;
  scene.add(hemiLight, sunLight, sunLight.target);

  // Build world geometry & actors
  const terrain = createTerrainMesh(textures, isSoftwareGl);
  scene.add(terrain.mesh);

  const carRig = buildRally4x4(textures);
  scene.add(carRig.group);

  const forest = buildDeodarForest(scene, textures);
  const huts = buildKashmiriWoodenHuts(scene, textures);
  const lake = buildFrozenLake(scene, textures, isSoftwareGl);
  const particles = buildWheelParticles(scene, textures);
  const volumetrics = buildVolumetricAtmosphere(scene);

  // Post-processing composer (MSAA on GPU + Bloom + Velocity Motion Blur + Clarity + Film Color Grade)
  const composerTarget = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    samples: isSoftwareGl ? 0 : 4,
  });
  const composer = new EffectComposer(renderer, composerTarget);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(isSoftwareGl ? Math.floor(width / 4) : width, isSoftwareGl ? Math.floor(height / 4) : height),
    0.26,
    0.5,
    0.85
  );
  const postPass = new ShaderPass(CINEMATIC_POST_SHADER);
  postPass.uniforms.uTexelSize.value.set(1 / width, 1 / height);
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(postPass);

  let toggles: RallyToggles = { ...initialToggles };
  let vehicleState: RallyVehicleState = createInitialVehicleState();
  let cameraMode: 'chase' | 'orbit' = 'chase';
  let orbitYaw = -0.6;
  let orbitPitch = 0.28;
  let orbitDist = 11.5;
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  const pressedKeys = new Set<string>();
  const wheelWorldTemp = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];
  const carNdc = new THREE.Vector3();
  const forwardVec = new THREE.Vector3();
  const backVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  const camDesiredPos = new THREE.Vector3();
  const camSmoothPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let camInitialized = false;

  const applyToggles = (next: RallyToggles) => {
    toggles = { ...next };

    // 1. Procedural noise
    terrain.uniforms.uNoiseAmount.value = toggles.proceduralNoise ? 1.0 : 0.0;
    carRig.snowPatchesGroup.visible = toggles.proceduralNoise;
    forest.snowCapInsts.forEach((m) => (m.visible = toggles.proceduralNoise));
    huts.roofSnowMeshes.forEach((m) => (m.visible = toggles.proceduralNoise));

    // 2. Normal maps
    terrain.uniforms.uNormalAmount.value = toggles.normalMaps ? 1.0 : 0.0;

    // 3. Roughness map
    terrain.uniforms.uRoughnessAmount.value = toggles.roughnessMap ? 1.0 : 0.0;
    lake.uniforms.uRoughnessEnabled.value = toggles.roughnessMap ? 1.0 : 0.0;
    carRig.rubberMaterial.roughness = toggles.roughnessMap ? 0.95 : 0.65;
    carRig.paintMaterial.roughness = toggles.roughnessMap ? 0.22 : 0.52;

    // Flat shading feel in Base Mode without triggering synchronous shader recompiles
    const useFlatLook = !toggles.proceduralNoise && !toggles.normalMaps && !toggles.hdriSky;
    terrain.uniforms.uFlatShading.value = useFlatLook ? 1.0 : 0.0;

    // 4. Ambient occlusion (soft blue-grey)
    terrain.uniforms.uAoAmount.value = toggles.ambientOcclusion ? 1.0 : 0.0;
    carRig.aoShadowMesh.visible = toggles.ambientOcclusion;
    forest.aoInst.visible = toggles.ambientOcclusion;
    huts.aoMeshes.forEach((m) => (m.visible = toggles.ambientOcclusion));

    // 5. HDRI sky & reflections (modulate intensity/envMapIntensity with zero shader recompiles)
    skyDome.visible = toggles.hdriSky;
    scene.background = toggles.hdriSky ? null : new THREE.Color(0x9bb0c7);
    baseLight.intensity = toggles.hdriSky ? 0 : 1.45;
    baseAmbient.intensity = toggles.hdriSky ? 0 : 0.65;
    hemiLight.intensity = toggles.hdriSky ? 1.15 : 0;
    sunLight.intensity = toggles.hdriSky ? 2.35 : 0;
    terrain.material.envMapIntensity = toggles.hdriSky ? 1.0 : 0.0;
    forest.foliageMat.envMapIntensity = toggles.hdriSky ? 0.65 : 0.0;
    forest.trunkMat.envMapIntensity = toggles.hdriSky ? 0.5 : 0.0;
    huts.timberMat.envMapIntensity = toggles.hdriSky ? 0.65 : 0.0;
    huts.stoneMat.envMapIntensity = toggles.hdriSky ? 0.55 : 0.0;
    huts.roofMat.envMapIntensity = toggles.hdriSky ? 0.65 : 0.0;
    carRig.paintMaterial.envMapIntensity = toggles.hdriSky ? 1.45 : 0.0;
    carRig.glassMaterial.envMapIntensity = toggles.hdriSky ? 1.85 : 0.0;

    // 6. Soft shadows (modulate shadow.intensity cleanly without altering #define USE_SHADOWMAP)
    sunLight.shadow.intensity = toggles.softShadows ? 1.0 : 0.0;

    // 7. Planar reflection on frozen lake
    lake.uniforms.uPlanarEnabled.value = toggles.planarReflection ? 1.0 : 0.0;

    // 8. Subsurface scattering
    terrain.uniforms.uSssAmount.value = toggles.subsurfaceScattering ? 1.0 : 0.0;

    // 9. Particles handled per-frame
    if (!toggles.particles) {
      particles.stepParticles(0.016, false, wheelWorldTemp, backVec, 0);
    }

    // 10. Volumetric light & cold ground haze
    carRig.headlightBeams.forEach((b) => (b.visible = toggles.volumetricLight));
    carRig.spotLights.forEach((s) => (s.intensity = toggles.volumetricLight ? 28 : 0));
    volumetrics.group.visible = toggles.volumetricLight;
    if (toggles.volumetricLight) {
      baseFog.color.setHex(toggles.hdriSky ? 0x8ea0be : 0xa5b7cc);
      baseFog.density = 0.0046;
    } else {
      baseFog.color.setHex(toggles.hdriSky ? 0x7e8fb0 : 0x9bb0c7);
      baseFog.density = 0.0024;
    }

    // 11. Motion blur
    postPass.uniforms.uMotionBlur.value = toggles.motionBlur ? 1.0 : 0.0;

    // 12. Color grade & bloom
    postPass.uniforms.uColorGrade.value = toggles.colorGrade ? 1.0 : 0.0;
    bloomPass.enabled = toggles.colorGrade && !isSoftwareGl ? true : toggles.colorGrade;
  };

  applyToggles(initialToggles);

  const onKeyDown = (e: KeyboardEvent) => {
    pressedKeys.add(e.code);
  };
  const onKeyUp = (e: KeyboardEvent) => {
    pressedKeys.delete(e.code);
  };
  const onPointerDown = (e: PointerEvent) => {
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    orbitYaw -= dx * 0.0065;
    orbitPitch = Math.max(0.08, Math.min(1.15, orbitPitch + dy * 0.005));
    if (Math.abs(dx) + Math.abs(dy) > 2) {
      cameraMode = 'orbit';
    }
  };
  const onPointerUp = () => {
    isDragging = false;
  };
  const onWheel = (e: WheelEvent) => {
    orbitDist = Math.max(6.5, Math.min(26, orbitDist + e.deltaY * 0.008));
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(320, container.clientWidth);
    const h = Math.max(240, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    reflectCamera.aspect = w / h;
    reflectCamera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    postPass.uniforms.uTexelSize.value.set(1 / w, 1 / h);
    bloomPass.resolution.set(isSoftwareGl ? Math.floor(w / 4) : w, isSoftwareGl ? Math.floor(h / 4) : h);
  });
  resizeObserver.observe(container);

  // Software WebGL loop pacer (per threejs SKILL.md §2.3)
  let disposed = false;
  let rafId = 0;
  let timerId = 0;
  const glCtx = renderer.getContext();
  const gl2 = typeof WebGL2RenderingContext !== 'undefined' && glCtx instanceof WebGL2RenderingContext ? glCtx : null;

  const afterDraw = (next: () => void) => {
    if (disposed) return;
    if (!isSoftwareGl) {
      rafId = requestAnimationFrame(next);
      return;
    }
    const sync = gl2 ? gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    glCtx.flush();
    const waitStart = performance.now();
    const poll = () => {
      if (disposed) return;
      if (sync && gl2) {
        const res = gl2.clientWaitSync(sync, 0, 0);
        if (res === gl2.TIMEOUT_EXPIRED && performance.now() - waitStart < 300) {
          timerId = window.setTimeout(poll, 8);
          return;
        }
        gl2.deleteSync(sync);
      }
      // Pause ~350ms between software WebGL frames so main thread & screenshots never starve
      timerId = window.setTimeout(next, 350);
    };
    timerId = window.setTimeout(poll, 4);
  };

  let lastTime = performance.now();
  let telemetryAccumulator = 0;
  let elapsedTime = 0;

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
    lastTime = now;
    elapsedTime += dt;

    // Gather keyboard inputs
    let throttle = 0;
    let steer = 0;
    if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) throttle += 1;
    if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) throttle -= 1;
    if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) steer -= 1;
    if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) steer += 1;
    const brake = pressedKeys.has('Space');
    const input: RallyInputState = { throttle, steer, brake };

    vehicleState = stepRallyVehicle(vehicleState, input, dt);

    // Position 4x4 on spline + terrain height
    const roadPt = getRoadPoint(vehicleState.t);
    const carX = roadPt.x + roadPt.rx * vehicleState.lateralOffset;
    const carZ = roadPt.z + roadPt.rz * vehicleState.lateralOffset;
    const tSample = sampleTerrain(carX, carZ);
    const carY = tSample.flatY + (toggles.proceduralNoise ? tSample.noiseDeltaY : 0) + 0.02;

    forwardVec.set(roadPt.tx, roadPt.ty, roadPt.tz).normalize();
    rightVec.set(roadPt.rx, 0, roadPt.rz).normalize();

    // Rotate forward by headingOffset around Y
    const cosH = Math.cos(-vehicleState.headingOffset);
    const sinH = Math.sin(-vehicleState.headingOffset);
    const fx = forwardVec.x * cosH - forwardVec.z * sinH;
    const fz = forwardVec.x * sinH + forwardVec.z * cosH;
    forwardVec.set(fx, forwardVec.y, fz).normalize();
    backVec.copy(forwardVec).negate();

    const yawAngle = Math.atan2(forwardVec.x, forwardVec.z);
    carRig.group.position.set(carX, carY, carZ);
    carRig.group.rotation.order = 'YXZ';
    carRig.group.rotation.set(-roadPt.ty * 0.75 + vehicleState.bodyPitch, yawAngle, vehicleState.bodyRoll);

    // Spin & steer wheels
    carRig.wheelGroups.forEach((wg) => {
      wg.rotation.x = vehicleState.wheelSpin;
    });
    carRig.frontPivots.forEach((fp) => {
      fp.rotation.y = -vehicleState.steerAngle;
    });

    // Update shadow frustum & sun light centered near the 4x4
    sunLight.position.set(carX + SUN_DIRECTION.x * 65, carY + SUN_DIRECTION.y * 65, carZ + SUN_DIRECTION.z * 65);
    sunLight.target.position.set(carX, carY, carZ);
    sunLight.target.updateMatrixWorld();

    // Chase camera or interactive orbit around 4x4
    if (cameraMode === 'chase') {
      camDesiredPos
        .set(carX, carY, carZ)
        .addScaledVector(forwardVec, -8.8)
        .addScaledVector(rightVec, -0.45)
        .addScaledVector(upVec, 3.35);

      if (!camInitialized) {
        camSmoothPos.copy(camDesiredPos);
        camInitialized = true;
      } else {
        camSmoothPos.lerp(camDesiredPos, 1 - Math.exp(-6.5 * dt));
      }
      camera.position.copy(camSmoothPos);
      camLookAt.set(carX, carY + 1.35, carZ).addScaledVector(forwardVec, 9.5);
      camera.lookAt(camLookAt);
    } else {
      const horiz = Math.cos(orbitPitch) * orbitDist;
      camera.position.set(
        carX + Math.sin(yawAngle + orbitYaw) * horiz,
        carY + 1.5 + Math.sin(orbitPitch) * orbitDist,
        carZ + Math.cos(yawAngle + orbitYaw) * horiz
      );
      camLookAt.set(carX, carY + 1.15, carZ);
      camera.lookAt(camLookAt);
    }
    camera.updateMatrixWorld();

    // Update wheel world coords for snow spray particles (Prompt 9)
    carRig.group.updateMatrixWorld(true);
    carRig.wheelGroups.forEach((wg, idx) => {
      wg.getWorldPosition(wheelWorldTemp[idx]);
      wheelWorldTemp[idx].y -= 0.34;
    });
    particles.stepParticles(dt, toggles.particles, wheelWorldTemp, backVec, vehicleState.speed, carRig.group.position);

    // Update volumetric uniforms
    volumetrics.updateTime(elapsedTime);

    // Update screen-space car focus & vanishing point for Motion Blur (Prompt 11)
    carNdc.set(carX, carY + 1.05, carZ).project(camera);
    postPass.uniforms.uCarUv.value.set(carNdc.x * 0.5 + 0.5, carNdc.y * 0.5 + 0.5);
    const vanishPoint = new THREE.Vector3(carX, carY + 1.6, carZ)
      .addScaledVector(forwardVec, 45)
      .project(camera);
    postPass.uniforms.uVanishUv.value.set(vanishPoint.x * 0.5 + 0.5, vanishPoint.y * 0.5 + 0.5);
    postPass.uniforms.uSpeedNorm.value = Math.min(1, Math.abs(vehicleState.speed) / 22);
    postPass.uniforms.uTime.value = elapsedTime;

    // Prompt 7: Planar reflection pass (render mirrored scene from below the frozen lake)
    if (toggles.planarReflection) {
      reflectCamera.position.set(camera.position.x, 2 * LAKE_LEVEL - camera.position.y, camera.position.z);
      const reflTarget = new THREE.Vector3(camLookAt.x, 2 * LAKE_LEVEL - camLookAt.y, camLookAt.z);
      reflectCamera.up.set(0, 1, 0);
      reflectCamera.lookAt(reflTarget);
      reflectCamera.updateMatrixWorld();
      lake.uniforms.uReflectViewProj.value
        .copy(reflectCamera.projectionMatrix)
        .multiply(reflectCamera.matrixWorldInverse);

      lake.mesh.visible = false;
      const prevTarget = renderer.getRenderTarget();
      renderer.setRenderTarget(lake.reflectTarget);
      renderer.clear();
      renderer.render(scene, reflectCamera);
      renderer.setRenderTarget(prevTarget);
      lake.mesh.visible = true;
    }

    // Main render pass via EffectComposer (handles Bloom + Motion Blur + Film Color Grade + sRGB)
    composer.render();

    telemetryAccumulator += dt;
    if (telemetryAccumulator > 0.14) {
      telemetryAccumulator = 0;
      onTelemetry({
        speedKmh: Math.round(Math.abs(vehicleState.speed) * 3.6),
        autoPilot: vehicleState.autoPilot,
        isSoftwareGl,
        cameraMode,
      });
    }

    afterDraw(tick);
  };

  afterDraw(tick);

  return {
    setToggles: applyToggles,
    setAutoPilot: (enabled: boolean) => {
      vehicleState = { ...vehicleState, autoPilot: enabled };
    },
    setCameraMode: (mode: 'chase' | 'orbit') => {
      cameraMode = mode;
      if (mode === 'chase') camInitialized = false;
    },
    setQualityMode: (mode: 'standard' | 'ultra') => {
      if (isSoftwareGl) return;
      const pr = mode === 'ultra' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      renderer.setPixelRatio(pr);
      composer.setPixelRatio(pr);
    },
    getCanvas: () => renderer.domElement,
    resetVehicle: () => {
      vehicleState = createInitialVehicleState();
      cameraMode = 'chase';
      camInitialized = false;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);

      particles.dispose();
      textures.dispose();
      envRenderTarget.dispose();
      pmrem.dispose();
      lake.reflectTarget.dispose();
      composerTarget.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
