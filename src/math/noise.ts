import { hashGridCell } from './prng';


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
