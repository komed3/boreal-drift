import * as THREE from 'three';
import { createMulberry32 } from '../math/prng';
import type { CelestialPalette } from '../types/winterScene';

const SNOW_BOX_WIDTH = 68;
const SNOW_BOX_HEIGHT = 34;
const SNOW_BOX_DEPTH = 68;
const FLAKE_COUNT = 3200;

const SNOW_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aSeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec3 uCameraPos;
  uniform vec3 uBoxSize;

  varying float vAlpha;

  void main() {
    vec3 halfBox = uBoxSize * 0.5;

    // Continuous downward fall + gentle horizontal wind drift
    float fallSpeed = 1.65 + aSeed * 1.45;
    float swayX = sin( uTime * 0.75 + aSeed * 18.0 ) * 1.6;
    float swayZ = cos( uTime * 0.62 + aSeed * 14.0 ) * 1.3;

    vec3 animatedPos = position;
    animatedPos.y -= uTime * fallSpeed;
    animatedPos.x += swayX + uTime * 0.35;
    animatedPos.z += swayZ;

    // Wrap every snowflake smoothly inside a camera-centered volume so snowfall never ends
    vec3 wrapped = mod( animatedPos - uCameraPos + halfBox, uBoxSize ) - halfBox + uCameraPos;

    vec4 mvPosition = modelViewMatrix * vec4( wrapped, 1.0 );
    float dist = -mvPosition.z;

    // Fade flakes gently near the camera lens and at the outer fog edge
    float nearFade = smoothstep( 1.2, 4.0, dist );
    float farFade = 1.0 - smoothstep( 26.0, 40.0, dist );
    vAlpha = nearFade * farFade * ( 0.65 + aSeed * 0.32 );

    gl_PointSize = clamp( aSize * uPixelRatio * ( 32.0 / max( dist, 1.0 ) ), 2.2, 13.5 );
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SNOW_FRAGMENT_SHADER = `
  uniform vec3 uSnowTint;

  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2( 0.5 );
    float r = length( uv );
    if ( r > 0.5 ) {
      discard;
    }

    // Soft glowing crystalline bokeh disc
    float softFlake = smoothstep( 0.5, 0.08, r );
    gl_FragColor = vec4( uSnowTint, softFlake * vAlpha );
  }
`;
