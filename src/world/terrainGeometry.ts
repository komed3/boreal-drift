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
