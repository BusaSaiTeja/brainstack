import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test } from 'vitest';
import { Counter } from '../counter';

afterEach(cleanup);
test('a client action updates the displayed state', async () => {
  render(<Counter />);
  await userEvent.click(screen.getByRole('button', { name: 'Count: 0' }));
  expect(screen.getByRole('button', { name: 'Count: 1' })).toBeTruthy();
});
