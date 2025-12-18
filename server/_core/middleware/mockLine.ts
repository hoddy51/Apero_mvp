import { RequestHandler } from 'express';

const mockLineMiddleware: RequestHandler = (req, _res, next) => {
  if (process.env.DISABLE_LINE === 'true') {
    (req as any).user = {
      id: 'local_test_user',
      displayName: 'Local Test',
      lineId: 'U_LOCAL_TEST',
      roles: ['tester'],
    };
  }
  next();
};

export default mockLineMiddleware;
