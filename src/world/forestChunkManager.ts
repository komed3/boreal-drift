import * as THREE from 'three';

import type { ForestAssetLibrary, ForestChunkSlot, SeedContext, TreePlacement } from '@/src/shared/types';
import { createSnowMicroReliefTexture, createTerrainChunkGeometry, updateTerrainChunkGeometry } from '@/src/world/terrainGeometry';
import { CHUNK_DEPTH, generateChunkScatter, TREE_VARIANT_COUNT } from '@/src/world/terrainMath';


const CHUNK_COUNT = 6;
const MAX_TREES_PER_VARIANT_PER_CHUNK = 160;
const MAX_BOULDERS_PER_CHUNK = 36;

// Pre-allocated scratch math helpers to avoid garbage collection during chunk updates
const _matrix = new THREE.Matrix4();
const _position = new THREE.Vector3();
const _quaternion = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _foliageTintA = new THREE.Color( 0x1b3b30 );
const _foliageTintB = new THREE.Color( 0x2a5244 );
const _foliageTintC = new THREE.Color( 0x1e473f );
const _instanceColor = new THREE.Color();


/**
 * Manages a ring buffer of infinite streaming winter terrain and instanced forest chunks
 * that leapfrog ahead of the camera along the -Z flight axis.
 */
export class ForestChunkManager {
  private readonly rootGroup = new THREE.Group();
  private readonly terrainMaterial: THREE.MeshStandardMaterial;
  private readonly snowBumpTexture: THREE.CanvasTexture;
  private readonly slots: ForestChunkSlot[] = [];
  private seedContext: SeedContext;

  private createChunkSlot ( slotIdx: number ) : ForestChunkSlot {
    const group = new THREE.Group();
    const terrainGeometry = createTerrainChunkGeometry();
    const terrainMesh = new THREE.Mesh( terrainGeometry, this.terrainMaterial );
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = false;
    group.add( terrainMesh );

    const trunkMeshes: THREE.InstancedMesh[] = [];
    const foliageMeshes: THREE.InstancedMesh[] = [];
    const snowCapMeshes: THREE.InstancedMesh[] = [];

    for ( let v = 0; v < TREE_VARIANT_COUNT; v += 1 ) {
      const variant = this.assets.treeVariants[ v ];

      const trunks = new THREE.InstancedMesh( variant.trunk, this.assets.trunkMaterial, MAX_TREES_PER_VARIANT_PER_CHUNK );
      trunks.castShadow = true;
      trunks.receiveShadow = true;
      trunks.frustumCulled = false;

      const foliage = new THREE.InstancedMesh( variant.foliage, this.assets.foliageMaterial, MAX_TREES_PER_VARIANT_PER_CHUNK );
      foliage.castShadow = true;
      foliage.receiveShadow = true;
      foliage.frustumCulled = false;

      const snowCaps = new THREE.InstancedMesh( variant.snowCap, this.assets.snowCapMaterial, MAX_TREES_PER_VARIANT_PER_CHUNK );
      snowCaps.castShadow = false;
      snowCaps.receiveShadow = true;
      snowCaps.frustumCulled = false;

      group.add( trunks, foliage, snowCaps );
      trunkMeshes.push( trunks );
      foliageMeshes.push( foliage );
      snowCapMeshes.push( snowCaps );
    }

    const boulderBodyMesh = new THREE.InstancedMesh( this.assets.boulderBody, this.assets.boulderMaterial, MAX_BOULDERS_PER_CHUNK );
    boulderBodyMesh.castShadow = true;
    boulderBodyMesh.receiveShadow = true;
    boulderBodyMesh.frustumCulled = false;

    const boulderSnowMesh = new THREE.InstancedMesh( this.assets.boulderSnow, this.assets.snowCapMaterial, MAX_BOULDERS_PER_CHUNK );
    boulderSnowMesh.castShadow = false;
    boulderSnowMesh.receiveShadow = true;
    boulderSnowMesh.frustumCulled = false;

    group.add( boulderBodyMesh, boulderSnowMesh );

    return {
      chunkIndexZ: 1 - slotIdx, group, terrainMesh, terrainGeometry, trunkMeshes,
      foliageMeshes, snowCapMeshes, boulderBodyMesh, boulderSnowMesh
    };
  }

  private rebuildAroundCameraZ ( cameraZ: number ) : void {
    const baseChunkIdx = Math.floor( cameraZ / CHUNK_DEPTH ) + 1;
    for ( let i = 0; i < this.slots.length; i += 1 ) this.populateSlot( this.slots[ i ], baseChunkIdx - i );
  }

