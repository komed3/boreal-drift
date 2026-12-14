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
