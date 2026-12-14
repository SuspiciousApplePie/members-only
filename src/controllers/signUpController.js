import { checkUsername, createNewUser } from "../db/query.js";
import { PageNotFound, BadRequest, Conflict } from "../errors.js";
import { body, matchedData, validationResult } from "express-validator";
import { filterAuthNavItems, getActiveUrl } from "../utils.js";
import navItems from "../navItems.js";

const validateSignInData = [
  body("username")
    .notEmpty()
    .withMessage("Username name cannot be empty")
    .bail()
    .isLength({ min: 1, max: 255 })
    .withMessage("Username name can only contain 1-255 characters")
    .custom(async (value) => {
      const isUnique = await checkUsername(value);
      if (!isUnique) throw new Error("Username is already in use");
    }),
  body("fname")
    .notEmpty()
    .withMessage("First name cannot be empty")
    .bail()
    .isLength({ min: 1, max: 255 })
    .withMessage("First name can only contain 1-255 characters"),
  body("lname")
    .notEmpty()
    .withMessage("Last name cannot be empty")
    .bail()
    .isLength({ min: 1, max: 255 })
    .withMessage("Last name can only contain 1-255 characters"),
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
      req.session.flash = "Please log out first before making a new account.";
      return res.redirect("/");
    }
    const activeUrl = getActiveUrl(navItems);
    res.render("sign-up", {
      navItems: filterAuthNavItems(activeUrl),
    });
  } catch (e) {
    if (e instanceof Conflict || e instanceof BadRequest) {
      return next(e);
    }
    next(new PageNotFound("Page not found"));
  }
}

const submitSignUpForm = [
  validateSignInData,
  async (req, res, next) => {
    try {
      const user = res.locals.currentUser;
      if (user) {
        req.session.flash = "Please log out first before making a new account.";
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
      req.session.flash = "Account is successfully created";
      res.redirect("/sign-in");
    } catch (e) {
      if (e instanceof BadRequest || e instanceof Conflict) {
        return next(e);
      }
      next(new PageNotFound("Page not found"));
    }
  },
];

export { displaySignUpForm, submitSignUpForm };
