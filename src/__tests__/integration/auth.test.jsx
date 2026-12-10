import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import { renderWithProviders } from '../../test/utils';

const USERS_KEY = 'ironledger_users_v1';
const SESSION_KEY = 'ironledger_session_v1';
const seedAccount = (username = 'ironmike', password = 'lifting123') => {
  localStorage.setItem(USERS_KEY, JSON.stringify([{ username, email: 'mike@example.com', password }]));
  return { username, password };
};

describe('Registration (form + validation + auth context + routing)', () => {
  it('shows field errors only after blur, then clears them as the user fixes the field', async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/register' });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument(); // nothing shown up-front

    await user.click(screen.getByLabelText('Username'));
    await user.tab(); // blur
    expect(screen.getByRole('alert')).toHaveTextContent('Username is required');

    await user.type(screen.getByLabelText('Username'), 'ironmike');
    expect(screen.queryByText('Username is required')).not.toBeInTheDocument();
  });

  it('submitting an empty form reveals every error', async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/register' });
    await user.click(screen.getByRole('button', { name: 'Create Account' }));
    const messages = screen.getAllByRole('alert').map((n) => n.textContent);
    expect(messages).toEqual(
      expect.arrayContaining([
        'Username is required',
        'Email is required',
        'Password is required',
        'Please confirm your password',
        'You need to accept the demo terms to continue',
      ]),
    );
  });

  it('flags mismatched passwords', async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/register' });
    await user.type(screen.getByLabelText('Password'), 'lifting123');
    await user.type(screen.getByLabelText('Confirm password'), 'different1');
    await user.tab();
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
  });

  it('updates the password-strength meter while typing', async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/register' });
    await user.type(screen.getByLabelText('Password'), 'abc');
    expect(screen.getByText('Too weak')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'Abcdefg1!');
    expect(screen.getByText('Strong')).toBeInTheDocument();
  });

  it('a valid registration creates the account, signs in and lands on the dashboard', async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/register' });

    await user.type(screen.getByLabelText('Username'), 'ironmike');
    await user.type(screen.getByLabelText('Email'), 'mike@example.com');
    await user.type(screen.getByLabelText('Password'), 'lifting123');
    await user.type(screen.getByLabelText('Confirm password'), 'lifting123');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(await screen.findByText('Account created — welcome!')).toBeInTheDocument();
    expect(localStorage.getItem(SESSION_KEY)).toBe('ironmike');
    expect(JSON.parse(localStorage.getItem(USERS_KEY))).toHaveLength(1);
  });

  it('rejects a username that is already taken (server-style error)', async () => {
    seedAccount('ironmike');
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/register' });

    await user.type(screen.getByLabelText('Username'), 'IronMike'); // case-insensitive clash
    await user.type(screen.getByLabelText('Email'), 'other@example.com');
    await user.type(screen.getByLabelText('Password'), 'lifting123');
    await user.type(screen.getByLabelText('Confirm password'), 'lifting123');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(await screen.findByText('That username is already taken.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
  });
});

describe('Login + route protection', () => {
  it('redirects a signed-out visitor from a protected page to /login', async () => {
    renderWithProviders(<App />, { route: '/dashboard' });
    expect(await screen.findByText('Sign in to load your training log')).toBeInTheDocument();
  });

  it('wrong credentials show an error and stay on the login page', async () => {
    const { username } = seedAccount();
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/login' });
    await user.type(screen.getByLabelText('Username'), username);
    await user.type(screen.getByLabelText('Password'), 'wrongpass1');
    await user.click(screen.getByRole('button', { name: 'Log In' }));
    expect(await screen.findByText('Username or password is incorrect.')).toBeInTheDocument();
  });

  it('correct credentials sign in and open the dashboard', async () => {
    const { username, password } = seedAccount();
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/login' });
    await user.type(screen.getByLabelText('Username'), username);
    await user.type(screen.getByLabelText('Password'), password);
    await user.click(screen.getByRole('button', { name: 'Log In' }));
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('after login the user returns to the page they originally asked for', async () => {
    const { username, password } = seedAccount();
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/routines' });
    await user.type(await screen.findByLabelText('Username'), username);
    await user.type(screen.getByLabelText('Password'), password);
    await user.click(screen.getByRole('button', { name: 'Log In' }));
    expect(await screen.findByRole('heading', { name: 'Routines' })).toBeInTheDocument();
  });

  it('a signed-in user is bounced away from /login', async () => {
    seedAccount();
    localStorage.setItem(SESSION_KEY, 'ironmike');
    renderWithProviders(<App />, { route: '/login' });
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('logging out returns to the login page', async () => {
    seedAccount();
    localStorage.setItem(SESSION_KEY, 'ironmike');
    const user = userEvent.setup();
    renderWithProviders(<App />, { route: '/dashboard' });
    await screen.findByRole('heading', { name: 'Dashboard' });
    await user.click(screen.getByRole('button', { name: /log ?out/i }));
    await waitFor(() => expect(screen.getByText('Sign in to load your training log')).toBeInTheDocument());
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('unknown URLs render the 404 page', async () => {
    renderWithProviders(<App />, { route: '/definitely/not/a/page' });
    expect(await screen.findByText('404')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to login' })).toHaveAttribute('href', '/login');
  });
});
