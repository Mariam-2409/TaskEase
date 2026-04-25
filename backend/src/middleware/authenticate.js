import { prisma } from '../lib/prisma.js';
import { verifyToken } from '../lib/auth.js';
import { ApiError, asyncHandler } from '../lib/api.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Missing or invalid authorization header');
  }

  const token = header.slice('Bearer '.length);

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'INVALID_TOKEN', 'Token is invalid or expired');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      username: true,
    },
  });

  if (!user) {
    throw new ApiError(401, 'USER_NOT_FOUND', 'User no longer exists');
  }

  req.user = user;
  next();
});
