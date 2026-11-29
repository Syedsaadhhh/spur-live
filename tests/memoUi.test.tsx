import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoProgress, PitchMemoModal } from '../src/components/PitchMemoModal';

describe('memo recovery and real-stage loading', () => {
  it('rotates waiting language without advancing the actual pipeline stage', () => {
    vi.useFakeTimers(); render(<MemoProgress stage="generate" />);
    expect(screen.getByText('Awaiting Gemini’s pitch assessment…')).toBeVisible();
    act(() => vi.advanceTimersByTime(4200)); expect(screen.getByText(/Your transcript is with the model/)).toBeVisible();
    expect(screen.getByText('Draft the assessment').getAttribute('aria-current')).toBe('step');
    expect(screen.getByText('Check the response').getAttribute('aria-current')).toBeNull();
  });
  it('shows malformed response recovery and preserves the captured transcript', () => {
    const retry = vi.fn();
    render(<PitchMemoModal isOpen onClose={vi.fn()} memo={null} isLoading={false} stage="validate" error="Malformed model output" onRetry={retry} transcript="My actual captured pitch." />);
    expect(screen.getByRole('alert')).toHaveTextContent('Malformed model output');
    fireEvent.click(screen.getByText('Review the captured transcript')); expect(screen.getByText('My actual captured pitch.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Retry memo' })); expect(retry).toHaveBeenCalledOnce();
  });
  it('uses an explicit empty-transcript state', () => {
    render(<PitchMemoModal isOpen onClose={vi.fn()} memo={null} isLoading={false} stage="capture" error="No captured transcript" onRetry={vi.fn()} transcript="" />);
    expect(screen.getByRole('heading', { name: 'No captured transcript yet.' })).toBeVisible(); expect(screen.queryByRole('button', { name: 'Retry memo' })).toBeNull();
  });
});
