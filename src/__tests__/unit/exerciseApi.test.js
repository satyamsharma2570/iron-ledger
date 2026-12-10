import { getErrorMessage, withRetry } from '../../api/exerciseApi';

const httpError = (status) => Object.assign(new Error(`HTTP ${status}`), { response: { status } });
const networkError = () => new Error('Network Error'); // axios: no `response`

describe('withRetry', () => {
  it('returns immediately when the call succeeds', async () => {
    const fn = jest.fn().mockResolvedValue('ok');
    await expect(withRetry(fn, { baseDelay: 1 })).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries temporary failures (network, 429, 5xx) then succeeds', async () => {
    const fn = jest
      .fn()
      .mockRejectedValueOnce(networkError())
      .mockRejectedValueOnce(httpError(503))
      .mockResolvedValue('finally');
    await expect(withRetry(fn, { baseDelay: 1 })).resolves.toBe('finally');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('gives up after `retries` extra attempts', async () => {
    const fn = jest.fn().mockRejectedValue(httpError(500));
    await expect(withRetry(fn, { retries: 2, baseDelay: 1 })).rejects.toThrow('HTTP 500');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('never retries client errors like 404', async () => {
    const fn = jest.fn().mockRejectedValue(httpError(404));
    await expect(withRetry(fn, { baseDelay: 1 })).rejects.toThrow('HTTP 404');
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe('getErrorMessage', () => {
  it('maps failures to messages a user can act on', () => {
    expect(getErrorMessage({ code: 'ECONNABORTED' })).toMatch(/too long/);
    expect(getErrorMessage(networkError())).toMatch(/internet connection/);
    expect(getErrorMessage(httpError(429))).toMatch(/Too many requests/);
    expect(getErrorMessage(httpError(404))).toMatch(/could not be found/);
    expect(getErrorMessage(httpError(502))).toMatch(/having trouble/);
    expect(getErrorMessage(httpError(400))).toBe('Request failed (HTTP 400).');
  });
});
