import { hashGridCell } from '@/src/math/prng';


/** Quintic Hermite interpolation curve for C2-continuous gradient noise transitions. */
const fade = ( t: number ) : number => t * t * t * ( t * ( t * 6 - 15 ) + 10 );


/** Linear interpolation helper between a and b. */
const lerp = ( a: number, b: number, t: number ) : number => a + ( b - a ) * t;


/** Computes a deterministic 2D gradient dot product at an integer lattice corner. */
function gradientDot ( seed: number, ix: number, iz: number, dx: number, dz: number ) : number {
  switch ( hashGridCell( seed, ix, iz ) & 7 ) {
    case 0: return dx + dz;
    case 1: return -dx + dz;
    case 2: return dx - dz;
    case 3: return -dx - dz;
    case 4: return dx * 1.41421356;
    case 5: return -dx * 1.41421356;
    case 6: return dz * 1.41421356;

    default: return -dz * 1.41421356;
  }
}


/** Deterministic 2D Perlin-style gradient noise returning values approximately in [-1, 1]. */
export function gradientNoise2D ( seed: number, x: number, z: number ) : number {
  const ix = Math.floor( x ), iz = Math.floor( z ), fx = x - ix, fz = z - iz;
  const u = fade( fx ), v = fade( fz );

  const n00 = gradientDot( seed, ix, iz, fx, fz );
  const n10 = gradientDot( seed, ix + 1, iz, fx - 1, fz );
  const n01 = gradientDot( seed, ix, iz + 1, fx, fz - 1 );
  const n11 = gradientDot( seed, ix + 1, iz + 1, fx - 1, fz - 1 );

  const nx0 = lerp( n00, n10, u );
  const nx1 = lerp( n01, n11, u );

  return lerp( nx0, nx1, v ) * 0.7071;
}


/** Multi-octave Fractal Brownian Motion (FBM) noise for natural rolling snow hills. */
export function fbm2D ( seed: number, x: number, z: number, octaves: number = 4, lacunarity: number = 2.02, gain: number = 0.5 ) : number {
  let amplitude = 0.5, frequency = 1.0, total = 0, normalizer = 0;

  for ( let i = 0; i < octaves; i += 1 ) {
    total += gradientNoise2D( seed + i * 1013, x * frequency, z * frequency ) * amplitude;
    normalizer += amplitude, amplitude *= gain, frequency *= lacunarity;
  }

  return normalizer > 0 ? total / normalizer : 0;
}


/** Ridged multifractal noise used to sculpt distant alpine ridges framing the forest valley. */
export function ridgedNoise2D ( seed: number, x: number, z: number, octaves: number = 3 ) : number {
  let amplitude = 0.5, frequency = 1.0, total = 0, normalizer = 0;

  for ( let i = 0; i < octaves; i += 1 ) {
    const sample = 1 - Math.abs( gradientNoise2D( seed + i * 1997, x * frequency, z * frequency ) );
    total += sample * sample * amplitude, normalizer += amplitude, amplitude *= 0.5, frequency *= 2.1;
  }

  return normalizer > 0 ? total / normalizer : 0;
}
