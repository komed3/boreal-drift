import { hashGridCell } from './prng';


/** Quintic Hermite interpolation curve for C2-continuous gradient noise transitions. */
const fade = ( t: number ) : number => t * t * t * ( t * ( t * 6 - 15 ) + 10 );

/** Linear interpolation helper between a and b. */
const lerp = ( a: number, b: number, t: number ) : number => a + ( b - a ) * t;
