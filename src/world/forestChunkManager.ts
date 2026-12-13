import * as THREE from 'three';

import type { SeedContext, TreePlacement, ForestAssetLibrary } from '@/src/shared/types';
import { createSnowMicroReliefTexture, createTerrainChunkGeometry, updateTerrainChunkGeometry } from '@/src/world/terrainGeometry';
import { CHUNK_DEPTH, generateChunkScatter, TREE_VARIANT_COUNT } from '@/src/world/terrainMath';
