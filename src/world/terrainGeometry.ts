import * as THREE from 'three';
import type { SeedContext } from '../shared/types';
import { CHUNK_DEPTH, CHUNK_SEGMENTS_X, CHUNK_SEGMENTS_Z, CHUNK_WIDTH, getTerrainHeight, getTerrainSlope } from './terrainMath';


const _snowColor = new THREE.Color( 0xeef5fc );
const _hollowTint = new THREE.Color( 0xc8daf0 );
const _rockColor = new THREE.Color( 0x5d6a7d );
const _tempColor = new THREE.Color();
