
import { describe, it, expect } from 'vitest';
import request from 'supertest';

process.env.JWT_SECRET = 'x'.repeat(48);
process.env.NODE_ENV = 'test';

const { createApp } = await import('../app.js');

const app = createApp();

describe('HTTP surface (no database needed)', () => {
  it('returns a successful health check', async () => {
    const response = await request(app)
      .get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ok');
  });

  it('rejects POST without a CSRF header', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({});

    expect(response.status).toBe(403);
  });

  it('requires authentication for admin API', async () => {
    const response = await request(app)
      .get('/api/admin/dashboard');

    expect(response.status).toBe(401);
  });

  it('requires authentication for contributor API', async () => {
    const response = await request(app)
      .get('/api/contributor/resources');

    expect(response.status).toBe(401);
  });

  it('rejects invalid public query parameters', async () => {
    const response = await request(app)
      .get('/api/resources?sort=hack');

    expect(response.status).toBe(400);
  });

  it('returns JSON 404 for an unknown route', async () => {
    const response = await request(app)
      .get('/api/no-such-route');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
