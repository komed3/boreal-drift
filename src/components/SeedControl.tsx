import { Shuffle } from 'lucide-react';
import { useEffect, useState, type SubmitEvent } from 'react';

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

  const handleSubmit = ( e: SubmitEvent< HTMLFormElement > ) : void => {
    e.preventDefault();

    const cleaned = draftSeed.trim();
    if ( cleaned.length > 0 ) onCommitSeed( cleaned );
    else setDraftSeed( seed );
  };

  const handleBlur = () : void => {
    const cleaned = draftSeed.trim();
    if ( cleaned.length > 0 && cleaned !== seed ) onCommitSeed( cleaned );
    else if ( cleaned.length === 0 ) setDraftSeed( seed );
  };

  const handleRandomize = () : void => {
    const next = generateRandomSeedString();
    setDraftSeed( next );
    onCommitSeed( next );
  };


  return (
    <form
      onSubmit= { handleSubmit }
      className= {
        'fixed left-5 bottom-5 z-10 flex items-center gap-2 px-3 py-1.5 text-slate-100 bg-[#070d18]/88 border ' +
        'border-white/15 rounded-lg opacity-85 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200'
      }
    >
      <label
        htmlFor= 'winter-seed-input'
        className= 'shrink-0 text-xs font-medium tracking-wide text-slate-400'
      >
        Seed
      </label>

      <input
        id= 'winter-seed-input' type= 'text' autoComplete= 'off'
        value= { draftSeed } maxLength= { 28 } spellCheck= { false }
        onChange= { e => setDraftSeed( e.target.value ) }
        onBlur= { handleBlur }
        className= {
          'w-28 py-0.5 text-xs font-mono-tabular text-slate-100 bg-transparent border-b border-transparent ' +
          'placeholder-slate-500 focus:outline-none focus:border-sky-300/60'
        }
      />

      <button
        type= 'button'
        onClick= { handleRandomize }
        aria-label= 'Generate random seed'
        title= 'Random seed'
        className= {
          'p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-md focus-visible:outline-none ' +
          'focus-visible:ring-2 focus-visible:ring-sky-300/70 transition-colors duration-150'
        }
      >
        <Shuffle className= 'size-3.5' aria-hidden= 'true' />
      </button>
    </form>
  );
}
