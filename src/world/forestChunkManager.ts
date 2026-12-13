import * as THREE from 'three';

import type { SeedContext, TreePlacement, ForestAssetLibrary, ForestChunkSlot } from '@/src/shared/types';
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
