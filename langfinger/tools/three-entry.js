// What the game uses of three.js. Rebuild (three and esbuild installed anywhere outside the repository):
//   npx esbuild three-entry.js --bundle --minify --format=esm --outfile=langfinger/lib/three.min.js
export { WebGLRenderer, WebGLRenderTarget, Scene, PerspectiveCamera, OrthographicCamera, Mesh, Points, Group, BufferGeometry, BufferAttribute, PlaneGeometry, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, CapsuleGeometry, TorusGeometry, LatheGeometry, ShaderMaterial, CanvasTexture, Vector2, Vector3, Vector4, Color, HalfFloatType, CustomBlending, OneFactor, AddEquation, DoubleSide, NoToneMapping, LinearSRGBColorSpace } from 'three';
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
