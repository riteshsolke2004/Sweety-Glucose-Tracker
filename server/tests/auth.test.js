import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { jest } from '@jest/globals';
import request from 'supertest';

// Configure test environment before importing app modules
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-for-sweety-auth-suite-123456';
process.env.JWT_EXPIRES_IN = '1h';
process.env.JWT_COOKIE_NAME = 'sweety_token';
process.env.BCRYPT_SALT_ROUNDS = '4';

// In-memory store simulating Prisma's `user` model (used because local PostgreSQL is stopped)
const usersById = new Map();
const usersByEmail = new Map();
let nextCreateError = null;

const applySelect = (record, select) => {
  if (!select) {
    return { ...record };
  }
  const selected = {};
  for (const [key, include] of Object.entries(select)) {
    if (include) {
      selected[key] = record[key];
    }
  }
  return selected;
};

const mockPrisma = {
  user: {
    findUnique: jest.fn(async ({ where, select }) => {
      let user = null;
      if (where.id) {
        user = usersById.get(where.id) || null;
      } else if (where.email) {
        user = usersByEmail.get(where.email) || null;
      }
      return user ? applySelect(user, select) : null;
    }),
    create: jest.fn(async ({ data, select }) => {
      if (nextCreateError) {
        const err = nextCreateError;
        nextCreateError = null;
        throw err;
      }
      if (usersByEmail.has(data.email)) {
        const err = new Error('Unique constraint failed');
        err.code = 'P2002';
        throw err;
      }
      const now = new Date();
      const record = {
        id: crypto.randomUUID(),
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        createdAt: now,
        updatedAt: now,
      };
      usersById.set(record.id, record);
      usersByEmail.set(record.email, record);
      return applySelect(record, select);
    }),
  },
  $connect: jest.fn(async () => {}),
  $disconnect: jest.fn(async () => {}),
};

jest.unstable_mockModule('../src/config/prisma.js', () => ({
  default: mockPrisma,
  connectDatabase: mockPrisma.$connect,
  disconnectDatabase: mockPrisma.$disconnect,
}));

const { default: app } = await import('../src/app.js');
const { clearRevokedTokens } = await import('../src/utils/tokenBlacklist.js');

const extractAuthCookie = (setCookieHeader) => {
  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  return cookies.find((cookie) => cookie.startsWith('sweety_token='));
};

const extractCookiePair = (setCookieHeader) => {
  const cookie = extractAuthCookie(setCookieHeader);
  return cookie ? cookie.split(';')[0] : '';
};

