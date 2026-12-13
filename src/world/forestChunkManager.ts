import * as THREE from 'three';

import type { SeedContext, TreePlacement, ForestAssetLibrary } from '@/src/shared/types';
import { createSnowMicroReliefTexture, createTerrainChunkGeometry, updateTerrainChunkGeometry } from '@/src/world/terrainGeometry';
import { CHUNK_DEPTH, generateChunkScatter, TREE_VARIANT_COUNT } from '@/src/world/terrainMath';


const CHUNK_COUNT = 6;
const MAX_TREES_PER_VARIANT_PER_CHUNK = 160;
const MAX_BOULDERS_PER_CHUNK = 36;

// Pre-allocated scratch math helpers to avoid garbage collection during chunk updates
const _matrix = new THREE.Matrix4();
const _position = new THREE.Vector3();
const _quaternion = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _foliageTintA = new THREE.Color( 0x1b3b30 );
const _foliageTintB = new THREE.Color( 0x2a5244 );
const _foliageTintC = new THREE.Color( 0x1e473f );
const _instanceColor = new THREE.Color();
