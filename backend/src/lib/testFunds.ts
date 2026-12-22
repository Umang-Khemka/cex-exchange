/**
 * Only one account may add test funds: TEST_FUNDS_EMAIL, or the seeded test user in development.
 * In production nobody can, unless TEST_FUNDS_EMAIL is set.
 */
export function canAddTestFunds(email: string): boolean {
  const allowed = process.env.TEST_FUNDS_EMAIL
    ?? (process.env.NODE_ENV === "production" ? null : "umang@example.com");
  return email === allowed;
}
