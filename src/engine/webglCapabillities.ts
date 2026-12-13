import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import type { RendererBundle } from '@/src/shared/types';


/**
 * Probes the WebGL2 driver string to detect software rasterizers (e.g. SwiftShader, llvmpipe)
 * so rendering cost can be paced without altering scene content or layout.
 */
export function detectSoftwareWebGl () : boolean {
  const probeCanvas = document.createElement( 'canvas' );
  const gl = probeCanvas.getContext( 'webgl2' );
  if ( ! gl ) return true;

  const ext = gl.getExtension( 'WEBGL_debug_renderer_info' );
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String( gl.getParameter( param ) );
  gl.getExtension( 'WEBGL_lose_context' )?.loseContext();

  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test( gpu );
}


/**
 * Initializes the Three.js WebGLRenderer with ACES Filmic tone mapping, sRGB output,
 * calibrated pixel ratio, and a procedural studio environment reflection map.
 */
export function createWinterRenderer ( container: HTMLElement, scene: THREE.Scene ) : RendererBundle {
  const isSoftwareGl = detectSoftwareWebGl();
  const pixelRatio = isSoftwareGl ? 1 : Math.min( window.devicePixelRatio || 1, 2 );
  const renderer = new THREE.WebGLRenderer( { antialias: ! isSoftwareGl, powerPreference: 'high-performance' } );

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio( pixelRatio );
  renderer.setSize( container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight );
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  // Populate procedural PBR environment lighting so snow and bark facets retain depth
  const pmremGenerator = new THREE.PMREMGenerator( renderer );
  const roomEnv = new RoomEnvironment();
  scene.environment = pmremGenerator.fromScene( roomEnv, 0.04 ).texture;
  roomEnv.dispose();
  pmremGenerator.dispose();

  const maxAnisotropy = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
  return { renderer, isSoftwareGl, pixelRatio, maxAnisotropy };
}
