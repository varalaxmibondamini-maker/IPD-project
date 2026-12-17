// @vitest-environment jsdom
import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';

vi.mock('../context/AppContext', () => ({
  useApp: () => ({ user: { uid: 'u' }, profile: { name: 'Test' }, isAdmin: false, signOut: vi.fn() }),
}));

import Layout from './Layout';

function Flow() {
  const [kept, setKept] = useState(false);
  const navigate = useNavigate();
  return <>
    <button onClick={() => { setKept(true); navigate('review'); }}>Pick photo</button>
    <div>Kept: {String(kept)}</div>
  </>;
}

describe('Layout', () => {
  it('keeps a multi-step screen mounted when only its sub-route changes', () => {
    render(<MemoryRouter initialEntries={['/app/scan/capture']}>
      <Routes>
        <Route path="/app" element={<Layout />}>
          <Route path="scan/*" element={<Flow />} />
        </Route>
      </Routes>
    </MemoryRouter>);
    fireEvent.click(screen.getByText('Pick photo'));
    expect(screen.getByText('Kept: true')).toBeTruthy();
  });
});
