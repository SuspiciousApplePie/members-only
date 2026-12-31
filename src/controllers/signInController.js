import argon2id from "argon2";
import { getUser, getUserByUsername } from "../db/query.js";
import { InternalServerError } from "../errors.js";
import navItems from "../navItems.js";
import { filterAuthNavItems, getActiveUrl, flashObject } from "../utils.js";

async function displaySignInForm(req, res, next) {
  try {
    const user = res.locals.currentUser;
    if (user) {
      req.session.flash = flashObject(
        "error",
        "Please sign out before signing in a new account.",
      );

      return res.redirect("/");
    }
    const errors = req.session.messages;
    const activeUrl = getActiveUrl(navItems);
    res.render("sign-in", {
      user: req.user,
      errors,
      navItems: filterAuthNavItems(activeUrl),
    });
    req.session.messages = [];
  } catch {
    next(new InternalServerError());
  }
}

function signout(req, res, next) {
  req.logout((err) => {
    if (err) {
      next(err);
    }

    res.redirect("sign-in");
  });
}

async function validateLoginForm(username, password, done) {
  try {
    const user = await getUserByUsername(username);
    if (!user) return done(null, false, { message: "Invalid username" });
    if (!(await argon2id.verify(user.password_hash, password))) {
      return done(null, false, { message: "Incorrect password" });
    }
    return done(null, user);
  } catch (e) {
    console.log(e);
    return done(e);
  }
}

async function serialize(user, done) {
  done(null, user.user_id);
}

async function deserialize(id, done) {
  try {
    const user = await getUser(id);
    if (!user) {
      return done(null, false);
    }
    done(null, user);
  } catch (e) {
    done(e);
  }
}

export {
  validateLoginForm,
  serialize,
  deserialize,
  displaySignInForm,
  signout,
};
