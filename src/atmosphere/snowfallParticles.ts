import * as THREE from 'three';

import { createMulberry32 } from '@/src/math/prng';
import type { CelestialPalette } from '@/src/shared/types';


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

  void main () {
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

  void main () {
    vec2 uv = gl_PointCoord - vec2( 0.5 );
    float r = length( uv );
    if ( r > 0.5 ) discard;

    // Soft glowing crystalline bokeh disc
    float softFlake = smoothstep( 0.5, 0.08, r );
    gl_FragColor = vec4( uSnowTint, softFlake * vAlpha );
  }
`;


/**
 * Renders thousands of softly swaying, camera-wrapped snowflakes in a custom GLSL shader
 * tinted dynamically by the ambient day-night sky illumination.
 */
export class SnowfallParticles {
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly points: THREE.Points;

  private buildFlakeGeometry () : THREE.BufferGeometry {
    const rng = createMulberry32( 73915 );
    const positions = new Float32Array( FLAKE_COUNT * 3 );
    const sizes = new Float32Array( FLAKE_COUNT );
    const seeds = new Float32Array( FLAKE_COUNT );

    for ( let i = 0; i < FLAKE_COUNT; i += 1 ) {
      positions[ i * 3 ] = ( rng() - 0.5 ) * SNOW_BOX_WIDTH;
      positions[ i * 3 + 1 ] = ( rng() - 0.5 ) * SNOW_BOX_HEIGHT;
      positions[ i * 3 + 2 ] = ( rng() - 0.5 ) * SNOW_BOX_DEPTH;

      sizes[ i ] = 2.4 + rng() * 3.6;
      seeds[ i ] = rng();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute( 'position', new THREE.BufferAttribute( positions, 3 ) );
    geometry.setAttribute( 'aSize', new THREE.BufferAttribute( sizes, 1 ) );
    geometry.setAttribute( 'aSeed', new THREE.BufferAttribute( seeds, 1 ) );

    return geometry;
  }

  public constructor ( scene: THREE.Scene, pixelRatio: number ) {
    this.geometry = this.buildFlakeGeometry();

    this.material = new THREE.ShaderMaterial( {
      transparent: true, depthWrite: false, blending: THREE.NormalBlending, fog: false,
      vertexShader: SNOW_VERTEX_SHADER, fragmentShader: SNOW_FRAGMENT_SHADER, uniforms: {
        uTime: { value: 0 }, uPixelRatio: { value: pixelRatio }, uCameraPos: { value: new THREE.Vector3() },
        uBoxSize: { value: new THREE.Vector3( SNOW_BOX_WIDTH, SNOW_BOX_HEIGHT, SNOW_BOX_DEPTH ) },
        uSnowTint: { value: new THREE.Color( 0xe8f2ff ) }
      }
    } );

    this.points = new THREE.Points( this.geometry, this.material );
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
    scene.add( this.points );
  }

  public update ( cameraPosition: THREE.Vector3, palette: CelestialPalette, elapsedSeconds: number ) : void {
    this.material.uniforms.uTime.value = elapsedSeconds;
    this.material.uniforms.uCameraPos.value.copy( cameraPosition );

    // Modulate snowflake brightness smoothly with ambient daylight vs starlight
    const b = palette.snowBrightness;
    this.material.uniforms.uSnowTint.value.setRGB( 0.62 + 0.36 * b, 0.72 + 0.26 * b, 0.86 + 0.14 * b );
  }

  public setPixelRatio ( pixelRatio: number ) : void {
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }

  public dispose () : void {
    this.geometry.dispose();
    this.material.dispose();
    this.points.removeFromParent();
  }
}
