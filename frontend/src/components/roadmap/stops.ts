import type { Plan, PlanStep } from '../../api/taskParts';
import type { Stop } from './RouteTrack';

const flatten = (steps: PlanStep[]): PlanStep[] => steps.flatMap((s) => [s, ...flatten(s.steps)]);

/** The top level of a plan; sub-steps become a count on their stop. */
export const toStops = (plan: Plan): Stop[] => plan.steps.map((s) => {
  const sub = flatten(s.steps);
  return { id: s.id, title: s.title, done: s.isDone, subDone: sub.filter((x) => x.isDone).length, subTotal: sub.length };
});