describe('Backend Authentication API (/api/auth)', () => {
  beforeEach(() => {
    usersById.clear();
    usersByEmail.clear();
    nextCreateError = null;
    clearRevokedTokens();
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('registers a user, normalizes email, hashes password, sets HTTP-only cookie, and hides passwordHash', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '  Aarav Mehta  ',
        email: '  Aarav.Mehta@Example.COM  ',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Registration successful.');
      expect(response.body.data.user).toMatchObject({
        name: 'Aarav Mehta',
        email: 'aarav.mehta@example.com',
      });
      expect(response.body.data.user.id).toBeDefined();
      expect(response.body.data.user.passwordHash).toBeUndefined();
      expect(response.body.data.token).toBeUndefined();

      const setCookie = extractAuthCookie(response.headers['set-cookie']);
      expect(setCookie).toBeDefined();
      expect(setCookie).toMatch(/HttpOnly/i);
      expect(setCookie).toMatch(/SameSite=Lax/i);

      const storedUser = usersByEmail.get('aarav.mehta@example.com');
      expect(storedUser).toBeDefined();
      expect(storedUser.passwordHash).not.toBe('StrongPassword123!');
      expect(await bcrypt.compare('StrongPassword123!', storedUser.passwordHash)).toBe(true);
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Aarav',
        email: 'aarav@example.com',
        password: 'StrongPassword123!',
      });

      const duplicate = await request(app).post('/api/auth/register').send({
        name: 'Aarav Again',
        email: 'AARAV@EXAMPLE.COM',
        password: 'AnotherPassword123!',
      });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.success).toBe(false);
      expect(duplicate.body.message).toMatch(/already exists/i);
    });

    it('rejects passwords shorter than 8 characters', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Aarav',
        email: 'short@example.com',
        password: 'short',
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'password' }),
        ])
      );
    });

    it('rejects passwords exceeding bcrypt 72-byte limit (ASCII and multi-byte UTF-8)', async () => {
      const asciiTooLong = await request(app).post('/api/auth/register').send({
        name: 'Aarav',
        email: 'ascii@example.com',
        password: 'a'.repeat(73),
      });

      expect(asciiTooLong.status).toBe(400);
      expect(asciiTooLong.body.errors[0].message).toMatch(/72 bytes/i);

      // 19 4-byte emoji characters = 76 UTF-8 bytes (< 72 JS string length, > 72 bcrypt bytes)
      const utf8TooLong = await request(app).post('/api/auth/register').send({
        name: 'Aarav',
        email: 'utf8@example.com',
        password: '🔐'.repeat(19),
      });

      expect(utf8TooLong.status).toBe(400);
      expect(utf8TooLong.body.errors[0].message).toMatch(/72 bytes/i);
    });

    it('returns 400 with field errors for invalid email and short name', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors.map((e) => e.field)).toEqual(
        expect.arrayContaining(['name', 'email'])
      );
    });

    it('maps Prisma P2002 race condition to 409 Conflict', async () => {
      const raceErr = new Error('Unique constraint failed');
      raceErr.code = 'P2002';
      nextCreateError = raceErr;

      const response = await request(app).post('/api/auth/register').send({
        name: 'Race User',
        email: 'race@example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Meera Patel',
        email: 'meera@example.com',
        password: 'ValidPassword123!',
      });
    });

    it('logs in with normalized email, sets HTTP-only cookie, and omits passwordHash', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: '  MEERA@EXAMPLE.COM ',
        password: 'ValidPassword123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Login successful.');
      expect(response.body.data.user.email).toBe('meera@example.com');
      expect(response.body.data.user.passwordHash).toBeUndefined();

      const setCookie = extractAuthCookie(response.headers['set-cookie']);
      expect(setCookie).toMatch(/HttpOnly/i);
      expect(setCookie).toMatch(/SameSite=Lax/i);
    });

    it('rejects wrong password and unknown email with identical 401 message', async () => {
      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'meera@example.com',
        password: 'WrongPassword123!',
      });
      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'ValidPassword123!',
      });

      expect(wrongPass.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPass.body.message).toBe('Invalid email or password.');
      expect(unknownEmail.body.message).toBe('Invalid email or password.');
    });
  });

  describe('GET /api/auth/me (protected endpoint)', () => {
    it('returns current user when given a valid HTTP-only cookie', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Riya Sharma',
        email: 'riya@example.com',
        password: 'ValidPassword123!',
      });
      const cookiePair = extractCookiePair(reg.headers['set-cookie']);

      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', cookiePair);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toMatchObject({
        name: 'Riya Sharma',
        email: 'riya@example.com',
      });
      expect(response.body.data.user.passwordHash).toBeUndefined();
    });

    it('returns 401 when no auth cookie is provided', async () => {
      const response = await request(app).get('/api/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('returns 401 for an invalid or tampered JWT', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', 'sweety_token=invalid.tampered.token');

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/invalid/i);
    });

    it('returns 401 for an expired JWT', async () => {
      const expiredToken = jwt.sign(
        { sub: crypto.randomUUID() },
        process.env.JWT_SECRET,
        { expiresIn: -10, jwtid: crypto.randomUUID() }
      );

      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', `sweety_token=${expiredToken}`);

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/expired/i);
    });

    it('returns 401 if the user no longer exists in the database', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Temp User',
        email: 'temp@example.com',
        password: 'ValidPassword123!',
      });
      const cookiePair = extractCookiePair(reg.headers['set-cookie']);

      usersById.clear();
      usersByEmail.clear();

      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', cookiePair);

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/no longer exists/i);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('clears the cookie and invalidates the JWT so reusing it fails with 401', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Kabir Joshi',
        email: 'kabir@example.com',
        password: 'ValidPassword123!',
      });
      const cookiePair = extractCookiePair(reg.headers['set-cookie']);

      const beforeLogout = await request(app)
        .get('/api/auth/me')
        .set('Cookie', cookiePair);
      expect(beforeLogout.status).toBe(200);

      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', cookiePair);

      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body.success).toBe(true);
      expect(logoutRes.body.message).toBe('Logout successful.');
      const clearedCookie = extractAuthCookie(logoutRes.headers['set-cookie']);
      expect(clearedCookie).toMatch(/sweety_token=;/);

      const afterLogout = await request(app)
        .get('/api/auth/me')
        .set('Cookie', cookiePair);
      expect(afterLogout.status).toBe(401);
      expect(afterLogout.body.message).toMatch(/invalidated/i);
    });

    it('succeeds idempotently when called without a cookie', async () => {
      const response = await request(app).post('/api/auth/logout');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Centralized error handling', () => {
    it('returns 400 for malformed JSON request bodies', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{ invalid json');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid JSON payload.');
    });
  });
});
