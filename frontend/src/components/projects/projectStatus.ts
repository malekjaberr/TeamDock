import type { ProjectStatus } from '../../api/projects';
import type { Tone } from '../ui/Badge';

export const projectTone: Record<ProjectStatus, Tone> = {
  Planning: 'neutral',
  Active: 'info',
  Completed: 'ok',
};