  private populateSlot ( slot: ForestChunkSlot, chunkIndexZ: number ) : void {
    slot.chunkIndexZ = chunkIndexZ;
    const zStart = chunkIndexZ * CHUNK_DEPTH;
    const zEnd = zStart + CHUNK_DEPTH;
    const zCenter = ( zStart + zEnd ) * 0.5;

    // Position the chunk group at its world Z center so instanced transforms stay local
    slot.group.position.set( 0, 0, zCenter );
    updateTerrainChunkGeometry( slot.terrainGeometry, this.seedContext, zStart, zEnd );

    const scatter = generateChunkScatter( this.seedContext, chunkIndexZ, zStart, zEnd );
    const variantBuckets: TreePlacement[][] = Array.from( { length: TREE_VARIANT_COUNT }, () => [] );

    for ( const tree of scatter.trees ) {
      const bucket = variantBuckets[ tree.variantIndex ];
      if ( bucket && bucket.length < MAX_TREES_PER_VARIANT_PER_CHUNK ) bucket.push( tree );
    }

    for ( let v = 0; v < TREE_VARIANT_COUNT; v += 1 ) {
      const bucket = variantBuckets[ v ], trunks = slot.trunkMeshes[ v ];
      const foliage = slot.foliageMeshes[ v ], snowCaps = slot.snowCapMeshes[ v ];

      trunks.count = bucket.length;
      foliage.count = bucket.length;
      snowCaps.count = bucket.length;

      for ( let i = 0; i < bucket.length; i += 1 ) {
        const tree = bucket[ i ];
        _position.set( tree.x, tree.y, tree.z - zCenter );
        _euler.set( tree.leanX, tree.rotationY, tree.leanZ );
        _quaternion.setFromEuler( _euler );
        _scale.setScalar( tree.scale );
        _matrix.compose( _position, _quaternion, _scale );

        trunks.setMatrixAt( i, _matrix );
        foliage.setMatrixAt( i, _matrix );
        snowCaps.setMatrixAt( i, _matrix );

        // Rich boreal evergreen tint variation per instance
        if ( tree.tintFactor < 0.5 ) _instanceColor.copy( _foliageTintA ).lerp( _foliageTintB, tree.tintFactor * 2 );
        else _instanceColor.copy( _foliageTintB ).lerp( _foliageTintC, ( tree.tintFactor - 0.5 ) * 2 );
        foliage.setColorAt( i, _instanceColor );
      }

      trunks.instanceMatrix.needsUpdate = true;
      foliage.instanceMatrix.needsUpdate = true;
      snowCaps.instanceMatrix.needsUpdate = true;
      if ( foliage.instanceColor ) foliage.instanceColor.needsUpdate = true;
    }

    const boulderCount = Math.min( scatter.boulders.length, MAX_BOULDERS_PER_CHUNK );
    slot.boulderBodyMesh.count = boulderCount;
    slot.boulderSnowMesh.count = boulderCount;

    for ( let i = 0; i < boulderCount; i += 1 ) {
      const b = scatter.boulders[ i ];
      _position.set( b.x, b.y, b.z - zCenter );
      _euler.set( 0, b.rotationY, b.rotationZ );
      _quaternion.setFromEuler( _euler );
      _scale.set( b.scaleX, b.scaleY, b.scaleZ );
      _matrix.compose( _position, _quaternion, _scale );

      slot.boulderBodyMesh.setMatrixAt( i, _matrix );
      slot.boulderSnowMesh.setMatrixAt( i, _matrix );
    }

    slot.boulderBodyMesh.instanceMatrix.needsUpdate = true;
    slot.boulderSnowMesh.instanceMatrix.needsUpdate = true;
  }

  public constructor ( scene: THREE.Scene, private readonly assets: ForestAssetLibrary, initialSeed: SeedContext, maxAnisotropy: number ) {
    this.seedContext = initialSeed;
    this.snowBumpTexture = createSnowMicroReliefTexture( maxAnisotropy );

    this.terrainMaterial = new THREE.MeshStandardMaterial( {
      vertexColors: true, roughness: 0.72, metalness: 0.04, flatShading: true,
      bumpMap: this.snowBumpTexture, bumpScale: 0.08
    } );

    for ( let i = 0; i < CHUNK_COUNT; i += 1 ) {
      const slot = this.createChunkSlot( i );
      this.slots.push( slot );
      this.rootGroup.add( slot.group );
    }

    scene.add( this.rootGroup );
    this.rebuildAroundCameraZ( 0 );
  }

  /** Re-seeds and regenerates all active forest chunks around the current camera Z coordinate. */
  public setSeed ( nextSeed: SeedContext, currentCameraZ: number ) : void {
    this.seedContext = nextSeed;
    this.rebuildAroundCameraZ( currentCameraZ );
  }

  /** Checks whether any trailing chunk has passed behind the camera and leapfrogs it forward. */
  public update ( cameraZ: number ) : void {
    const trailingThreshold = cameraZ + CHUNK_DEPTH * 1.15;

    for ( const slot of this.slots ) {
      const zStart = slot.chunkIndexZ * CHUNK_DEPTH;

      if ( zStart > trailingThreshold ) {
        const nextIndex = slot.chunkIndexZ - CHUNK_COUNT;
        this.populateSlot( slot, nextIndex );
      }
    }
  }

  public dispose () : void {
    for ( const slot of this.slots ) {
      slot.terrainGeometry.dispose();
      slot.trunkMeshes.forEach( m => m.dispose() );
      slot.foliageMeshes.forEach( m => m.dispose() );
      slot.snowCapMeshes.forEach( m => m.dispose() );
      slot.boulderBodyMesh.dispose();
      slot.boulderSnowMesh.dispose();
    }

    this.terrainMaterial.dispose();
    this.snowBumpTexture.dispose();
    this.rootGroup.removeFromParent();
  }
}
