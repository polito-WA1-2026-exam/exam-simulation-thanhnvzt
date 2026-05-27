import express from 'express';
import passport from '../auth.mjs';

const router = express.Router();

router.post('/', (req, res, next) => {
  const { username, password } = req.body ?? {};

  if (typeof username !== 'string' || username.trim() === '' || typeof password !== 'string' || password === '') {
    return res.status(400).json({
      error: 'INVALID_CREDENTIALS_BODY',
      message: 'Username and password are required.',
    });
  }

  return passport.authenticate('local', (err, user) => {
    if (err) return next(err);
    if (!user) {
      return res.status(401).json({
        error: 'LOGIN_FAILED',
        message: 'Invalid username or password.',
      });
    }

    return req.login(user, (loginErr) => {
      if (loginErr) return next(loginErr);
      return res.status(201).json(user);
    });
  })(req, res, next);
});

router.get('/current', (req, res) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({
      error: 'AUTH_REQUIRED',
      message: 'Authentication is required.',
    });
  }

  return res.json(req.user);
});

router.delete('/current', (req, res, next) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(204).end();
  }

  return req.logout((err) => {
    if (err) return next(err);
    return req.session.destroy((destroyErr) => {
      if (destroyErr) return next(destroyErr);
      res.clearCookie('connect.sid');
      return res.status(204).end();
    });
  });
});

export default router;
