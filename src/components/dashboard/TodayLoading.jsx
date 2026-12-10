import { memo } from 'react';
import { Link } from 'react-router-dom';
import Barbell from './Barbell';

function TodayLoading({ today }) {
  return (
    <div className="card">
      <h2>Today's Loading</h2>
      <div className="barbell-wrap">
        <Barbell filled={today.setsDone} target={today.target} />
      </div>
      <div className="barbell-caption">
        {today.hasLog ? (
          <>
            <strong>{today.setsDone}</strong> of <strong>{today.target}</strong> sets loaded today —{' '}
            {today.names.join(', ')}
          </>
        ) : (
          <>
            No sets logged yet today. Head to <Link to="/log">Log Workout</Link> to get started.
          </>
        )}
      </div>
    </div>
  );
}

export default memo(TodayLoading);
