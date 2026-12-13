import * as THREE from 'three';

import type { CelestialPalette, RibbonEntry } from '@/src/shared/types';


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


const AURORA_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uAuroraStrength;
  uniform float uRibbonOffset;
  uniform float uHueShift;

  varying vec2 vUv;

  float hash12 ( vec2 p ) {
    vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
    p3 += dot( p3, p3.yzx + 33.33 );
    return fract( ( p3.x + p3.y ) * p3.z );
  }

  float valueNoise ( vec2 p ) {
    vec2 i = floor( p );
    vec2 f = fract( p );
    vec2 u = f * f * ( 3.0 - 2.0 * f );

    float a = hash12( i );
    float b = hash12( i + vec2( 1.0, 0.0 ) );
    float c = hash12( i + vec2( 0.0, 1.0 ) );
    float d = hash12( i + vec2( 1.0, 1.0 ) );

    return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y );
  }

  float fbm ( vec2 p ) {
    float v = 0.0;
    float amp = 0.5;

    for ( int i = 0; i < 4; i += 1 ) {
      v += amp * valueNoise( p );
      p = p * 2.05 + vec2( 13.7, 7.3 );
      amp *= 0.5;
    }

    return v;
  }

  void main () {
    if ( uAuroraStrength <= 0.005 ) discard;

    // Vertical magnetic striations and slow curtain drift
    vec2 streakCoord = vec2( vUv.x * 11.0 + uTime * 0.045 + uRibbonOffset, vUv.y * 1.6 - uTime * 0.03 );
    float streaks = fbm( streakCoord );
    float fineRays = fbm( vec2( vUv.x * 28.0 - uTime * 0.06, vUv.y * 0.9 ) );
    float intensity = smoothstep( 0.28, 0.84, streaks * 0.72 + fineRays * 0.42 );

    // Fade gently at both horizontal ends and soften top/bottom curtain edges
    float horizontalFade = smoothstep( 0.0, 0.18, vUv.x ) * smoothstep( 1.0, 0.82, vUv.x );
    float bottomEdge = smoothstep( 0.0, 0.16, vUv.y );
    float topFade = pow( 1.0 - vUv.y, 1.55 );

    // Authentic polar oxygen-green base transitioning into teal and high-altitude violet
    vec3 emerald = vec3( 0.16, 0.92, 0.58 );
    vec3 arcticCyan = vec3( 0.18, 0.78, 0.88 );
    vec3 highViolet = vec3( 0.56, 0.24, 0.86 );

    vec3 baseBand = mix( emerald, arcticCyan, smoothstep( 0.15, 0.55, vUv.y + uHueShift * 0.2 ) );
    vec3 finalColor = mix( baseBand, highViolet, smoothstep( 0.45, 0.96, vUv.y ) );

    float alpha = intensity * horizontalFade * bottomEdge * topFade * uAuroraStrength * 0.72;
    gl_FragColor = vec4( finalColor * ( 0.9 + fineRays * 0.5 ), alpha );
  }
`;


/**
 * Generates layered undulating Aurora Borealis sky curtains above the northern horizon
 * using additive procedural FBM shader ribbons modulated by night phase.
 */
export class AuroraBorealisLayer {
  private readonly rootGroup = new THREE.Group();
  private readonly sharedGeometry: THREE.PlaneGeometry;
  private readonly ribbons: RibbonEntry[] = [];

  constructor( scene: THREE.Scene ) {
    this.sharedGeometry = new THREE.PlaneGeometry( 320, 74, 84, 16 );

    const configs = [
      { offset: new THREE.Vector3( -18, 66, -190 ), rotY: 0.16, ribbonOffset: 0.0, hueShift: 0.0 },
      { offset: new THREE.Vector3( 24, 78, -225 ), rotY: -0.18, ribbonOffset: 2.35, hueShift: 0.4 },
      { offset: new THREE.Vector3( -6, 92, -255 ), rotY: 0.06, ribbonOffset: 4.9, hueShift: 0.8 },
    ];

    for ( const cfg of configs ) {
      const material = new THREE.ShaderMaterial( {
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        uniforms: {
          uTime: { value: 0 },
          uAuroraStrength: { value: 1.0 },
          uRibbonOffset: { value: cfg.ribbonOffset },
          uHueShift: { value: cfg.hueShift },
        },
        vertexShader: AURORA_VERTEX_SHADER,
        fragmentShader: AURORA_FRAGMENT_SHADER,
      } );

      const mesh = new THREE.Mesh( this.sharedGeometry, material );
      mesh.position.copy( cfg.offset );
      mesh.rotation.y = cfg.rotY;
      mesh.rotation.x = 0.12;
      mesh.renderOrder = 0;
      mesh.frustumCulled = false;

      this.rootGroup.add( mesh );
      this.ribbons.push( { mesh, material, baseOffset: cfg.offset } );
    }

    scene.add( this.rootGroup );
  }

  public update(
    cameraPosition: THREE.Vector3,
    palette: CelestialPalette,
    elapsedSeconds: number,
  ): void {
    // Keep the northern lights anchored in the sky relative to the viewer's X/Z drift
    this.rootGroup.position.set( cameraPosition.x, cameraPosition.y * 0.25, cameraPosition.z );
    this.rootGroup.visible = palette.auroraStrength > 0.005;

    for ( const ribbon of this.ribbons ) {
      ribbon.material.uniforms.uTime.value = elapsedSeconds;
      ribbon.material.uniforms.uAuroraStrength.value = palette.auroraStrength;
    }
  }

  public dispose(): void {
    for ( const ribbon of this.ribbons ) {
      ribbon.material.dispose();
    }
    this.sharedGeometry.dispose();
    this.rootGroup.removeFromParent();
  }
}
