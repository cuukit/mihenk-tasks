import { integer } from './schema.js';

export const stockLevelSchema = {
  onHand: integer({ min: 0, max: 1_000_000 }),
};
