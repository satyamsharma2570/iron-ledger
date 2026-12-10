import {
  passwordStrength,
  validateEmail,
  validateExerciseDraft,
  validateLogin,
  validatePassword,
  validateRegister,
  validateRoutineName,
  validateSetRow,
  validateUsername,
} from '../../utils/validators';

describe('validateUsername', () => {
  it.each([
    ['', 'Username is required'],
    ['ab', 'Username must be at least 3 characters'],
    ['a'.repeat(21), 'Username must be 20 characters or fewer'],
    ['bad name!', 'Use only letters, numbers and underscores'],
  ])('rejects %j', (input, message) => {
    expect(validateUsername(input)).toBe(message);
  });

  it('accepts letters, digits and underscores (and trims spaces)', () => {
    expect(validateUsername('  iron_mike99 ')).toBe('');
  });
});

describe('validateEmail', () => {
  it('requires a value', () => expect(validateEmail('  ')).toBe('Email is required'));
  it.each(['plain', 'a@b', 'a@b.c', '@x.com', 'a b@x.com'])('rejects %s', (e) => {
    expect(validateEmail(e)).toBe('Enter a valid email address');
  });
  it('accepts a normal address', () => expect(validateEmail('me@example.com')).toBe(''));
});

describe('validatePassword', () => {
  it('requires 8+ characters with a letter and a number', () => {
    expect(validatePassword('')).toBe('Password is required');
    expect(validatePassword('short1')).toBe('Password must be at least 8 characters');
    expect(validatePassword('onlyletters')).toBe('Include at least one letter and one number');
    expect(validatePassword('12345678')).toBe('Include at least one letter and one number');
    expect(validatePassword('lifting123')).toBe('');
  });
});

describe('passwordStrength', () => {
  it('scores progressively stronger passwords', () => {
    expect(passwordStrength('')).toEqual({ score: 0, label: '' });
    expect(passwordStrength('abc').label).toBe('Too weak');
    expect(passwordStrength('abcdefgh').score).toBe(1);
    expect(passwordStrength('Abcdefg1').score).toBe(3);
    expect(passwordStrength('Abcdefg1!')).toEqual({ score: 4, label: 'Strong' });
  });
});

describe('validateRegister', () => {
  const good = {
    username: 'ironmike',
    email: 'mike@example.com',
    password: 'lifting123',
    confirmPassword: 'lifting123',
    terms: true,
  };

  it('returns an empty object for valid input', () => {
    expect(validateRegister(good)).toEqual({});
  });

  it('flags every invalid field at once', () => {
    const errors = validateRegister({ username: '', email: '', password: '', confirmPassword: '', terms: false });
    expect(Object.keys(errors).sort()).toEqual(['confirmPassword', 'email', 'password', 'terms', 'username']);
  });

  it('cross-field check: passwords must match', () => {
    expect(validateRegister({ ...good, confirmPassword: 'different1' }).confirmPassword).toBe(
      'Passwords do not match',
    );
  });
});

describe('validateLogin', () => {
  it('needs both fields', () => {
    expect(validateLogin({ username: ' ', password: '' })).toEqual({
      username: 'Username is required',
      password: 'Password is required',
    });
    expect(validateLogin({ username: 'a', password: 'b' })).toEqual({});
  });
});

describe('routine + exercise validators', () => {
  it('validateRoutineName enforces 2–40 characters', () => {
    expect(validateRoutineName('')).toMatch(/name/i);
    expect(validateRoutineName('A')).toMatch(/at least 2/);
    expect(validateRoutineName('x'.repeat(41))).toMatch(/40/);
    expect(validateRoutineName('Push Day')).toBe('');
  });

  it('validateExerciseDraft rejects duplicates case-insensitively and bad numbers', () => {
    const errors = validateExerciseDraft({ name: 'bench press', sets: 0, reps: 101 }, ['Bench Press']);
    expect(errors).toEqual({ name: 'That exercise is already in this routine', sets: '1–20 sets', reps: '1–100 reps' });
    expect(validateExerciseDraft({ name: 'Squat', sets: '3', reps: '8' })).toEqual({});
  });

  it('validateSetRow allows blanks but not negatives', () => {
    expect(validateSetRow({ reps: '', weight: '' })).toEqual({});
    expect(validateSetRow({ reps: '-1', weight: '20' })).toEqual({ reps: 'Invalid' });
    expect(validateSetRow({ reps: '5', weight: 'abc' })).toEqual({ weight: 'Invalid' });
  });
});
