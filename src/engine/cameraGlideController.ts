import * as THREE from 'three';

import type { NormalizedPointer, SeedContext } from '@/src/shared/types';
import { getGlideCorridorCenterX, getTerrainHeight } from '@/src/world/terrainMath';


const FORWARD_GLIDE_SPEED = 2.65;
const CAMERA_EYE_HEIGHT = 3.55;
const BASE_PITCH_RADIANS = 0.085;
const MAX_YAW_RADIANS = 0.44;
const MAX_PITCH_OFFSET_RADIANS = 0.24;

// Reusable scratch vector to keep per-frame updates allocation-free
const _lookTarget = new THREE.Vector3();
