import { Router } from 'express';
import { authRouter } from './auth.routes.js';
import { interestRouter } from './interest.routes.js';
import { profileRouter } from './profile.routes.js';
import { searchRouter } from './search.routes.js';

export const memberRouter: Router = Router();

memberRouter.use('/auth', authRouter);
memberRouter.use('/profile', profileRouter);
memberRouter.use('/', searchRouter);
memberRouter.use('/interests', interestRouter);

export { authRouter, profileRouter, searchRouter, interestRouter };
