import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import { clearRevokedTokens } from '../src/utils/tokenBlacklist.js';
import { closeDatabase, prisma, resetDatabase } from './helpers/testDb.js';
import {
  extractAuthCookie,
  extractCookiePair,
  registerAndGetSession,
} from './helpers/authHelper.js';

describe('Authentication Integration Tests (/api/auth)', () => {
  beforeEach(async () => {
    clearRevokedTokens();
    await resetDatabase();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('registers a user, normalizes email, hashes password with bcrypt, sets HTTP-only cookie, and omits passwordHash', async () => {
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
      expect(response.body.data.user.passwordHash).toBeUndefined();
      expect(response.body.data.token).toBeUndefined();

      const setCookie = extractAuthCookie(response.headers['set-cookie']);
      expect(setCookie).toMatch(/HttpOnly/i);
      expect(setCookie).toMatch(/SameSite=Lax/i);

      const stored = await prisma.user.findUnique({
        where: { email: 'aarav.mehta@example.com' },
      });
      expect(stored).not.toBeNull();
      expect(stored.passwordHash).not.toBe('StrongPassword123!');
      expect(await bcrypt.compare('StrongPassword123!', stored.passwordHash)).toBe(true);
    });

    it('rejects duplicate email registration (case-insensitive) with 409', async () => {
      await registerAndGetSession(app, 'Aarav', 'aarav@example.com');

      const duplicate = await request(app).post('/api/auth/register').send({
        name: 'Aarav Duplicate',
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
      expect(response.body.errors).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'password' })])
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
      expect(response.body.errors.map((e) => e.field)).toEqual(
        expect.arrayContaining(['name', 'email'])
      );
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await registerAndGetSession(app, 'Meera Patel', 'meera@example.com', 'ValidPassword123!');
    });

    it('logs in with normalized email, sets HTTP-only cookie, and omits passwordHash', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: '  MEERA@EXAMPLE.COM ',
        password: 'ValidPassword123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe('meera@example.com');
      expect(response.body.data.user.passwordHash).toBeUndefined();

      const setCookie = extractAuthCookie(response.headers['set-cookie']);
      expect(setCookie).toMatch(/HttpOnly/i);
      expect(setCookie).toMatch(/SameSite=Lax/i);
    });

    it('rejects incorrect password and unknown email with identical 401 message', async () => {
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

  describe('GET /api/auth/me (protected route)', () => {
    it('returns authenticated user when a valid cookie is sent', async () => {
      const session = await registerAndGetSession(app, 'Riya Sharma', 'riya@example.com');

      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', session.cookie);

      expect(response.status).toBe(200);
      expect(response.body.data.user).toMatchObject({
        name: 'Riya Sharma',
        email: 'riya@example.com',
      });
      expect(response.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects unauthenticated access with 401', async () => {
      const response = await request(app).get('/api/auth/me');
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects tampered and expired JWT cookies with 401', async () => {
      const tampered = await request(app)
        .get('/api/auth/me')
        .set('Cookie', 'sweety_token=invalid.tampered.token');
      expect(tampered.status).toBe(401);

      const expiredToken = jwt.sign(
        { sub: crypto.randomUUID() },
        process.env.JWT_SECRET,
        { expiresIn: -10, jwtid: crypto.randomUUID() }
      );
      const expired = await request(app)
        .get('/api/auth/me')
        .set('Cookie', `sweety_token=${expiredToken}`);
      expect(expired.status).toBe(401);
      expect(expired.body.message).toMatch(/expired/i);
    });

    it('rejects cookie belonging to a deleted user with 401', async () => {
      const session = await registerAndGetSession(app, 'Temp User', 'temp@example.com');
      await prisma.user.delete({ where: { id: session.user.id } });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', session.cookie);

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/no longer exists/i);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('clears the cookie and invalidates the JWT server-side', async () => {
      const session = await registerAndGetSession(app, 'Kabir Joshi', 'kabir@example.com');

      const before = await request(app).get('/api/auth/me').set('Cookie', session.cookie);
      expect(before.status).toBe(200);

      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', session.cookie);
      expect(logoutRes.status).toBe(200);
      expect(extractAuthCookie(logoutRes.headers['set-cookie'])).toMatch(/sweety_token=;/);

      const after = await request(app).get('/api/auth/me').set('Cookie', session.cookie);
      expect(after.status).toBe(401);
      expect(after.body.message).toMatch(/invalidated/i);
    });

    it('succeeds idempotently without a cookie', async () => {
      const response = await request(app).post('/api/auth/logout');
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Error handling', () => {
    it('returns 400 for malformed JSON body', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{ invalid json');

      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Invalid JSON payload.');
    });
  });
});
