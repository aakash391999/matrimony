import { NextFunction, Request, Response } from 'express';
import {
  loginMember,
  registerMember,
  RegisterMemberInput,
  LoginMemberInput,
} from '../../services/member/auth.service.js';

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as RegisterMemberInput;
    const result = await registerMember(body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as LoginMemberInput;
    const result = await loginMember(body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
