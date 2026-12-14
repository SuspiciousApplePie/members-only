import express from "express";
import process from "node:process";
import path from "node:path";
import messageApp from "./routes/messagesRoute.js";
import { PageNotFound } from "./errors.js";
import session from "express-session";
import passport from "passport";
import authApp from "./routes/authRoute.js";
import { Strategy as LocalStrategy } from "passport-local";
import {
  validateLoginForm,
  serialize,
  deserialize,
} from "./controllers/signInController.js";
import navItems from "./navItems.js";

const PORT = process.env.PORT || 3000;
const app = express();
const assetPath = path.join(import.meta.dirname, "../public");
app.use(express.static(assetPath));
app.set("views", path.join(import.meta.dirname, "views"));
app.set("view engine", "ejs");

app.use(
  session({
    secret: process.env.SECRET,
    resave: false,
    saveUninitialized: false,
  }),
);

app.use(passport.session());
app.use(express.urlencoded({ extended: true }));

passport.use(new LocalStrategy(validateLoginForm));
passport.serializeUser(serialize);
passport.deserializeUser(deserialize);

app.use((req, res, next) => {
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  res.locals.currentUser = req.user;
  next();
});

app.use("/", authApp);
app.use("/", messageApp);
app.use((req, res, next) => {
  next(new PageNotFound("Page not found"));
});

// eslint-disable-next-line
app.use((err, req, res, next) => {
  console.log(err);
  const statusCode = err.statusCode ? err.statusCode : 500;
  const message = statusCode === 500 ? "Something went wrong" : err.message;
  res.status(statusCode).render("404", { statusCode, message, navItems });
});

app.listen(PORT, (error) => {
  if (error) {
    throw error;
  }
  // eslint-disable-next-line
  console.log(`Listening to PORT ${PORT}`);
});
