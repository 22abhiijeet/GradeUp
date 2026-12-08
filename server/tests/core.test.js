
import { describe, it, expect, vi } from 'vitest';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'x'.repeat(48);
process.env.NODE_ENV = 'test';

// vi.hoisted makes the mock available inside vi.mock().
const { findById } = vi.hoisted(() => ({
  findById: vi.fn(),
}));

vi.mock('../models/User.js', () => ({
  default: {
    findById: (...args) => findById(...args),
  },
}));

const {
  escapeRegex,
  slugify,
} = await import('../utils/helpers.js');

const {
  registerSchema,
  listQuerySchema,
  adminEditSchema,
  uploadSchema,
} = await import('../validators/schemas.js');

const {
  validateFile,
} = await import('../services/fileValidation.js');

const {
  requireAuth,
  requireRole,
  csrfGuard,
  COOKIE_NAME,
} = await import('../middleware/auth.js');

const run = (middleware, req) =>
  new Promise((resolve) => {
    middleware(req, {}, (error) => {
      resolve(error);
    });
  });

const token = (
  sub = '507f1f77bcf86cd799439011',
  secret = process.env.JWT_SECRET
) =>
  jwt.sign(
    {
      sub,
      role: 'admin',
    },
    secret
  );

const PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'
);

const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082',
  'hex'
);

// ----------------------------------------
// HELPERS
// ----------------------------------------

describe('helpers', () => {
  it('escapes regex metacharacters', () => {
    expect(
      escapeRegex('c++ (v2)')
    ).toBe('c\\+\\+ \\(v2\\)');
  });

  it('converts text into a slug', () => {
    expect(
      slugify('AI & ML Basics')
    ).toBe('ai-and-ml-basics');
  });
});

// ----------------------------------------
// VALIDATION
// ----------------------------------------

describe('validation', () => {
  it('rejects weak registration data and unaccepted terms', () => {
    const result = registerSchema.safeParse({
      name: 'A',
      email: 'bad',
      password: 'short',
      acceptTerms: false,
    });

    expect(result.success).toBe(false);
  });

  it('accepts valid registration and ignores a role field', () => {
    const result = registerSchema.parse({
      name: 'Asha',
      email: 'ASHA@Example.com',
      password: 'abcdefg1',
      acceptTerms: true,
      role: 'admin',
    });

    expect(result.email).toBe('asha@example.com');
    expect(result.role).toBeUndefined();
  });

  it('rejects unsupported sort values', () => {
    expect(
      listQuerySchema.safeParse({
        sort: 'price',
      }).success
    ).toBe(false);
  });

  it('rejects MongoDB operator objects in query parameters', () => {
    expect(
      listQuerySchema.safeParse({
        q: {
          $ne: 'x',
        },
      }).success
    ).toBe(false);
  });

  it('rejects oversized pagination limits', () => {
    expect(
      listQuerySchema.safeParse({
        limit: '9999',
      }).success
    ).toBe(false);
  });

  it('parses valid pagination parameters', () => {
    expect(
      listQuerySchema.parse({
        type: 'notes',
        page: '2',
      })
    ).toMatchObject({
      type: 'notes',
      page: 2,
      limit: 12,
    });
  });

  it('rejects non-allowlisted admin edit fields', () => {
    expect(
      adminEditSchema.safeParse({
        title: 'Java Unit 2',
        status: 'published',
      }).success
    ).toBe(false);
  });

  it('accepts an allowed admin title edit', () => {
    expect(
      adminEditSchema.safeParse({
        title: 'Java Unit 2 Notes',
      }).success
    ).toBe(true);
  });

  it('does not accept client-controlled status or contributor fields during upload', () => {
    const result = uploadSchema.parse({
      title: 'Java notes',
      department: 'a'.repeat(24),
      subject: 'b'.repeat(24),
      type: 'notes',
      status: 'published',
      contributor: 'x',
    });

    expect(result.status).toBeUndefined();
    expect(result.contributor).toBeUndefined();
  });
});

