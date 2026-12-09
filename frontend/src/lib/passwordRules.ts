export const passwordRules = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'An uppercase letter (A-Z)', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'A lowercase letter (a-z)', test: (p: string) => /[a-z]/.test(p) },
  { label: 'A digit (0-9)', test: (p: string) => /[0-9]/.test(p) },
];

export const meetsPasswordRules = (password: string) =>
  passwordRules.every((r) => r.test(password));