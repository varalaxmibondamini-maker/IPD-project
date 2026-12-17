// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createRide } = vi.hoisted(() => ({ createRide: vi.fn().mockResolvedValue('ride1') }));

vi.mock('../context/AppContext', () => ({
  useApp: () => ({ user: { uid: 'u' }, profile: { name: 'Test' }, notify: vi.fn() }),
}));
vi.mock('../lib/repository', () => ({
  createRide,
  confirmTrip: vi.fn(),
  getAllRides: vi.fn().mockResolvedValue([]),
  joinRide: vi.fn(),
}));
vi.mock('../lib/firebase', () => ({
  getFirebase: () => ({ db: {} }),
  isFirebaseConfigured: () => true,
}));

import Carpool from './Carpool';

describe('Carpool post a ride', () => {
  beforeEach(() => createRide.mockClear());

  it('posts the driver meeting place and vehicle number without the estimate paragraph', async () => {
    render(<Carpool />);
    fireEvent.click(screen.getByRole('tab', { name: 'Post a ride' }));

    expect(screen.queryByText(/Estimated distance/)).toBeNull();
    expect(screen.queryByText(/BEE CAFE/)).toBeNull();

    const future = new Date(Date.now() + 2 * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    const dt = `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}T${pad(future.getHours())}:${pad(future.getMinutes())}`;

    fireEvent.change(screen.getByLabelText('From'), { target: { value: 'uppal' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: 'kukatpally' } });
    fireEvent.change(screen.getByLabelText('Meeting place'), { target: { value: 'Main gate' } });
    fireEvent.change(screen.getByLabelText('Vehicle number'), { target: { value: 'ts09ab1234' } });
    fireEvent.change(screen.getByLabelText('Departure date & time'), { target: { value: dt } });
    fireEvent.click(screen.getByRole('button', { name: 'Post ride' }));

    await waitFor(() => expect(createRide).toHaveBeenCalledTimes(1));
    const payload = createRide.mock.calls[0][1] as { meetingPlace: string; vehicleNumber: string };
    expect(payload.meetingPlace).toBe('Main gate');
    expect(payload.vehicleNumber).toBe('TS09AB1234');
  });
});
