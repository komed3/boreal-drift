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
