import { fbm2D, ridgedNoise2D } from '../math/noise';
import { createMulberry32, hashGridCell } from '../math/prng';
import type { BoulderPlacement, ChunkScatterData, SeedContext, TreePlacement } from '../shared/types';


export const CHUNK_WIDTH = 190;
export const CHUNK_DEPTH = 44;
export const CHUNK_SEGMENTS_X = 48;
export const CHUNK_SEGMENTS_Z = 14;
export const TREE_VARIANT_COUNT = 3;


/**
 * Computes the gentle meandering centerline X coordinate of the camera glide corridor
 * as a function of world Z so the forest path curves organically without dead-ending.
 */
export function getGlideCorridorCenterX ( seedContext: SeedContext, worldZ: number ) : number {
  const sample = worldZ * 0.0085 + seedContext.noiseOffsetZ * 0.05;
  return Math.sin( sample ) * 11.5 + Math.cos( sample * 0.47 + 1.3 ) * 5.5;
}
