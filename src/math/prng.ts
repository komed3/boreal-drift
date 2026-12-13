import type { SeedContext } from '@/src/shared/types';


/** Computes a deterministic 32-bit unsigned FNV-1a hash from an arbitrary seed string. */
export function hashSeedString ( seed: string ) : number {
  const normalized = seed.trim() || 'boreal-01';
  let hash = 2166136261;

  for ( let i = 0; i < normalized.length; i += 1 ) {
    hash ^= normalized.charCodeAt( i );
    hash = Math.imul( hash, 16777619 );
  }

  return hash >>> 0;
}


/**
 * Generates a deterministic 32-bit hash from integer grid coordinates and a base seed.
 * Useful for reproducible per-cell tree and boulder placement regardless of streaming order.
 */
export function hashGridCell ( seed: number, cellX: number, cellZ: number ) : number {
  let h = ( seed ^ Math.imul( cellX | 0, 374761393 ) ^ Math.imul( cellZ | 0, 668265263 ) ) >>> 0;
  h = Math.imul( h ^ ( h >>> 13 ), 1274126177 ) >>> 0;

  return ( h ^ ( h >>> 16 ) ) >>> 0;
}


/**
 * Creates a fast, deterministic Mulberry32 pseudo-random number generator
 * returning values in the half-open interval [0, 1).
 */
export function createMulberry32 ( initialSeed: number ) : () => number {
  let state = initialSeed >>> 0;

  return (): number => {
    state = ( state + 0x6d2b79f5 ) >>> 0;
    let t = Math.imul( state ^ ( state >>> 15 ), 1 | state );
    t = ( t + Math.imul( t ^ ( t >>> 7 ), 61 | t ) ) ^ t;

    return ( ( t ^ ( t >>> 14 ) ) >>> 0 ) / 4294967296;
  };
}


/** Derives deterministic noise domain offsets from a human-readable seed string. */
export function createSeedContext ( rawSeed: string ) : SeedContext {
  const numericSeed = hashSeedString( rawSeed );
  const rng = createMulberry32( numericSeed );

  return {
    rawSeed: rawSeed.trim() || 'boreal-01',
    numericSeed,
    noiseOffsetX: ( rng() - 0.5 ) * 2000,
    noiseOffsetZ: ( rng() - 0.5 ) * 2000
  };
}


/** Produces a short, memorable alphanumeric winter seed code. */
export function generateRandomSeedString () : string {
  const prefixes = [ 'frost', 'boreal', 'taiga', 'polar', 'pine', 'glacier', 'drift', 'aurora' ];
  const prefix = prefixes[ Math.floor( Math.random() * prefixes.length ) ] ?? 'boreal';
  const suffix = Math.floor( 100 + Math.random() * 900 );

  return `${ prefix }-${ suffix }`;
}
