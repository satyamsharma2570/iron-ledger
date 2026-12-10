import { act, renderHook } from '@testing-library/react';
import { useDebounce } from '../../hooks/useDebounce';
import { useForm } from '../../hooks/useForm';
import { useLocalStorage } from '../../hooks/useLocalStorage';

describe('useDebounce', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('only updates after the value has been stable for `delay` ms', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 400), { initialProps: { v: 'b' } });
    expect(result.current).toBe('b');

    rerender({ v: 'be' });
    rerender({ v: 'ben' });
    act(() => jest.advanceTimersByTime(399));
    expect(result.current).toBe('b'); // still the old value

    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe('ben'); // one update for three keystrokes
  });

  it('each change restarts the timer', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 100), { initialProps: { v: 1 } });
    rerender({ v: 2 });
    act(() => jest.advanceTimersByTime(60));
    rerender({ v: 3 });
    act(() => jest.advanceTimersByTime(60));
    expect(result.current).toBe(1);
    act(() => jest.advanceTimersByTime(40));
    expect(result.current).toBe(3);
  });
});

describe('useForm', () => {
  const validate = (v) => (v.name ? {} : { name: 'Required' });
  const change = (name, value) => ({ target: { name, value, type: 'text' } });

  it('shows an error only after the field is touched', () => {
    const { result } = renderHook(() => useForm({ initialValues: { name: '' }, validate, onSubmit: jest.fn() }));
    expect(result.current.getFieldProps('name').error).toBe('');
    act(() => result.current.getFieldProps('name').onBlur({ target: { name: 'name' } }));
    expect(result.current.getFieldProps('name').error).toBe('Required');
  });

  it('handleChange updates values and isValid', () => {
    const { result } = renderHook(() => useForm({ initialValues: { name: '' }, validate, onSubmit: jest.fn() }));
    expect(result.current.isValid).toBe(false);
    act(() => result.current.getFieldProps('name').onChange(change('name', 'Mike')));
    expect(result.current.values.name).toBe('Mike');
    expect(result.current.isValid).toBe(true);
  });

  it('submit does not call onSubmit while invalid', async () => {
    const onSubmit = jest.fn();
    const { result } = renderHook(() => useForm({ initialValues: { name: '' }, validate, onSubmit }));
    await act(() => result.current.handleSubmit({ preventDefault() {}, target: { elements: {} } }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(result.current.getFieldProps('name').error).toBe('Required');
  });

  it('exposes a thrown onSubmit error as submitError', async () => {
    const onSubmit = jest.fn().mockRejectedValue(new Error('Username taken'));
    const { result } = renderHook(() => useForm({ initialValues: { name: 'x' }, validate, onSubmit }));
    await act(() => result.current.handleSubmit({ preventDefault() {}, target: { elements: {} } }));
    expect(result.current.submitError).toBe('Username taken');
    expect(result.current.submitting).toBe(false);
  });
});

describe('useLocalStorage', () => {
  it('reads an existing value, writes updates and persists them', () => {
    localStorage.setItem('k', JSON.stringify('stored'));
    const { result } = renderHook(() => useLocalStorage('k', 'default'));
    expect(result.current[0]).toBe('stored');
    act(() => result.current[1]('new'));
    expect(result.current[0]).toBe('new');
    expect(JSON.parse(localStorage.getItem('k'))).toBe('new');
  });

  it('falls back to the default when storage is empty', () => {
    const { result } = renderHook(() => useLocalStorage('missing', 'default'));
    expect(result.current[0]).toBe('default');
  });
});
