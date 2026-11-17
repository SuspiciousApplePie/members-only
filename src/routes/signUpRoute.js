import { Router } from "express";
import {
  displaySignUpForm,
  submitSignUpForm,
} from "../controllers/signUpController.js";

const signInApp = Router();

signInApp.get("/sign-up", displaySignUpForm);
signInApp.post("/sign-up", submitSignUpForm);

export default signInApp;
