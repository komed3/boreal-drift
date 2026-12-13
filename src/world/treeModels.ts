import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { createMulberry32 } from '../math/prng';


/**
 * Applies subtle deterministic organic jitter to low-poly cone vertices while keeping
 * the apex centered and bottom perimeter grounded cleanly.
 */
function jitterConiferTier ( geometry: THREE.BufferGeometry, seed: number, radialJitter: number, verticalJitter: number ) : THREE.BufferGeometry {
  const nonIndexed = geometry.toNonIndexed(), pos = nonIndexed.attributes.position as THREE.BufferAttribute;
  const rng = createMulberry32( seed );

  // Quantize vertex positions so shared seam vertices displace identically
  const vertexOffsets = new Map< string, [ number, number, number ] >();

  for ( let i = 0; i < pos.count; i += 1 ) {
    const x = pos.getX( i ), y = pos.getY( i ), z = pos.getZ( i );
    const key = `${ x.toFixed( 3 ) }_${ y.toFixed( 3 ) }_${ z.toFixed( 3 ) }`;
    let offset = vertexOffsets.get( key );

    if ( ! offset ) {
      const radius = Math.sqrt( x * x + z * z );

      if ( radius < 0.02 ) offset = [ 0, 0, 0 ];
      else offset = [ ( rng() - 0.5 ) * radialJitter, ( rng() - 0.5 ) * verticalJitter, ( rng() - 0.5 ) * radialJitter ];

      vertexOffsets.set( key, offset );
    }

    pos.setXYZ( i, x + offset[ 0 ], y + offset[ 1 ], z + offset[ 2 ] );
  }

  nonIndexed.computeVertexNormals();
  return nonIndexed;
}
