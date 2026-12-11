import { useClock } from '../../app/ClockContext';
import { dispatchPromise } from './dispatch';

export function DispatchNote() {
  const now = useClock();
  return <p className="dispatch-note">{dispatchPromise(now())}</p>;
}
