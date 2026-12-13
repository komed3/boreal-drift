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


/**
 * Deterministically scatters dense low-poly pine trees and occasional snow-dusted boulders
 * across a terrain chunk [zStart, zEnd], keeping a clear navigable glade around the camera path.
 */
export function generateChunkScatter ( seedContext: SeedContext, chunkIndexZ: number, zStart: number, zEnd: number ) : ChunkScatterData {
  const trees: TreePlacement[] = [], boulders: BoulderPlacement[] = [];

  const cellSize = 4.6, halfWidth = CHUNK_WIDTH * 0.48;
  const minCellX = Math.floor( -halfWidth / cellSize );
  const maxCellX = Math.floor( halfWidth / cellSize );
  const minCellZ = Math.floor( zStart / cellSize );
  const maxCellZ = Math.floor( zEnd / cellSize );

  for ( let cz = minCellZ; cz < maxCellZ; cz += 1 ) {
    for ( let cx = minCellX; cx <= maxCellX; cx += 1 ) {
      const cellHash = hashGridCell( seedContext.numericSeed + chunkIndexZ * 0, cx, cz );
      const rng = createMulberry32( cellHash );

      const jitterX = ( rng() - 0.5 ) * cellSize * 0.85;
      const jitterZ = ( rng() - 0.5 ) * cellSize * 0.85;
      const worldX = ( cx + 0.5 ) * cellSize + jitterX;
      const worldZ = ( cz + 0.5 ) * cellSize + jitterZ;

      if ( worldZ < zStart || worldZ >= zEnd ) {
        continue;
      }

      // Preserve a natural open clearing along the glide corridor so trees frame the view
      // instead of clipping directly through the camera lens
      const corridorCenter = getGlideCorridorCenterX( seedContext, worldZ );
      const distFromCorridor = Math.abs( worldX - corridorCenter );
      if ( distFromCorridor < 3.9 ) {
        continue;
      }

      // Slightly higher density along mid-flanks, tapered at very steep cliffs
      const slope = getTerrainSlope( seedContext, worldX, worldZ );
      const densityRoll = rng();
      const edgeFade = distFromCorridor > 6.5 ? 0.62 : 0.38;
      const spawnThreshold = slope > 0.85 ? 0.14 : edgeFade;

      if ( densityRoll < spawnThreshold ) {
        const y = getTerrainHeight( seedContext, worldX, worldZ );
        const heightBias = distFromCorridor > 18 ? 1.15 : 0.92;
        const scale = ( 0.78 + rng() * 0.68 ) * heightBias;

        trees.push( {
          x: worldX,
          y: y - 0.18, // Ground slightly into the snowpack so trunks never float on slopes
          z: worldZ,
          scale,
          rotationY: rng() * Math.PI * 2,
          leanX: ( rng() - 0.5 ) * 0.07,
          leanZ: ( rng() - 0.5 ) * 0.07,
          variantIndex: Math.floor( rng() * TREE_VARIANT_COUNT ),
          tintFactor: rng(),
        } );
      } else if ( densityRoll > 0.965 && distFromCorridor > 5.8 ) {
        const y = getTerrainHeight( seedContext, worldX, worldZ );
        const baseScale = 0.65 + rng() * 1.15;

        boulders.push( {
          x: worldX,
          y: y - 0.15,
          z: worldZ,
          scaleX: baseScale * ( 0.9 + rng() * 0.5 ),
          scaleY: baseScale * ( 0.55 + rng() * 0.35 ),
          scaleZ: baseScale * ( 0.9 + rng() * 0.5 ),
          rotationY: rng() * Math.PI * 2,
          rotationZ: ( rng() - 0.5 ) * 0.35,
        } );
      }
    }
  }

  return { trees, boulders };
}
