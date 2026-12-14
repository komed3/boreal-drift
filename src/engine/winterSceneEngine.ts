import * as THREE from 'three';

import { AuroraBorealisLayer } from '@/src/atmosphere/auroraBorealis';
import { evaluateDayNightCycle } from '@/src/atmosphere/dayNightCycle';
import { SkyAndStarsLayer } from '@/src/atmosphere/skyAndStars';
import { SnowfallParticles } from '@/src/atmosphere/snowfallParticles';
import { createSeedContext } from '@/src/math/prng';
import type { CelestialPalette, NormalizedPointer, SeedContext, ForestAssetLibrary } from '@/src/shared/types';
import { ForestChunkManager } from '@/src/world/forestChunkManager';
import { createForestAssetLibrary } from '@/src/world/treeModels';
import { CameraGlideController } from '@/src/engine/cameraGlideController';
import { createWinterRenderer, scheduleAfterSoftwareDraw } from '@/src/engine/webglCapabilities';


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
}
