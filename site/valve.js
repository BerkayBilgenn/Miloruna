import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';

// Render only the mechanism. The panorama and the pipe are in the same
// drawing coordinates, independent of CSS cropping or screen density.
export async function createValve(image) {
  const { scene } = await new GLTFLoader().loadAsync(new URL('./art/valve.glb', import.meta.url).href);
  const wheel = scene.getObjectByName('Handwheel');
  const camera = new THREE.OrthographicCamera(-1.08, 1.08, 1.08, -1.08, 0.1, 15);
  camera.position.set(-1.35, 4.45, 6.2);
  camera.lookAt(0, 0, 0);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: false,
  });
  if (!context) return;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setSize(384, 384, false);
  const metal = new THREE.Texture(image);
  metal.colorSpace = THREE.SRGBColorSpace;
  metal.needsUpdate = true;
  scene.traverse((node) => {
    if (!node.isMesh) return;
    // Use the grain and iron deposits of the actual wall to weather the casting.
    const mat = node.material;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.patina = { value: metal };
      shader.vertexShader =
        'varying vec3 localPoint;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n localPoint = position;',
        );
      shader.fragmentShader =
        'uniform sampler2D patina; varying vec3 localPoint;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float pits = texture2D(patina, vec2(.82,.2) + .13 * localPoint.xz).r;
          diffuseColor.rgb *= .54 + 1.7 * pits;
        `,
        );
    };
  });
  function light(color, power, x, y, z) {
    const lamp = new THREE.DirectionalLight(color, power);
    lamp.position.set(x, y, z);
    scene.add(lamp);
    return lamp;
  }
  scene.add(new THREE.HemisphereLight(0xffe4b3, 0x6d5731, 1.6));
  light(0xffe3ad, 4.3, 2, 4, 3);
  light(0xa7c2a7, 2.3, -2, 0.8, 1.8);
  light(0xffaf56, 3.6, 1, 2, -3);
  const reflection = light(0xffae56, 1, 0.9, -0.8, 2);
  let last = '';
  canvas.addEventListener('webglcontextrestored', () => {
    last = '';
  });
  return (angle, illumination) => {
    if (context.isContextLost()) return;
    const key = angle.toFixed(3) + ':' + illumination.toFixed(2);
    if (key !== last) {
      wheel.rotation.y = -angle;
      reflection.intensity = 1.5 + illumination * 9;
      renderer.render(scene, camera);
      last = key;
    }
    return canvas;
  };
}
