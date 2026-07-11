import jwt from 'jsonwebtoken';

// Verifies the Bearer token using the shared HS256 secret. On success attaches
// the decoded payload to req.user; otherwise responds 401.
export function authMiddleware(secret) {
  return (req, res, next) => {
    const header = req.get('authorization') || '';
    const [scheme, token] = header.split(' ');

    if (!token || scheme.toLowerCase() !== 'bearer') {
      return res.status(401).json({ error: 'missing or malformed Authorization header' });
    }

    try {
      req.user = jwt.verify(token, secret, { algorithms: ['HS256'] });
      next();
    } catch {
      return res.status(401).json({ error: 'invalid or expired token' });
    }
  };
}
