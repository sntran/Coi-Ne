// The client kit of the engine: the colour pass.
//
// The last step of each frame: a soft colour grade over the whole picture.
// The scene is drawn into a picture first. Then this pass maps the light of
// the picture to the screen (the tone mapping of the renderer), and it adds a
// little colour and contrast, warm light and cool shade, a soft vignette and
// a dither. Thus the scene reads as one painted picture and not as a flat
// render.
//
//   const grade = makeGrade(renderer, { saturation: 1.12, vignette: 0.2 }, { samples: 4 });
//   grade.render(scene, camera);          // each frame
//   grade.setSize();                      // after the size of the renderer changes
//
// The values of the grade (each has a default):
//
//   saturation       1 is no change. More than 1 gives more colour.
//   contrast         1 is no change.
//   warmHighlights   The colour that the light parts are multiplied by.
//   coolShadows      The colour that the dark parts are multiplied by.
//   vignette         How dark the corners are: 0 is no vignette.
//   dither           false stops the dither. The dither prevents bands in a sky.
//   saturationKnee   With saturationLimit: no pixel has a saturation above the
//   saturationLimit  limit. Above the knee, the saturation goes softly to the
//                    limit, with the same hue and value. No limit by default.
//
// The options:
//
//   samples   The samples of the picture for smooth edges (4 by default; 0 on a slow device).
//   stencil   true when the scene uses the stencil buffer.
//
// `grade.uniforms.night.value` (0 to 1) removes a part of the added colour, for a night scene.
// `grade.target` is the picture. A game that draws the scene in more than one step draws into
// `grade.target` and then calls `grade.pass()`.

import * as THREE from "./three/three.module.js";

export function makeGrade(renderer, grade = {}, options = {}) {
  const size = new THREE.Vector2();
  renderer.getDrawingBufferSize(size);
  const target = new THREE.WebGLRenderTarget(size.x, size.y, {
    type: THREE.HalfFloatType,
    samples: options.samples ?? 4,
    depthBuffer: true,
    stencilBuffer: options.stencil ?? false,
  });
  const limited = grade.saturationKnee != null && grade.saturationLimit != null;
  const uniforms = {
    picture: { value: target.texture },
    saturation: { value: grade.saturation ?? 1.12 },
    contrast: { value: grade.contrast ?? 1.06 },
    warm: { value: new THREE.Color(grade.warmHighlights ?? "#fff1de") },
    cool: { value: new THREE.Color(grade.coolShadows ?? "#dde8f2") },
    vignette: { value: grade.vignette ?? 0.22 },
    dither: { value: grade.dither === false ? 0 : 1 },
    // A knee above 1 is no limit: the saturation of a pixel is 1 at most.
    knee: { value: limited ? grade.saturationKnee : 2 },
    limit: { value: limited ? grade.saturationLimit : 3 },
    night: { value: 0 },
  };
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: true,
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform sampler2D picture; uniform float saturation, contrast, vignette, dither, knee, limit, night; uniform vec3 warm, cool; varying vec2 vUv;
        void main() {
          gl_FragColor = texture2D(picture, vUv);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          vec3 c = gl_FragColor.rgb;
          float l = dot(c, vec3(0.299, 0.587, 0.114));
          c = mix(vec3(l), c, mix(saturation, 1.0, night * 0.6));
          c = (c - 0.5) * contrast + 0.5;
          c *= mix(cool, warm, smoothstep(0.15, 0.85, l));
          vec2 q = vUv - 0.5;
          c *= 1.0 - vignette * smoothstep(0.25, 0.85, length(q * vec2(1.15, 1.0)));
          // The limit of the saturation. Above the knee, the saturation goes softly to the
          // limit, with the same hue and value.
          c = clamp(c, 0.0, 1.0);
          float most = max(c.r, max(c.g, c.b));
          float s = most > 0.0 ? (most - min(c.r, min(c.g, c.b))) / most : 0.0;
          if (s > knee) {
            float t = knee + (limit - knee) * (1.0 - exp(-(s - knee) / (limit - knee)));
            c = most - (most - c) * (t / s);
          }
          // The dither: no bands in the sky and in the water.
          c += dither * (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
        }`,
    }),
  );
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    target,
    uniforms,
    render(world, view) {
      renderer.setRenderTarget(target);
      renderer.render(world, view);
      this.pass();
    },
    // Only the tone and the grade, from the picture that is in the target now.
    pass() {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    setSize() {
      renderer.getDrawingBufferSize(size);
      if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
    },
  };
}
