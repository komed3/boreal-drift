import { fbm2D, ridgedNoise2D } from '../math/noise';
import { createMulberry32, hashGridCell } from '../math/prng';
import type { BoulderPlacement, ChunkScatterData, SeedContext, TreePlacement } from '../shared/types';


export const CHUNK_WIDTH = 190;
export const CHUNK_DEPTH = 44;
export const CHUNK_SEGMENTS_X = 48;
export const CHUNK_SEGMENTS_Z = 14;
export const TREE_VARIANT_COUNT = 3;
