// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

vi.mock('../context/AppContext', () => ({
  useApp: () => ({ user: { uid: 'u' }, profile: { name: 'Test', onboarded: true }, notify: vi.fn() }),
}));
vi.mock('../lib/image', () => ({
  validateImage: vi.fn().mockResolvedValue(undefined),
  sha256Hex: vi.fn().mockResolvedValue('hash'),
  compressImage: vi.fn().mockResolvedValue({ blob: new Blob(['x'], { type: 'image/jpeg' }), dataUrl: 'data:image/jpeg;base64,AAAA' }),
}));
vi.mock('../lib/upload', () => ({ uploadProof: vi.fn().mockResolvedValue('https://example.com/proof.jpg') }));
vi.mock('../lib/repository', () => ({ addAction: vi.fn().mockResolvedValue({ points: 5 }) }));
vi.mock('../lib/firebase', () => ({ getFirebase: () => ({ db: {} }) }));

import Scan from './Scan';

function PathProbe() {
  return <div data-testid="path">{useLocation().pathname}</div>;
}

describe('Scan wizard', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ available: true, item: 'Banana peel', bin: 'wet', reason: 'Food waste' }),
    }));
  });

  it('advances to step 2 with the chosen photo and a real /app/scan/review URL', async () => {
    render(<MemoryRouter initialEntries={['/app/scan']}>
      <PathProbe />
      <Routes><Route path="/app/scan/*" element={<Scan />} /></Routes>
    </MemoryRouter>);

    const input = screen.getByLabelText('Choose or capture a photo') as HTMLInputElement;
    const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    Object.defineProperty(file, 'arrayBuffer', { value: async () => new ArrayBuffer(2) });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText('Step 2 of 4')).toBeTruthy();
    expect(screen.getByTestId('path').textContent).toBe('/app/scan/review');
    expect(await screen.findByText('Banana peel')).toBeTruthy();
  });
});
