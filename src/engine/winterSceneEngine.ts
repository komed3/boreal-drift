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
