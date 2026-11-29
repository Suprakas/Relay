const { signToken, readToken } = require('../../src/utils/token');

test('a signed token reads back the user id; bad tokens read as null', () => {
  const token = signToken({ _id: '507f1f77bcf86cd799439011' });
  expect(readToken(token)).toBe('507f1f77bcf86cd799439011');
  expect(readToken('not-a-token')).toBeNull();
  expect(readToken(undefined)).toBeNull();
});
