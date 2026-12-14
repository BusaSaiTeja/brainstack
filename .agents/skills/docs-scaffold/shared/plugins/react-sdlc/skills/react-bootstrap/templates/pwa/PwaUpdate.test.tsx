import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PwaUpdate } from './PwaUpdate';

const worker = vi.hoisted(() => ({ ready: false, defer: vi.fn(), update: vi.fn().mockResolvedValue(undefined) }));
vi.mock('virtual:pwa-register/react', () => ({ useRegisterSW: () => ({ needRefresh: [worker.ready, worker.defer], updateServiceWorker: worker.update }) }));
afterEach(cleanup);
beforeEach(() => { worker.ready = false; vi.clearAllMocks(); });

describe('worker update approval', () => {
  it('shows no prompt when the current worker is active', () => {
    render(<PwaUpdate />); expect(screen.queryByRole('complementary')).toBeNull();
  });
  it('allows activation only after the user selects reload', async () => {
    worker.ready = true; render(<PwaUpdate />);
    expect(worker.update).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Reload saved work' }));
    expect(worker.update).toHaveBeenCalledWith(true);
  });
  it('lets the user defer without activating the new worker', async () => {
    worker.ready = true; render(<PwaUpdate />);
    await userEvent.click(screen.getByRole('button', { name: 'Later' }));
    expect(worker.defer).toHaveBeenCalledWith(false); expect(worker.update).not.toHaveBeenCalled();
  });
});
