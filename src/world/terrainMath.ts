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


/**
 * Computes deterministic terrain elevation at any (worldX, worldZ) coordinate.
 * Combines rolling FBM snowdrifts with flanking valley ridges outside the central glade.
 */
export function getTerrainHeight ( seedContext: SeedContext, worldX: number, worldZ: number ) : number {
  const sx = worldX + seedContext.noiseOffsetX, sz = worldZ + seedContext.noiseOffsetZ;

  // Broad rolling hills across the winter landscape
  const broadHills = fbm2D( seedContext.numericSeed, sx * 0.014, sz * 0.014, 4 ) * 11.5;

  // Subtle medium snowdrift undulations
  const snowDrifts = fbm2D( seedContext.numericSeed + 7919, sx * 0.055, sz * 0.055, 2 ) * 1.95;

  // Elevated valley flanks beyond the gentle central corridor
  const corridorX = getGlideCorridorCenterX( seedContext, worldZ );
  const distFromCenter = Math.abs( worldX - corridorX );
  const flankFactor = Math.max( 0, Math.min( 1, ( distFromCenter - 12 ) / 68 ) );
  const smoothFlank = flankFactor * flankFactor * ( 3 - 2 * flankFactor );
  const ridgeBoost = ridgedNoise2D( seedContext.numericSeed + 3571, sx * 0.012, sz * 0.012, 3 ) * 18.5 * smoothFlank;

  // Keep the immediate glide corridor gently sloped for calm camera motion
  const corridorFlatten = 1 - Math.exp( -( distFromCenter * distFromCenter ) / 180 ) * 0.38;

  return ( broadHills + snowDrifts ) * corridorFlatten + ridgeBoost;
}


/**
 * Estimates the terrain surface slope magnitude in [0, 1+] via finite differences,
 * used to tint steeper ridges with exposed slate rock versus snow-covered slopes.
 */
export function getTerrainSlope ( seedContext: SeedContext, worldX: number, worldZ: number ) : number {
  const eps = 1.25;
  const hL = getTerrainHeight( seedContext, worldX - eps, worldZ );
  const hR = getTerrainHeight( seedContext, worldX + eps, worldZ );
  const hD = getTerrainHeight( seedContext, worldX, worldZ - eps );
  const hU = getTerrainHeight( seedContext, worldX, worldZ + eps );

  const dx = ( hR - hL ) / ( 2 * eps );
  const dz = ( hU - hD ) / ( 2 * eps );
  return Math.sqrt( dx * dx + dz * dz );
}
