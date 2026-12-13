import * as THREE from 'three';

import { createMulberry32 } from '@/src/math/prng';
import type { CelestialPalette } from '@/src/shared/types';


const SKY_VERTEX_SHADER = `
  varying vec3 vWorldDir;

  void main () {
    vWorldDir = normalize( position );
    gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
  }
`;
