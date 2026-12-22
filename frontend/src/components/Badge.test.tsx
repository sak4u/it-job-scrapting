import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('Badge', () => {
  it('renders its label', () => {
    render(<Badge tone="brand">Synthetic demo</Badge>);
    expect(screen.getByText('Synthetic demo')).toBeInTheDocument();
  });
});
