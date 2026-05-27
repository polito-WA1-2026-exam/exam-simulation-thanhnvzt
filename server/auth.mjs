import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { getUserById, getUserByUsername, toSafeUser } from './dao/users-dao.mjs';
import { verifyPassword } from './services/passwords.mjs';

export function configurePassport() {
  passport.use(new LocalStrategy(async (username, password, done) => {
    try {
      const user = await getUserByUsername(username);
      if (!user || !verifyPassword(password, user.password_salt, user.password_hash)) {
        return done(null, false, { message: 'Invalid username or password.' });
      }

      return done(null, toSafeUser(user));
    } catch (err) {
      return done(err);
    }
  }));

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id, done) => {
    try {
      const user = await getUserById(id);
      if (!user) return done(null, false);
      return done(null, toSafeUser(user));
    } catch (err) {
      return done(err);
    }
  });
}

export default passport;