// ----------------------------------------
// FILE VALIDATION
// ----------------------------------------

describe('file validation', () => {
  it('accepts a valid PDF file', async () => {
    const result = await validateFile({
      buffer: PDF,
      originalname: 'a.pdf',
    });

    expect(result.format).toBe('pdf');
  });

  it('accepts a valid PNG file', async () => {
    const result = await validateFile({
      buffer: PNG,
      originalname: 'a.png',
    });

    expect(result.format).toBe('png');
  });

  it('rejects an MP4 video', async () => {
    const mp4 = Buffer.concat([
      Buffer.from([0, 0, 0, 0x18]),
      Buffer.from('ftypmp42'),
      Buffer.alloc(32),
    ]);

    await expect(
      validateFile({
        buffer: mp4,
        originalname: 'clip.mp4',
      })
    ).rejects.toMatchObject({
      status: 415,
    });
  });

  it('rejects extension and content mismatches', async () => {
    await expect(
      validateFile({
        buffer: PDF,
        originalname: 'a.png',
      })
    ).rejects.toMatchObject({
      status: 415,
    });
  });

  it('rejects unknown file content', async () => {
    await expect(
      validateFile({
        buffer: Buffer.from('just text'),
        originalname: 'a.pdf',
      })
    ).rejects.toMatchObject({
      status: 415,
    });
  });
});

// ----------------------------------------
// AUTHENTICATION MIDDLEWARE
// ----------------------------------------

describe('auth middleware', () => {
  it('returns 401 without an authentication cookie', async () => {
    const error = await run(
      requireAuth,
      {
        cookies: {},
      }
    );

    expect(error).toMatchObject({
      status: 401,
    });
  });

  it('rejects a token signed with another secret', async () => {
    const error = await run(
      requireAuth,
      {
        cookies: {
          [COOKIE_NAME]: token(
            undefined,
            'y'.repeat(48)
          ),
        },
      }
    );

    expect(error).toMatchObject({
      status: 401,
    });
  });

  it('does not grant admin access from a forged JWT role', async () => {
    findById.mockResolvedValueOnce({
      status: 'active',
      role: 'student',
    });

    const req = {
      cookies: {
        [COOKIE_NAME]: token(),
      },
    };

    const authError = await run(
      requireAuth,
      req
    );

    expect(authError).toBeUndefined();

    const roleError = await run(
      requireRole('admin'),
      req
    );

    expect(roleError).toMatchObject({
      status: 403,
    });
  });

  it('allows an actual admin through the role gate', async () => {
    findById.mockResolvedValueOnce({
      status: 'active',
      role: 'admin',
    });

    const req = {
      cookies: {
        [COOKIE_NAME]: token(),
      },
    };

    const authError = await run(
      requireAuth,
      req
    );

    expect(authError).toBeUndefined();

    const roleError = await run(
      requireRole('admin'),
      req
    );

    expect(roleError).toBeUndefined();
  });

  it('rejects suspended users', async () => {
    findById.mockResolvedValueOnce({
      status: 'suspended',
      role: 'student',
    });

    const error = await run(
      requireAuth,
      {
        cookies: {
          [COOKIE_NAME]: token(),
        },
      }
    );

    expect(error).toMatchObject({
      status: 401,
    });
  });

  it('blocks unsafe requests without the CSRF header', async () => {
    const error = await run(
      csrfGuard,
      {
        method: 'POST',
        get: () => undefined,
      }
    );

    expect(error).toMatchObject({
      status: 403,
    });
  });

  it('allows unsafe requests with the expected CSRF header', async () => {
    const error = await run(
      csrfGuard,
      {
        method: 'POST',
        get: () => 'gradeup',
      }
    );

    expect(error).toBeUndefined();
  });

  it('allows safe GET requests without a CSRF header', async () => {
    const error = await run(
      csrfGuard,
      {
        method: 'GET',
        get: () => undefined,
      }
    );

    expect(error).toBeUndefined();
  });
});
