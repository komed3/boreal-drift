import * as THREE from 'three';

import type { CelestialPalette } from '@/src/shared/types';


const AURORA_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uRibbonOffset;

  varying vec2 vUv;

  void main () {
    vUv = uv;
    vec3 pos = position;

    // Slow lateral undulation along the curtain width so ribbons breathe organically
    float waveA = sin( uv.x * 9.0 + uTime * 0.24 + uRibbonOffset ) * 7.5;
    float waveB = cos( uv.x * 16.0 - uTime * 0.18 + uRibbonOffset * 1.7 ) * 4.2;
    pos.z += waveA + waveB;
    pos.y += sin( uv.x * 6.0 + uTime * 0.14 ) * 2.8 * uv.y;

    gl_Position = projectionMatrix * modelViewMatrix * vec4( pos, 1.0 );
  }
`;
