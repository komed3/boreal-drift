import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { createMulberry32 } from '@/src/math/prng';
import { ForestAssetLibrary, TreeVariantGeometries } from '@/src/shared/types';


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


/**
 * Builds a single multi-part conifer variant consisting of a tapered trunk with root flare,
 * three asymmetric low-poly needle bough tiers, and sculpted snow mantles on top.
 */
function buildConiferVariant ( variantSeed: number, heightFactor: number, widthFactor: number ) : TreeVariantGeometries {
  // 1. Primary trunk with slight taper and root flare
  const trunkLower = new THREE.CylinderGeometry( 0.19 * widthFactor, 0.34 * widthFactor, 1.55 * heightFactor, 6 );
  trunkLower.translate( 0, 0.775 * heightFactor, 0 );

  const trunkUpper = new THREE.CylinderGeometry( 0.08 * widthFactor, 0.19 * widthFactor, 2.2 * heightFactor, 6 );
  trunkUpper.translate( 0, 2.5 * heightFactor, 0 );

  const trunk = mergeGeometries( [ trunkLower.toNonIndexed(), trunkUpper.toNonIndexed() ] );
  trunkLower.dispose(), trunkUpper.dispose();

  // 2. Three layered needle bough tiers (secondary silhouette + crown)
  const foliageParts: THREE.BufferGeometry[] = [], snowParts: THREE.BufferGeometry[] = [];
  const tiers = [
    { y: 1.45, radius: 1.85, height: 2.35, rot: 0.0 },
    { y: 2.95, radius: 1.45, height: 2.15, rot: 0.42 },
    { y: 4.35, radius: 1.02, height: 1.85, rot: 0.85 },
  ];

  tiers.forEach( ( tier, idx ) => {
    const r = tier.radius * widthFactor, h = tier.height * heightFactor, baseY = tier.y * heightFactor;
    const bough = new THREE.ConeGeometry( r, h, 7, 1 );
    bough.rotateY( tier.rot + variantSeed * 0.15 );
    bough.translate( 0, baseY + h * 0.5, 0 );
    const sculptedBough = jitterConiferTier( bough, variantSeed * 101 + idx * 17, 0.18 * widthFactor, 0.12 );
    bough.dispose();
    foliageParts.push( sculptedBough );

    // Matching snow mantle lifted slightly above the upper bough faces (+0.03m)
    const snowCone = new THREE.ConeGeometry( r * 0.86, h * 0.72, 7, 1 );
    snowCone.rotateY( tier.rot + variantSeed * 0.15 );
    snowCone.translate( 0, baseY + h * 0.66 + 0.03, 0 );
    const sculptedSnow = jitterConiferTier( snowCone, variantSeed * 101 + idx * 17 + 7, 0.11 * widthFactor, 0.07 );
    snowCone.dispose();
    snowParts.push( sculptedSnow );
  } );

  // Ground snowdrift collar around the trunk base so every tree sits nestled in snow
  const snowCollar = new THREE.CylinderGeometry( 0.45 * widthFactor, 0.92 * widthFactor, 0.34, 7 );
  snowCollar.translate( 0, 0.24, 0 );
  snowParts.push( snowCollar.toNonIndexed() );
  snowCollar.dispose();

  const foliage = mergeGeometries( foliageParts );
  const snowCap = mergeGeometries( snowParts );

  foliageParts.forEach( g => g.dispose() );
  snowParts.forEach( g => g.dispose() );

  return { trunk, foliage, snowCap };
}


/** Builds a low-poly faceted alpine boulder and a separate snow-cap crown resting on its top. */
function buildBoulderGeometries () : { body: THREE.BufferGeometry; snow: THREE.BufferGeometry } {
  const rawBody = new THREE.DodecahedronGeometry( 1, 0 );
  const body = rawBody.index ? rawBody.toNonIndexed() : rawBody;
  const bodyPos = body.attributes.position as THREE.BufferAttribute;

  for ( let i = 0; i < bodyPos.count; i += 1 ) {
    const x = bodyPos.getX( i ), y = bodyPos.getY( i ), z = bodyPos.getZ( i );
    const squash = y < 0 ? 0.55 : 0.9;
    bodyPos.setXYZ( i, x * 1.08, ( y + 0.45 ) * squash, z * 0.96 );
  }

  body.computeVertexNormals();

  // Flattened snow cap perched cleanly above the boulder apex
  const rawSnow = new THREE.DodecahedronGeometry( 0.78, 0 );
  const snow = rawSnow.index ? rawSnow.toNonIndexed() : rawSnow;
  const snowPos = snow.attributes.position as THREE.BufferAttribute;

  for ( let i = 0; i < snowPos.count; i += 1 ) {
    const x = snowPos.getX( i ), y = snowPos.getY( i ), z = snowPos.getZ( i );
    snowPos.setXYZ( i, x * 1.02, y * 0.36 + 0.96, z * 0.92 );
  }

  snow.computeVertexNormals();
  return { body, snow };
}


/** Creates all shared procedural geometries and calibrated PBR materials for the winter forest. */
export function createForestAssetLibrary () : ForestAssetLibrary {
  const treeVariants: TreeVariantGeometries[] = [
    buildConiferVariant( 11, 1.0, 1.0 ), buildConiferVariant( 29, 1.22, 0.86 ),
    buildConiferVariant( 47, 0.88, 1.16 ),
  ];

  const boulder = buildBoulderGeometries();

  // Calibrated PBR roughness contrast >= 0.25 between bark (0.94), pine (0.78), and snow (0.38)
  const trunkMaterial = new THREE.MeshStandardMaterial( { color: 0x423026, roughness: 0.94, metalness: 0.0, flatShading: true } );
  const foliageMaterial = new THREE.MeshStandardMaterial( { color: 0xffffff, roughness: 0.78, metalness: 0.02, flatShading: true } );
  const snowCapMaterial = new THREE.MeshStandardMaterial( { color: 0xf0f6ff, roughness: 0.38, metalness: 0.05, flatShading: true } );
  const boulderMaterial = new THREE.MeshStandardMaterial( { color: 0x5c687a, roughness: 0.88, metalness: 0.04, flatShading: true } );

  const dispose = (): void => {
    treeVariants.forEach( ( { trunk, foliage, snowCap } ) => { trunk.dispose(), foliage.dispose(), snowCap.dispose() } );

    boulder.body.dispose();
    boulder.snow.dispose();
    trunkMaterial.dispose();
    foliageMaterial.dispose();
    snowCapMaterial.dispose();
    boulderMaterial.dispose();
  };

  return {
    treeVariants, boulderBody: boulder.body, boulderSnow: boulder.snow, trunkMaterial,
    foliageMaterial, snowCapMaterial, boulderMaterial, dispose
  };
}
