import * as THREE from 'three';

import { AuroraBorealisLayer } from '@/src/atmosphere/auroraBorealis';
import { evaluateDayNightCycle } from '@/src/atmosphere/dayNightCycle';
import { SkyAndStarsLayer } from '@/src/atmosphere/skyAndStars';
import { SnowfallParticles } from '@/src/atmosphere/snowfallParticles';
import { CameraGlideController } from '@/src/engine/cameraGlideController';
import { createWinterRenderer, scheduleAfterSoftwareDraw } from '@/src/engine/webglCapabilities';
import { createSeedContext } from '@/src/math/prng';
import type { CelestialPalette, ForestAssetLibrary, NormalizedPointer, SeedContext } from '@/src/shared/types';
import { ForestChunkManager } from '@/src/world/forestChunkManager';
import { createForestAssetLibrary } from '@/src/world/treeModels';


// Start near midnight-aurora twilight (phase 0.92) so northern lights greet the viewer first
const INITIAL_CYCLE_PHASE = 0.92;
// One full meditative day-night cycle completes every ~125 seconds
const CYCLE_SPEED_PER_SECOND = 1 / 125;


/**
 * Self-contained Three.js scene orchestrator managing procedural terrain/forest chunks,
 * dynamic day-night lighting, aurora borealis, snowfall, and damped camera drift.
 */
export class WinterSceneEngine {
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly isSoftwareGl: boolean;
  private readonly fog: THREE.FogExp2;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly forestAssets: ForestAssetLibrary;
  private readonly chunkManager: ForestChunkManager;
  private readonly skyLayer: SkyAndStarsLayer;
  private readonly auroraLayer: AuroraBorealisLayer;
  private readonly snowfall: SnowfallParticles;
  private readonly cameraController: CameraGlideController;

  private seedContext: SeedContext;
  private elapsedSeconds = 0;
  private lastTimestampMs = 0;
  private rafId = 0;
  private timerId = 0;
  private disposed = false;
  private contextLost = false;

  private readonly handleResizeBound: () => void;
  private readonly handleContextLostBound: ( event: Event ) => void;
  private readonly handleContextRestoredBound: () => void;

  private readonly tickBound = () : void => {
    if ( this.disposed ) return;

    const now = performance.now();
    const deltaSeconds = this.lastTimestampMs > 0 ? ( now - this.lastTimestampMs ) / 1000 : 0.016;
    this.lastTimestampMs = now;

    if ( ! this.contextLost ) {
      this.stepSimulation( Math.min( Math.max( deltaSeconds, 0.001 ), 0.15 ) );
      this.renderer.render( this.scene, this.camera );
    }

    this.scheduleNextFrame();
  };

  private scheduleNextFrame () : void {
    if ( this.disposed ) return;

    if ( this.isSoftwareGl ) scheduleAfterSoftwareDraw( this.renderer, this.tickBound, id => this.timerId = id );
    else this.rafId = requestAnimationFrame( this.tickBound );
  }

  private stepSimulation ( deltaSeconds: number ) : void {
    this.elapsedSeconds += deltaSeconds;

    // 1. Update camera drift & smooth pointer gaze
    this.cameraController.update( this.camera, this.seedContext, deltaSeconds );

    // 2. Stream terrain & forest chunks seamlessly ahead of the camera
    this.chunkManager.update( this.camera.position.z );

    // 3. Evaluate continuous day-night cycle colors and celestial vectors
    const phase = this.getCurrentCyclePhase();
    const palette = evaluateDayNightCycle( phase );
    this.applyAtmosphereAndLighting( palette );

    // 4. Update sky dome, northern lights, and swirling snowfall
    this.skyLayer.update( this.camera.position, palette, this.elapsedSeconds );
    this.auroraLayer.update( this.camera.position, palette, this.elapsedSeconds );
    this.snowfall.update( this.camera.position, palette, this.elapsedSeconds );
  }

  private applyAtmosphereAndLighting ( palette: CelestialPalette ) : void {
    this.fog.color.setRGB( palette.fogColor.r, palette.fogColor.g, palette.fogColor.b );
    this.fog.density = palette.fogDensity;

    // Keep shadow-casting directional light centered over the region just ahead of the camera
    const focusZ = this.camera.position.z - 28, focusX = this.camera.position.x;
    const [ lx, ly, lz ] = palette.keyLightDirection;

    this.keyLight.position.set( focusX + lx * 64, ly * 64 + 12, focusZ + lz * 64 );
    this.keyLight.target.position.set( focusX, 0, focusZ );
    this.keyLight.target.updateMatrixWorld();

    this.keyLight.color.setRGB( palette.keyLightColor.r, palette.keyLightColor.g, palette.keyLightColor.b );
    this.keyLight.intensity = palette.keyLightIntensity;

    this.hemiLight.color.setRGB( palette.hemiSkyColor.r, palette.hemiSkyColor.g, palette.hemiSkyColor.b );
    this.hemiLight.groundColor.setRGB( palette.hemiGroundColor.r, palette.hemiGroundColor.g, palette.hemiGroundColor.b );
    this.hemiLight.intensity = palette.hemiIntensity;
    this.scene.environmentIntensity = palette.environmentIntensity;

    // Subtle aurora bounce rim-light tint on pine snow caps during night hours
    this.rimLight.intensity = 0.16 + palette.auroraStrength * 0.42;
    this.rimLight.position.set( focusX - 20, 26, focusZ - 45 );
  }

