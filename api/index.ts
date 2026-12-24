import { createApiApp } from '../server/app.ts';

export const config = {
  maxDuration: 30,
};

const app = createApiApp();

export default app;
