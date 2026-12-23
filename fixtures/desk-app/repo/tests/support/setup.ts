import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// Page tests talk to a real server; give slow, busy machines time before a findBy gives up.
configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
  cleanup();
});
