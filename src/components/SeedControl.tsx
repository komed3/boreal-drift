import { useEffect, useState, type SubmitEvent } from 'react';
import { Shuffle } from 'lucide-react';

import { generateRandomSeedString } from '@/src/math/prng';


interface SeedControlProps {
  readonly seed: string;
  readonly onCommitSeed: ( nextSeed: string ) => void;
}


/**
 * Minimal, unobtrusive bottom-corner seed control allowing deterministic terrain
 * and forest regeneration without obscuring the meditative winter scene.
 */
export function SeedControl ( { seed, onCommitSeed }: SeedControlProps ) {
  const [ draftSeed, setDraftSeed ] = useState< string >( seed );


  useEffect( () => { setDraftSeed( seed ) }, [ seed ] );

  const handleSubmit = ( event: SubmitEvent< HTMLFormElement > ) : void => {
    event.preventDefault();

    const cleaned = draftSeed.trim();
    if ( cleaned.length > 0 ) onCommitSeed( cleaned );
    else setDraftSeed( seed );
  };

  const handleRandomize = () : void => {
    const next = generateRandomSeedString();
    setDraftSeed( next );
    onCommitSeed( next );
  };
}