  private handleResize () : void {
    if ( this.disposed ) return;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const pixelRatio = this.isSoftwareGl ? 1 : Math.min( window.devicePixelRatio || 1, 2 );

    this.camera.aspect = width / Math.max( 1, height );
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio( pixelRatio );
    this.renderer.setSize( width, height );
    this.skyLayer.setPixelRatio( pixelRatio );
    this.snowfall.setPixelRatio( pixelRatio );
  }

  private handleContextLost ( event: Event ) : void {
    event.preventDefault();
    this.contextLost = true;
  }

  private handleContextRestored () : void {
    this.contextLost = false;
  }

  public constructor ( private readonly container: HTMLElement, initialSeed: string ) {
    this.seedContext = createSeedContext( initialSeed );
    this.scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera( 56, width / height, 0.2, 460 );

    const bundle = createWinterRenderer( container, this.scene );
    this.renderer = bundle.renderer;
    this.isSoftwareGl = bundle.isSoftwareGl;
    container.appendChild( this.renderer.domElement );

    // Atmospheric fog matched continuously to the sky horizon color
    this.fog = new THREE.FogExp2( 0x0b1527, 0.0105 );
    this.scene.fog = this.fog;

    // 3-point outdoor lighting rig (single shadow-casting key + cool hemisphere fill + subtle rim)
    this.keyLight = new THREE.DirectionalLight( 0x8fb2ff, 0.75 );
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 140;
    const shadowBound = 52;
    this.keyLight.shadow.camera.left = -shadowBound;
    this.keyLight.shadow.camera.right = shadowBound;
    this.keyLight.shadow.camera.top = shadowBound;
    this.keyLight.shadow.camera.bottom = -shadowBound;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add( this.keyLight );
    this.scene.add( this.keyLight.target );

    this.hemiLight = new THREE.HemisphereLight( 0x2c4b78, 0x101828, 0.78 );
    this.scene.add( this.hemiLight );

    this.rimLight = new THREE.DirectionalLight( 0x3b8f7e, 0.32 );
    this.rimLight.position.set( -18, 22, -45 );
    this.scene.add( this.rimLight );

    // World and atmospheric layers
    this.forestAssets = createForestAssetLibrary();
    this.chunkManager = new ForestChunkManager( this.scene, this.forestAssets, this.seedContext, bundle.maxAnisotropy );
    this.skyLayer = new SkyAndStarsLayer( this.scene, bundle.pixelRatio );
    this.auroraLayer = new AuroraBorealisLayer( this.scene );
    this.snowfall = new SnowfallParticles( this.scene, bundle.pixelRatio );
    this.cameraController = new CameraGlideController( this.seedContext );

    // Pre-warm GPU shader programs on hardware WebGL
    if ( ! this.isSoftwareGl ) this.renderer.compile( this.scene, this.camera );

    this.handleResizeBound = this.handleResize.bind( this );
    this.handleContextLostBound = this.handleContextLost.bind( this );
    this.handleContextRestoredBound = this.handleContextRestored.bind( this );

    window.addEventListener( 'resize', this.handleResizeBound );
    this.renderer.domElement.addEventListener( 'webglcontextlost', this.handleContextLostBound );
    this.renderer.domElement.addEventListener( 'webglcontextrestored', this.handleContextRestoredBound );

    // Render first frame immediately before scheduling loop
    this.stepSimulation( 0.016 );
    this.renderer.render( this.scene, this.camera );
    this.scheduleNextFrame();
  }

  public setSeed ( nextSeedString: string ) : void {
    const nextSeed = createSeedContext( nextSeedString );
    if ( nextSeed.numericSeed === this.seedContext.numericSeed && nextSeed.rawSeed === this.seedContext.rawSeed ) return;

    this.seedContext = nextSeed;
    this.cameraController.resetToSeed( this.seedContext );
    this.chunkManager.setSeed( this.seedContext, this.cameraController.getTravelZ() );
  }

  public setPointer ( pointer: NormalizedPointer ) : void {
    this.cameraController.setPointer( pointer );
  }

  public getCurrentCyclePhase () : number {
    return ( INITIAL_CYCLE_PHASE + this.elapsedSeconds * CYCLE_SPEED_PER_SECOND ) % 1;
  }

  public dispose () : void {
    this.disposed = true;
    cancelAnimationFrame( this.rafId );
    clearTimeout( this.timerId );

    window.removeEventListener( 'resize', this.handleResizeBound );
    this.renderer.domElement.removeEventListener( 'webglcontextlost', this.handleContextLostBound );
    this.renderer.domElement.removeEventListener( 'webglcontextrestored', this.handleContextRestoredBound );

    this.chunkManager.dispose();
    this.forestAssets.dispose();
    this.skyLayer.dispose();
    this.auroraLayer.dispose();
    this.snowfall.dispose();

    if ( this.scene.environment ) this.scene.environment.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
