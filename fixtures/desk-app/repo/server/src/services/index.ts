import type { Clock } from '../clock.ts';
import type { EventBus } from '../events.ts';
import type { Repositories } from '../repositories/types.ts';
import { createCommentService, type CommentService } from './commentService.ts';
import { createSummaryService, type SummaryService } from './summaryService.ts';
import { createTicketService, type TicketService } from './ticketService.ts';
import { createTimeService, type TimeService } from './timeService.ts';
import { createUserService, type UserService } from './userService.ts';

export interface Services {
  tickets: TicketService;
  comments: CommentService;
  time: TimeService;
  users: UserService;
  summary: SummaryService;
}

export function createServices(repos: Repositories, clock: Clock, bus: EventBus): Services {
  return {
    tickets: createTicketService(repos, clock, bus),
    comments: createCommentService(repos, clock, bus),
    time: createTimeService(repos, clock, bus),
    users: createUserService(repos),
    summary: createSummaryService(repos, clock, bus),
  };
}
