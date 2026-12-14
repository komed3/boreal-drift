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

  public constructor ( scene: THREE.Scene, pixelRatio: number ) {
    this.skyGeometry = new THREE.SphereGeometry( 380, 32, 20 );
    this.skyMaterial = new THREE.ShaderMaterial( {
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: SKY_VERTEX_SHADER, fragmentShader: SKY_FRAGMENT_SHADER,
      uniforms: {
        uZenithColor: { value: new THREE.Color( 0x050d20 ) },
        uHorizonColor: { value: new THREE.Color( 0x12223d ) },
        uCelestialDir: { value: new THREE.Vector3( 0.2, 0.4, -0.8 ) },
        uCelestialGlowColor: { value: new THREE.Color( 0x9fc4ff ) },
        uStarStrength: { value: 1.0 }
      }
    } );

    const skyMesh = new THREE.Mesh( this.skyGeometry, this.skyMaterial );
    skyMesh.renderOrder = -2;
    this.rootGroup.add( skyMesh );

    this.starGeometry = this.buildStarGeometry( 650 );
    this.starMaterial = new THREE.ShaderMaterial( {
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { uTime: { value: 0 }, uStarStrength: { value: 1.0 }, uPixelRatio: { value: pixelRatio } },
      vertexShader: STAR_VERTEX_SHADER, fragmentShader: STAR_FRAGMENT_SHADER
    } );

    const starPoints = new THREE.Points( this.starGeometry, this.starMaterial );
    starPoints.renderOrder = -1;
    starPoints.frustumCulled = false;
    this.rootGroup.add( starPoints );

    scene.add( this.rootGroup );
  }

  public update ( cameraPosition: THREE.Vector3, palette: CelestialPalette, elapsedSeconds: number ) : void {
    const { skyZenithColor, skyHorizonColor, keyLightDirection, celestialGlowColor, starStrength } = palette;
    this.rootGroup.position.copy( cameraPosition );

    this.skyMaterial.uniforms.uZenithColor.value.setRGB( skyZenithColor.r, skyZenithColor.g, skyZenithColor.b );
    this.skyMaterial.uniforms.uHorizonColor.value.setRGB( skyHorizonColor.r, skyHorizonColor.g, skyHorizonColor.b );
    this.skyMaterial.uniforms.uCelestialDir.value.set( keyLightDirection[ 0 ], keyLightDirection[ 1 ], keyLightDirection[ 2 ] );
    this.skyMaterial.uniforms.uCelestialGlowColor.value.setRGB( celestialGlowColor.r, celestialGlowColor.g, celestialGlowColor.b );
    this.skyMaterial.uniforms.uStarStrength.value = starStrength;

    this.starMaterial.uniforms.uTime.value = elapsedSeconds;
    this.starMaterial.uniforms.uStarStrength.value = starStrength;
  }

  public setPixelRatio ( pixelRatio: number ) : void {
    this.starMaterial.uniforms.uPixelRatio.value = pixelRatio;
  }

  public dispose () : void {
    this.skyGeometry.dispose();
    this.skyMaterial.dispose();
    this.starGeometry.dispose();
    this.starMaterial.dispose();
    this.rootGroup.removeFromParent();
  }
}
