import * as THREE from 'three';
import type { SeedContext } from '../shared/types';
import { CHUNK_DEPTH, CHUNK_SEGMENTS_X, CHUNK_SEGMENTS_Z, CHUNK_WIDTH, getTerrainHeight, getTerrainSlope } from './terrainMath';


const _snowColor = new THREE.Color( 0xeef5fc );
const _hollowTint = new THREE.Color( 0xc8daf0 );
const _rockColor = new THREE.Color( 0x5d6a7d );
const _tempColor = new THREE.Color();


/** Generates a tileable grayscale canvas texture for subtle crystalline snow micro-relief. */
export function createSnowMicroReliefTexture ( maxAnisotropy: number ) : THREE.CanvasTexture {
  const size = 128, canvas = document.createElement( 'canvas' );
  canvas.width = size, canvas.height = size;

  const ctx = canvas.getContext( '2d' );

  if ( ctx ) {
    ctx.fillStyle = '#808080';
    ctx.fillRect( 0, 0, size, size );

    // Deterministic fine frost grain
    let seed = 918273;
    const nextRand = (): number => {
      seed = ( seed * 1664525 + 1013904223 ) >>> 0;
      return seed / 4294967296;
    };

    for ( let i = 0; i < 1800; i += 1 ) {
      const x = Math.floor( nextRand() * size );
      const y = Math.floor( nextRand() * size );
      const shade = Math.floor( 100 + nextRand() * 145 );
      ctx.fillStyle = `rgb(${ shade }, ${ shade }, ${ shade })`;
      ctx.fillRect( x, y, 2, 2 );
    }
  }

  const texture = new THREE.CanvasTexture( canvas );
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set( 18, 6 );
  texture.anisotropy = maxAnisotropy;

  return texture;
}


/**
 * Allocates a reusable low-poly terrain BufferGeometry strip with vertex positions,
 * vertex colors, and UVs matching the chunk grid resolution.
 */
export function createTerrainChunkGeometry () : THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry( CHUNK_WIDTH, CHUNK_DEPTH, CHUNK_SEGMENTS_X, CHUNK_SEGMENTS_Z );
  geometry.rotateX( -Math.PI / 2 );

  const vertexCount = geometry.attributes.position.count;
  const colors = new Float32Array( vertexCount * 3 );
  geometry.setAttribute( 'color', new THREE.BufferAttribute( colors, 3 ) );

  return geometry;
}


/**
 * Updates a terrain chunk's vertex elevations, slope-aware snow/granite vertex colors,
 * and faceted normals for a given world-space [zStart, zEnd] band.
 */
export function updateTerrainChunkGeometry(
  geometry: THREE.BufferGeometry,
  seedContext: SeedContext,
  zStart: number,
  zEnd: number,
): void {
  const positions = geometry.attributes.position as THREE.BufferAttribute;
  const colors = geometry.attributes.color as THREE.BufferAttribute;
  const cols = CHUNK_SEGMENTS_X + 1;
  const rows = CHUNK_SEGMENTS_Z + 1;

  const zCenter = ( zStart + zEnd ) * 0.5;

  for ( let iz = 0; iz < rows; iz += 1 ) {
    const tz = iz / CHUNK_SEGMENTS_Z;
    // PlaneGeometry rotated -PI/2 maps local Z from -depth/2 to +depth/2
    const worldZ = zStart + tz * CHUNK_DEPTH;
    const localZ = worldZ - zCenter;

    for ( let ix = 0; ix < cols; ix += 1 ) {
      const tx = ix / CHUNK_SEGMENTS_X;
      const worldX = ( tx - 0.5 ) * CHUNK_WIDTH;
      const index = iz * cols + ix;

      const height = getTerrainHeight( seedContext, worldX, worldZ );
      const slope = getTerrainSlope( seedContext, worldX, worldZ );

      positions.setXYZ( index, worldX, height, localZ );

      // Blend hollow blue-white snow, bright ridge snow, and exposed cliff slate
      const hollowBlend = Math.max( 0, Math.min( 1, ( 1.5 - height ) * 0.12 ) );
      _tempColor.copy( _snowColor ).lerp( _hollowTint, hollowBlend * 0.45 );

      if ( slope > 0.58 ) {
        const rockMix = Math.min( 1, ( slope - 0.58 ) * 1.45 );
        _tempColor.lerp( _rockColor, rockMix * 0.85 );
      }

      colors.setXYZ( index, _tempColor.r, _tempColor.g, _tempColor.b );
    }
  }

  positions.needsUpdate = true;
  colors.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}
