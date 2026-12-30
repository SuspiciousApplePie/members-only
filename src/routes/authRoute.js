import { Router } from "express";
import {
  displaySignUpForm,
  submitSignUpForm,
} from "../controllers/signUpController.js";

import { displaySignInForm, signout } from "../controllers/signInController.js";

import passport from "passport";

const authApp = Router();

authApp.get("/sign-up", displaySignUpForm);
authApp.post("/sign-up", submitSignUpForm);
authApp.get("/sign-in", displaySignInForm);
authApp.post(
  "/sign-in",
  passport.authenticate("local", {
    successRedirect: "/messages#latest",
    failureRedirect: "/sign-in",
    failureMessage: true,
    badRequestMessage: "Username and password field cannot be empty",
  }),
);
authApp.post("/sign-out", signout);

export default authApp;
