import * as THREE from 'three';
import type { SeedContext } from '../shared/types';
import { CHUNK_DEPTH, CHUNK_SEGMENTS_X, CHUNK_SEGMENTS_Z, CHUNK_WIDTH, getTerrainHeight, getTerrainSlope } from './terrainMath';
