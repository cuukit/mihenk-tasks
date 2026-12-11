import { string } from './schema.js';

export const categorySchema = {
  name: string({ max: 80 }),
};
