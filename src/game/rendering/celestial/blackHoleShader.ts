export const blackHoleVertex = /* glsl */ `
  varying vec3 rayVector;

  void main() {
    vec3 world = (modelMatrix * vec4(position, 1.0)).xyz;
    rayVector = world - cameraPosition;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`

export const blackHoleFragment = /* glsl */ `
  uniform sampler2D stars;
  uniform sampler2D dust;
  uniform sampler2D filaments;
  uniform vec3 center;
  uniform vec3 discNormal;
  uniform float shadowRadius;
  uniform float drift;
  varying vec3 rayVector;

  vec3 sky(vec3 direction) {
    vec3 pole = vec3(0.27, 0.9079, 0.32);
    vec3 right = normalize(cross(pole, vec3(0.0, 0.0, 1.0)));
    vec3 north = cross(right, pole);
    float latitude = dot(direction, pole);
    vec2 uv = vec2(atan(dot(direction, north), dot(direction, right)) * 0.15915494 + 0.5,
      asin(clamp(latitude, -1.0, 1.0)) * 0.31830989 + 0.5);
    vec4 cloud = texture2D(dust, uv * vec2(2.0, 1.0) + vec2(0.33, 0.14));
    float cloudBand = exp(-pow((latitude + 0.08) * 3.0, 2.0));
    vec3 nebula = mix(vec3(0.012, 0.025, 0.057), vec3(0.064, 0.030, 0.047), cloud.a);
    nebula *= cloudBand * cloud.r * (0.38 + 0.62 * cloud.g) * (1.0 - 0.65 * cloud.b);
    #if DETAIL >= 1
      vec4 wisp = texture2D(dust, uv * vec2(6.0, 3.1) + vec2(0.19, 0.65));
      nebula *= 0.48 + 0.82 * wisp.r;
    #endif
    return vec3(0.0017, 0.0020, 0.0042) + nebula + texture2D(stars, uv).rgb * 0.80;
  }

  vec3 emission(float radial, float azimuth, float boost) {
    float flow = azimuth * 0.15915494 - drift * (1.30 - radial * 0.83);
    vec3 strands = texture2D(filaments, vec2(flow, radial)).rgb;
    float textureLevel = 0.47 + 0.83 * strands.r + 0.14 * strands.g;
    #if DETAIL >= 1
      textureLevel *= 0.74 + 0.48 * strands.g;
    #endif
    #if DETAIL >= 2
      textureLevel *= 0.70 + 0.53 * strands.b
        + 0.27 * texture2D(filaments, vec2(flow - 0.12, radial * 0.84 + 0.06)).g;
    #endif
    vec3 amber = vec3(0.71, 0.245, 0.10);
    vec3 gold = vec3(1.0, 0.62, 0.34);
    vec3 ivory = vec3(1.0, 0.94, 0.82);
    vec3 tone = mix(ivory, gold, smoothstep(0.08, 0.58, radial));
    tone = mix(tone, amber, smoothstep(0.41, 1.0, radial));
    return tone * textureLevel * boost;
  }

  void main() {
    vec3 ray = normalize(rayVector);
    vec3 toHole = center - cameraPosition;
    float distanceToHole = length(toHole);
    vec3 axis = toHole / distanceToHole;
    float facing = dot(ray, axis);
    vec3 viewDir = ray;
    vec3 light = vec3(0.0);
    float shadow = 0.0;
    // Cover the entire six-shadow-radius lens remap at every camera distance.
    float reach = 6.0 * shadowRadius;
    if (facing > distanceToHole * inversesqrt(distanceToHole * distanceToHole + reach * reach)) {
      // Map the ray to the plane through the lens normal to the current sight-line.
      vec3 east = normalize(cross(axis, discNormal));
      vec3 north = cross(east, axis);
      vec3 impact = (ray / facing - axis) * (distanceToHole / shadowRadius);
      vec2 p = vec2(dot(impact, east), dot(impact, north));
      float b = length(p);
      float px = max(0.001, clamp(fwidth(b), 0.0, 0.025));
      shadow = 1.0 - smoothstep(1.0 - px, 1.0 + px, b);
      float deflection = (0.32 / (0.28 + b * b)) * (1.0 - smoothstep(3.0, 6.0, b));
      #if DETAIL >= 1
        deflection += 0.17 * exp(-7.0 * abs(b - 1.09));
      #endif
      viewDir = normalize(ray - impact * (shadowRadius / distanceToHole) * deflection);

      if (b < 3.40) {
        float tilt = dot(axis, discNormal);
        float inclination = clamp(abs(tilt), 0.055, 0.62);
        float nearSide = tilt < 0.0 ? -1.0 : 1.0;
        float across = p.x / max(0.05, b);
        float latitude = nearSide * p.y / max(0.05, b);
        float azimuth = atan(p.y, p.x + 0.00001);
        float boost = 0.82 + 0.33 * across;
        // The far side folds above the shadow. The underside is compressed towards the critical curve.
        float upper = max(0.0, -latitude);
        float lower = max(0.0, latitude);
        float spread = 0.16 + 0.47 * upper + 0.21 * lower;
        float start = 1.03 + 0.09 * upper + 0.025 * across;
        float warpRadius = b + 0.13 * abs(p.x) * abs(p.x);
        float arc = (warpRadius - start) / spread;
        float arcMask = smoothstep(-0.012, 0.08, arc) * (1.0 - smoothstep(0.45, 1.10, arc));
        arcMask *= 0.52 + 0.66 * upper + 0.23 * lower;
        if (arcMask > 0.001) {
          float radial = clamp(arc, 0.0, 1.0);
          light += emission(radial, azimuth, boost) * arcMask * (1.57 - .84 * radial);
        }

        // Flatten the direct annulus by the world-space inclination and hide its far half.
        float shifted = p.y * nearSide - 0.13 * (1.0 - smoothstep(0.1, 2.75, abs(p.x)));
        float directY = shifted / (inclination + 0.10);
        float directR = length(vec2(p.x, directY));
        float dr = clamp((directR - 0.53) / 2.65, 0.0, 1.0);
        float gas = smoothstep(0.47, 0.83, directR) * (1.0 - smoothstep(1.56, 3.18, directR));
        gas *= smoothstep(-0.26, 0.17, directY + b * 0.072);
        gas *= 1.0 - 0.58 * smoothstep(1.07, 2.64, directR);
        if (gas > .001) {
          light += emission(dr, atan(directY, p.x + 0.00001), boost) * gas * (1.91 - .36 * dr);
        }

        float rim = 1.0 - smoothstep(0.007, 0.027 + px, abs(b - 1.016));
        light += vec3(0.88, 0.62, 0.36) * rim * (0.15 + 0.17 * upper) * boost;
        #if DETAIL == 2
          float halo = exp(-pow((b - 1.22) * 2.6, 2.0)) * (1.0 - shadow);
          light += vec3(0.075, 0.021, 0.009) * halo;
        #endif
      }
    }
    vec3 umbra = vec3(0.00008, 0.00006, 0.00009);
    vec3 colour = light + (shadow >= .999 ? umbra : mix(sky(viewDir), umbra, shadow));
    gl_FragColor = vec4(colour, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
