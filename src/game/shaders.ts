import * as THREE from 'three';

/**
 * Custom GLSL shader for the glowing HP Recovery Sanctuary floor rune ring.
 * Animates rotating sacred arcs, expanding restorative ripples, and charge-level pulsing.
 */
export function createHealingZoneGroundMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCharge: { value: 1.0 },
      uColorCore: { value: new THREE.Color(0x10b981) },
      uColorGlow: { value: new THREE.Color(0x6ee7b7) },
      uColorEmpty: { value: new THREE.Color(0x475569) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uCharge;
      uniform vec3 uColorCore;
      uniform vec3 uColorGlow;
      uniform vec3 uColorEmpty;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float dist = length(p);
        if (dist > 1.0) discard;

        float angle = atan(p.y, p.x);

        // Outer crisp magical rim
        float outerRing = smoothstep(0.99, 0.94, dist) * smoothstep(0.84, 0.90, dist);
        // Rotating segmented rune ring
        float runeSegments = smoothstep(0.05, 0.35, sin(angle * 8.0 + uTime * 1.4));
        float midRing = smoothstep(0.75, 0.71, dist) * smoothstep(0.60, 0.65, dist) * (0.45 + 0.55 * runeSegments);

        // Inward/outward restorative pulse wave
        float wave = fract(dist * 2.2 - uTime * 0.55);
        float ripple = smoothstep(0.18, 0.0, abs(wave - 0.5)) * (1.0 - dist);

        // Cross emblem in the center
        float crossH = smoothstep(0.11, 0.05, abs(p.y)) * smoothstep(0.34, 0.28, abs(p.x));
        float crossV = smoothstep(0.11, 0.05, abs(p.x)) * smoothstep(0.34, 0.28, abs(p.y));
        float crossEmblem = clamp(crossH + crossV, 0.0, 1.0) * (0.7 + 0.3 * sin(uTime * 3.5));

        float fill = (1.0 - dist) * 0.22;
        float intensity = outerRing * 1.15 + midRing * 0.85 + ripple * 0.65 + crossEmblem * 0.95 + fill;

        vec3 activeCol = mix(uColorCore, uColorGlow, clamp(outerRing + crossEmblem * 0.8, 0.0, 1.0));
        vec3 col = mix(uColorEmpty, activeCol, clamp(uCharge, 0.0, 1.0));

        float alpha = clamp(intensity * (0.24 + 0.52 * uCharge), 0.0, 0.78);
        gl_FragColor = vec4(col * (0.95 + 0.22 * uCharge), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Custom GLSL shader for the vertical translucent Healing Sanctuary light column.
 */
export function createHealingBeamMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCharge: { value: 1.0 },
      uColor: { value: new THREE.Color(0x34d399) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uCharge;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float verticalFade = pow(1.0 - vUv.y, 1.8) * smoothstep(0.0, 0.12, vUv.y);
        float streak1 = sin(vUv.x * 37.699 + uTime * 1.8 + vUv.y * 4.0) * 0.5 + 0.5;
        float streak2 = sin(vUv.x * 18.849 - uTime * 2.4 + vUv.y * 7.0) * 0.5 + 0.5;
        float ribbons = pow(streak1 * 0.6 + streak2 * 0.4, 2.0);
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 1.35);

        float alpha = verticalFade * (0.10 + ribbons * 0.28 + fresnel * 0.16) * uCharge;
        gl_FragColor = vec4(uColor * 1.08, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * AAA Volumetric God-Ray / Beacon Shaft shader with soft Fresnel edges and rising luminous motes.
 */
export function createVolumetricShaftMaterial(
  colorHex: number,
  opacity = 0.24,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        // Soft center-weighted volumetric cone falloff (fades cleanly at edges & top)
        float ndotv = abs(dot(normalize(vNormal), normalize(vViewDir)));
        float edgeSoft = smoothstep(0.05, 0.68, ndotv);
        float vFade = smoothstep(0.0, 0.14, vUv.y) * pow(1.0 - vUv.y, 1.55);

        float rayA = sin(vUv.x * 25.1327 + uTime * 0.45) * 0.5 + 0.5;
        float rayB = sin(vUv.x * 43.9822 - uTime * 0.72 + vUv.y * 3.0) * 0.5 + 0.5;
        float rays = 0.55 + 0.45 * (rayA * 0.6 + rayB * 0.4);

        float alpha = edgeSoft * vFade * rays * uOpacity * 0.72;
        gl_FragColor = vec4(uColor * 1.02, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Custom GLSL shader for the shrinking Battle Royale Arcane Storm Wall.
 */
export function createStormBarrierMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(0x9333ea) },
      uColorB: { value: new THREE.Color(0xf43f5e) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;

      void main() {
        float scan = sin(vUv.y * 32.0 - uTime * 4.2) * 0.5 + 0.5;
        float arc = sin(vUv.x * 62.83 + uTime * 2.1 + sin(vUv.y * 8.0 + uTime)) * 0.5 + 0.5;
        float energy = pow(arc, 3.0) * 0.7 + scan * 0.25;

        float bottomGlow = smoothstep(0.35, 0.0, vUv.y);
        float topFade = smoothstep(1.0, 0.15, vUv.y);

        vec3 col = mix(uColorA, uColorB, energy * 0.75 + bottomGlow * 0.4);
        float alpha = clamp((0.15 + energy * 0.28 + bottomGlow * 0.38) * topFade, 0.0, 0.76);
        gl_FragColor = vec4(col * 1.12, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

export interface SkyDomeOptions {
  sunDir?: THREE.Vector3;
  sunColorHex?: number;
  cloudColorHex?: number;
  cloudDensity?: number;
  starIntensity?: number;
  auroraIntensity?: number;
  emberIntensity?: number;
}

/**
 * AAA Animated Procedural Atmospheric Sky Dome Shader:
 * Rayleigh vertical gradient, Mie sun/moon halo, layered drifting FBM volumetric clouds,
 * twinkling starfield, polar aurora ribbons, and volcanic horizon ember glow.
 */
export function createSkyDomeMaterial(
  topHex = 0x071022,
  midHex = 0x132642,
  horizonHex = 0x1d3550,
  options: SkyDomeOptions = {},
): THREE.ShaderMaterial {
  const sunDir = (options.sunDir ?? new THREE.Vector3(0.55, 0.42, 0.65)).clone().normalize();
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(topHex) },
      uMidColor: { value: new THREE.Color(midHex) },
      uHorizonColor: { value: new THREE.Color(horizonHex) },
      uSunDir: { value: sunDir },
      uSunColor: { value: new THREE.Color(options.sunColorHex ?? 0xffe4b5) },
      uCloudColor: { value: new THREE.Color(options.cloudColorHex ?? 0x94b8d8) },
      uCloudDensity: { value: options.cloudDensity ?? 0.52 },
      uStarIntensity: { value: options.starIntensity ?? 0.35 },
      uAuroraIntensity: { value: options.auroraIntensity ?? 0.0 },
      uEmberIntensity: { value: options.emberIntensity ?? 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uCloudColor;
      uniform float uCloudDensity;
      uniform float uStarIntensity;
      uniform float uAuroraIntensity;
      uniform float uEmberIntensity;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise2(p);
          p = p * 2.04 + vec2(17.1, 31.7);
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // 1. Base Rayleigh Atmospheric Gradient
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
        col = mix(col, uTopColor, smoothstep(0.28, 0.88, h));

        // 2. Luminous Sun / Moon Disc + Mie Atmospheric Scattering Halo
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunHalo = pow(sunDot, 6.0) * 0.22 + pow(sunDot, 36.0) * 0.36;
        float sunDisc = smoothstep(0.9965, 0.9988, sunDot) * 0.92;
        col += uSunColor * (sunHalo + sunDisc) * smoothstep(-0.05, 0.12, dir.y);

        // 3. Twinkling Starfield (visible in upper dark skies)
        if (uStarIntensity > 0.01 && h > 0.08) {
          vec2 starUv = dir.xz / (dir.y + 0.32) * 34.0;
          vec2 cell = floor(starUv);
          vec2 local = fract(starUv) - 0.5;
          float rnd = hash21(cell);
          if (rnd > 0.955) {
            float d = length(local);
            float twinkle = 0.6 + 0.4 * sin(uTime * (2.2 + rnd * 4.5) + rnd * 50.0);
            float star = smoothstep(0.16, 0.01, d) * twinkle;
            col += vec3(0.88, 0.94, 1.0) * star * uStarIntensity * smoothstep(0.08, 0.42, h);
          }
        }

        // 4. Shimmering Polar Aurora Ribbons (Frost Tundra)
        if (uAuroraIntensity > 0.01 && h > 0.05) {
          float angle = atan(dir.z, dir.x);
          float ribbon = sin(angle * 3.0 + uTime * 0.28 + fbm(vec2(angle * 2.0, uTime * 0.08)) * 3.4);
          float band = smoothstep(0.55, 0.98, ribbon) * smoothstep(0.06, 0.24, h) * smoothstep(0.68, 0.22, h);
          vec3 auroraCol = mix(vec3(0.12, 0.92, 0.72), vec3(0.35, 0.52, 1.0), smoothstep(0.12, 0.5, h));
          col += auroraCol * band * uAuroraIntensity * 0.72;
        }

        // 5. Layered Drifting Volumetric FBM Clouds with Sun Rim Illumination
        if (uCloudDensity > 0.01 && h > 0.03) {
          vec2 cloudUv = dir.xz / (h + 0.24) * 1.45;
          float c1 = fbm(cloudUv + vec2(uTime * 0.018, uTime * 0.008));
          float c2 = fbm(cloudUv * 2.1 - vec2(uTime * 0.012, -uTime * 0.015));
          float cloudShape = smoothstep(0.46, 0.78, c1 * 0.68 + c2 * 0.32);
          float horizonFade = smoothstep(0.03, 0.22, h) * smoothstep(0.95, 0.35, h);
          vec3 litCloud = mix(uCloudColor * 0.72, mix(uCloudColor, uSunColor, 0.55), pow(sunDot, 2.5));
          col = mix(col, litCloud, cloudShape * horizonFade * uCloudDensity);
        }

        // 6. Volcanic Ember Horizon Heat Glow (Volcano Caldera)
        if (uEmberIntensity > 0.01) {
          float heatBand = smoothstep(0.32, 0.0, h);
          float pulse = 0.78 + 0.22 * sin(uTime * 1.6 + dir.x * 4.0);
          col += vec3(0.95, 0.28, 0.06) * heatBand * uEmberIntensity * pulse * 0.45;
        }

        // Smooth horizon fog integration
        col = mix(uHorizonColor, col, smoothstep(-0.08, 0.07, dir.y));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
}

/**
 * Custom GLSL animated molten lava convection moat shader for the Volcano Caldera arena.
 */
export function createLavaMoatMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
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
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 p = vWorldPos.xz * 0.24;
        float n1 = noise(p + vec2(uTime * 0.22, -uTime * 0.16));
        float n2 = noise(p * 2.2 - vec2(uTime * 0.34, uTime * 0.26));
        float n3 = noise(p * 4.5 + vec2(-uTime * 0.18, uTime * 0.28));
        float magma = n1 * 0.5 + n2 * 0.35 + n3 * 0.15;

        // Sharp crust islands floating over glowing lava veins
        float vein = smoothstep(0.46, 0.72, magma);
        float core = smoothstep(0.68, 0.88, magma);

        vec3 crust = vec3(0.14, 0.04, 0.03);
        vec3 redHot = vec3(0.95, 0.24, 0.04);
        vec3 whiteHot = vec3(1.0, 0.88, 0.38);

        vec3 col = mix(crust, redHot, vein);
        col = mix(col, whiteHot, core * 0.78);
        gl_FragColor = vec4(col * 1.05, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

/**
 * Custom GLSL rotating target-lock reticle placed beneath the hero's locked Hunt Royale target.
 */
export function createTargetLockMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xfbbf24) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float d = length(p);
        if (d > 1.0) discard;

        float a = atan(p.y, p.x) + uTime * 2.4;
        float brackets = smoothstep(0.35, 0.65, abs(cos(a * 2.0)));
        float ring = smoothstep(0.96, 0.90, d) * smoothstep(0.76, 0.82, d) * brackets;
        float inner = smoothstep(0.64, 0.60, d) * smoothstep(0.54, 0.58, d) * 0.45;
        float pulse = 0.85 + 0.15 * sin(uTime * 7.0);
        float alpha = clamp((ring + inner) * pulse, 0.0, 0.92);
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(uColor * 1.08, alpha * 0.86);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Custom GLSL expanding red danger telegraph ring for boss slams, volcano geysers & heavy enemy strikes.
 */
export function createTelegraphMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uColor: { value: new THREE.Color(0xef4444) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float d = length(p);
        if (d > 1.0) discard;

        float outerBorder = smoothstep(1.0, 0.94, d) * smoothstep(0.86, 0.91, d);
        float fillWave = smoothstep(uProgress + 0.03, uProgress - 0.03, d) * 0.38;
        float leadingEdge = smoothstep(0.05, 0.0, abs(d - uProgress)) * 0.85;

        float alpha = clamp(outerBorder * 0.78 + fillWave + leadingEdge * 0.75, 0.0, 0.80);
        vec3 col = mix(uColor, vec3(1.0, 0.82, 0.42), leadingEdge * 0.55);
        gl_FragColor = vec4(col * 1.04, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

/**
 * Unified AAA Cinematic Post-Processing ShaderPass (runs after OutputPass):
 * - Subtle filmic S-curve micro-contrast & natural vibrance
 * - Soft optical edge vignette framing the 3D arena
 * - Dynamic radial chromatic aberration pulse (uChromatic) triggered on crits & ultimates
 */
export function createCinematicPostShader() {
  return {
    uniforms: {
      tDiffuse: { value: null as THREE.Texture | null },
      uChromatic: { value: 0.0 },
      uVignette: { value: 0.24 },
      uVibrance: { value: 0.14 },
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
      uniform float uChromatic;
      uniform float uVignette;
      uniform float uVibrance;
      varying vec2 vUv;

      void main() {
        vec2 centered = vUv - 0.5;
        float distSq = dot(centered, centered);

        // Subtle radial chromatic impact burst on crits & ultimates (zero overhead when uChromatic == 0)
        vec3 col;
        if (uChromatic > 0.0001) {
          vec2 offset = centered * uChromatic * (0.6 + distSq * 2.4);
          col.r = texture2D(tDiffuse, vUv + offset).r;
          col.g = texture2D(tDiffuse, vUv).g;
          col.b = texture2D(tDiffuse, vUv - offset).b;
        } else {
          col = texture2D(tDiffuse, vUv).rgb;
        }

        // Gentle filmic highlight roll-off & S-curve micro-contrast (eliminates harsh specular glare)
        col = col / (1.0 + col * 0.08);
        col = mix(col, col * col * (3.0 - 2.0 * col), 0.08);

        // Natural perceptual vibrance (preserves rich earthy tones without oversaturating)
        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float maxC = max(col.r, max(col.g, col.b));
        float minC = min(col.r, min(col.g, col.b));
        float sat = maxC - minC;
        col = mix(vec3(luma), col, 1.0 + uVibrance * 0.65 * (1.0 - sat));

        // Soft optical vignette framing the battle arena
        float vig = smoothstep(0.86, 0.22, distSq * 1.45);
        col *= mix(1.0 - uVignette, 1.0, vig);

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
  };
}
