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

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uZenithColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uCelestialDir;
  uniform vec3 uCelestialGlowColor;
  uniform float uStarStrength;

  varying vec3 vWorldDir;

  void main () {
    vec3 dir = normalize( vWorldDir );
    float h = clamp( dir.y, 0.0, 1.0 );

    // Smooth vertical sky gradient with subtle horizon haze band
    float horizonCurve = pow( 1.0 - h, 2.6 );
    vec3 skyColor = mix( uZenithColor, uHorizonColor, horizonCurve );

    // Soft atmospheric halo around the active sun or moon disc
    float sunDot = max( dot( dir, normalize( uCelestialDir ) ), 0.0 );
    float broadHalo = pow( sunDot, 6.0 ) * 0.24;
    float tightDisc = smoothstep( 0.9965, 0.9992, sunDot ) * 0.85;
    float lunarDim = mix( 1.0, 0.48, uStarStrength );
    skyColor += uCelestialGlowColor * ( broadHalo + tightDisc ) * lunarDim;

    gl_FragColor = vec4( skyColor, 1.0 );
  }
`;

const STAR_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aPhase;

  uniform float uTime;
  uniform float uStarStrength;
  uniform float uPixelRatio;

  varying float vAlpha;

  void main () {
    vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
    float twinkle = 0.72 + 0.28 * sin( uTime * 1.45 + aPhase );
    vAlpha = uStarStrength * twinkle;

    gl_PointSize = aSize * uPixelRatio;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = `
  varying float vAlpha;

  void main () {
    vec2 centered = gl_PointCoord - vec2( 0.5 );
    float dist = length( centered );
    if ( dist > 0.5 ) discard;

    float radial = smoothstep( 0.5, 0.05, dist );
    gl_FragColor = vec4( 0.88, 0.94, 1.0, radial * vAlpha );
  }
`;


/**
 * Renders the atmospheric gradient sky dome with celestial halo and a twinkling polar starfield
 * that stays centered on the gliding camera.
 */
export class SkyAndStarsLayer {
  private readonly rootGroup = new THREE.Group();
  private readonly skyGeometry: THREE.SphereGeometry;
  private readonly skyMaterial: THREE.ShaderMaterial;
  private readonly starGeometry: THREE.BufferGeometry;
  private readonly starMaterial: THREE.ShaderMaterial;

  private buildStarGeometry ( count: number ) : THREE.BufferGeometry {
    const rng = createMulberry32( 48271 );
    const positions = new Float32Array( count * 3 ), sizes = new Float32Array( count );
    const phases = new Float32Array( count ), radius = 340;

    for ( let i = 0; i < count; i += 1 ) {
      const theta = rng() * Math.PI * 2;
      // Bias stars above the horizon (y >= 0.08)
      const sinPhi = 0.08 + rng() * 0.92;
      const cosPhi = Math.sqrt( Math.max( 0, 1 - sinPhi * sinPhi ) );

      positions[ i * 3 ] = Math.cos( theta ) * cosPhi * radius;
      positions[ i * 3 + 1 ] = sinPhi * radius;
      positions[ i * 3 + 2 ] = Math.sin( theta ) * cosPhi * radius;

      sizes[ i ] = 1.4 + Math.pow( rng(), 2.2 ) * 2.8;
      phases[ i ] = rng() * Math.PI * 2;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute( 'position', new THREE.BufferAttribute( positions, 3 ) );
    geometry.setAttribute( 'aSize', new THREE.BufferAttribute( sizes, 1 ) );
    geometry.setAttribute( 'aPhase', new THREE.BufferAttribute( phases, 1 ) );

    return geometry;
  }
}
