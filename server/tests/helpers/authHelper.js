import request from 'supertest';

export const extractAuthCookie = (setCookieHeader) => {
  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  return cookies.find((cookie) => cookie.startsWith('sweety_token='));
};

export const extractCookiePair = (setCookieHeader) => {
  const cookie = extractAuthCookie(setCookieHeader);
  return cookie ? cookie.split(';')[0] : '';
};

export const registerAndGetSession = async (app, name, email, password = 'StrongPassword123!') => {
  const response = await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
  });

  return {
    response,
    user: response.body.data?.user,
    cookie: extractCookiePair(response.headers['set-cookie']),
    setCookie: extractAuthCookie(response.headers['set-cookie']),
  };
};
