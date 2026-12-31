import { checkUsername, createNewUser } from "../db/query.js";
import { InternalServerError } from "../errors.js";
import { body, matchedData, validationResult } from "express-validator";
import { filterAuthNavItems, getActiveUrl, flashObject } from "../utils.js";
import navItems from "../navItems.js";

const filterNameRegex = /^[\p{L}\p{M}' .\-]+$/u;
const validateSignInData = [
  body("username")
    .trim()
    .toLowerCase()
    .matches(/^[a-zA-Z0-9_]{3,20}$/)
    .withMessage(
      "Username must be 3–20 characters using letters, numbers, and underscore",
    )
    .custom(async (value) => {
      const isUnique = await checkUsername(value);
      if (!isUnique) throw new Error("Username is already in use");
    }),
  body("fname")
    .trim()
    .customSanitizer((value) => value.replace(/\s+/g, " "))
    .notEmpty()
    .withMessage("First name cannot be empty")
    .bail()
    .isLength({ min: 1, max: 50 })
    .withMessage("First name can only contain 1-50 characters")
    .bail()
    .matches(filterNameRegex)
    .withMessage("First name is not valid"),
  body("lname")
    .trim()
    .customSanitizer((value) => value.replace(/\s+/g, " "))
    .notEmpty()
    .withMessage("Last name cannot be empty")
    .bail()
    .isLength({ min: 1, max: 50 })
    .withMessage("Last name can only contain 1-50 characters")
    .matches(filterNameRegex)
    .withMessage("Last name is not valid"),
  body("password")
    .notEmpty()
    .withMessage("Password name cannot be empty")
    .bail()
    .isLength({ min: 8 })
    .withMessage("Password should be at least 8 characters"),
  body("confirm-pw")
    .notEmpty()
    .withMessage("Confirm password cannot be empty")
    .bail()
    .isLength({ min: 8 })
    .withMessage("Password should be at least 8 characters")
    .bail()
    .custom((value, { req }) => {
      if (req.body.password !== value) {
        throw new Error("Password does not match");
      }
      return true;
    }),
];

async function displaySignUpForm(req, res, next) {
  try {
    const user = res.locals.currentUser;
    if (user) {
      req.session.flash = flashObject(
        "error",
        "Please log out first before making a new account.",
      );
      return res.redirect("/");
    }
    const activeUrl = getActiveUrl(navItems);
    res.render("sign-up", {
      navItems: filterAuthNavItems(activeUrl),
    });
  } catch {
    next(new InternalServerError());
  }
}

const submitSignUpForm = [
  validateSignInData,
  async (req, res, next) => {
    try {
      const user = res.locals.currentUser;
      if (user) {
        req.session.flash = flashObject(
          "error",
          "Please log out first before making a new account.",
        );
        return res.redirect("/");
      }

      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        const activeUrl = getActiveUrl(navItems);
        return res.render("sign-up", {
          errors: errors.array(),
          navItems: filterAuthNavItems(activeUrl),
        });
      }
      const { username, fname, lname, password } = matchedData(req);
      await createNewUser(username, fname, lname, password);
      req.session.flash = flashObject(
        "success",
        "Account successfully created.",
      );
      res.redirect("/sign-in");
    } catch (e) {
      console.log(e);
      next(new InternalServerError());
    }
  },
];

export { displaySignUpForm, submitSignUpForm };
