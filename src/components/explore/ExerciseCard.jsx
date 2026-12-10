import { memo, useState } from 'react';
import { fallbackImage } from '../../utils/exerciseImage';

/**
 * Memoised: Explore re-renders on every keystroke in the search box, but each card only
 * needs to re-render when ITS exercise (or the stable onOpen setter) changes.
 */
function ExerciseCard({ exercise, onOpen }) {
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <button type="button" className="ex-card" onClick={() => onOpen(exercise)}>
      <div className="ex-thumb">
        <img
          src={exercise.image && !imgFailed ? exercise.image : fallbackImage(exercise)}
          alt={exercise.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      </div>
      <div className="ex-name">{exercise.name}</div>
      <div className="chips">
        {exercise.category && <span className="chip accent">{exercise.category}</span>}
        {exercise.muscles.slice(0, 2).map((m) => (
          <span className="chip" key={m}>
            {m}
          </span>
        ))}
      </div>
    </button>
  );
}

export default memo(ExerciseCard);
