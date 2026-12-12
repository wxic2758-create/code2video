import type {ReactNode} from 'react';
// The free launch has no checkout or return state.
export function ShipsitePlanAction({children}:{children:ReactNode}) {
  return <div className="ss-plan-action">{children}</div>;
}
