import { useEffect, useState, type SubmitEvent } from 'react';
import { Shuffle } from 'lucide-react';

import { generateRandomSeedString } from '@/src/math/prng';


interface SeedControlProps {
  readonly seed: string;
  readonly onCommitSeed: ( nextSeed: string ) => void;
}
