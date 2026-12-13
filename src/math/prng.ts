import type { SeedContext } from '../shared/types';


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
