import {
  deleteMessageDB,
  getMessageById,
  getMessages,
  insertMessage,
  updateUserRoleToMember,
} from "../db/query.js";
import { InternalServerError } from "../errors.js";
import { format } from "date-fns";
import { body, matchedData, validationResult } from "express-validator";
import argon2 from "argon2";
import navItems from "../navItems.js";
import { getActiveUrl, filterAuthNavItems, flashObject } from "../utils.js";

const VALID_ROLES = new Set(["Admin", "Member"]);
const ADMIN = "Admin";

const errorMessage = {
  TEXT_LIMIT: "Message must be only 1-2000 characters",
  TITLE_LIMIT: "Title must be only 1-255 characters",
};

const validateMessage = [
  body("title")
    .trim()
    .isLength({ min: 1, max: 255 })
    .withMessage(errorMessage.TITLE_LIMIT),
  body("new-message")
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage(errorMessage.TEXT_LIMIT),
];

const validatePassPhrase = [
  body("join-code")
    .trim()
    .isLength({ min: 1 })
    .withMessage("Password field must not be empty")
    .bail()
    .custom(async (value) => {
      const isCorrectPass = await argon2.verify(
        process.env.MEMBER_SECRET_KEY,
        value,
      );
      if (!isCorrectPass) {
        throw new Error("Incorrect Password");
      }
    }),
];

async function displayMessages(req, res, next) {
  try {
    const user = res.locals.currentUser;
    const messages = await getMessages();
    if (!user) {
      req.session.flash = flashObject(
        "error",
        "Please sign in to your account first.",
      );
      return res.redirect("/sign-in");
    }

    const isMember = VALID_ROLES.has(user.role);
    const isAdmin = ADMIN === user.role;
    res.render("messages", {
      messages,
      user,
      isMember,
      isAdmin,
      format,
      navItems: getActiveUrl(navItems, req.originalUrl + "#latest"),
    });
  } catch (e) {
    console.log(e);
    next(new InternalServerError());
  }
}

async function displayMessageForm(req, res, next) {
  try {
    const user = res.locals.currentUser;
    if (!user) {
      req.session.flash = flashObject(
        "error",
        "Please sign in to your account first.",
      );
      return res.redirect("/sign-in");
    }
    const isMember = VALID_ROLES.has(user.role);
    if (!isMember) {
      req.session.flash = flashObject(
        "error",
        "You have to be a member of the board.",
      );
      return res.redirect("/messages#latest");
    }
    res.render("new-message", { user, navItems });
  } catch {
    next(new InternalServerError());
  }
}

const sendMessage = [
  validateMessage,
  async (req, res, next) => {
    try {
      const user = res.locals.currentUser;
      if (!user) {
        req.session.flash = flashObject(
          "error",
          "Please sign in to your account first.",
        );
        return res.redirect("/sign-in");
      }
      const isMember = VALID_ROLES.has(user.role);
      if (!isMember) {
        req.session.flash = flashObject(
          "error",
          "You have to be a member of the board.",
        );
        return res.redirect("/messages#latest");
      }
      const errors = validationResult(req);

      if (!errors.isEmpty()) {
        return res.render("new-message", {
          user,
          errors: errors.array(),
          navItems,
        });
      }

      const { title, "new-message": newMessage } = matchedData(req);
      await insertMessage({ id: user.user_id, title, newMessage });
      res.redirect("/messages#latest");
    } catch {
      next(new InternalServerError());
    }
  },
];

async function displayDeleteForm(req, res, next) {
  try {
    const user = res.locals.currentUser;
    if (!user) {
      req.session.flash = flashObject(
        "error",
        "Please sign in to your account first.",
      );
      return res.redirect("/sign-in");
    }

    const isAdmin = ADMIN === user.role;
    if (!isAdmin) {
      req.session.flash = flashObject(
        "error",
        "You are not authorized to perform this operation.",
      );
      return res.redirect("/messages");
    }
    const message = await getMessageById(req.params.msgId);
    if (!message) {
      req.session.flash = "Message not found";
      return res.redirect("/messages");
    }

    res.render("delete-msg", {
      message,
      navItems,
      msgId: req.params.msgId,
    });
  } catch {
    next(new InternalServerError());
  }
}

async function deleteMessage(req, res, next) {
  try {
    const user = res.locals.currentUser;
    if (!user) {
      req.session.flash = flashObject(
        "error",
        "Please sign in to your account first.",
      );
      return res.redirect("/sign-in");
    }

    const isAdmin = ADMIN === user.role;
    if (!isAdmin) {
      req.session.flash = flashObject(
        "error",
        "You are not authorized to perform this operation.",
      );
      return res.redirect("/messages");
    }
    await deleteMessageDB(req.params.msgId);
    req.session.flash = flashObject(
      "success",
      "Message is successfully deleted.",
    );
    res.redirect("/messages");
  } catch {
    next(new InternalServerError());
  }
}

async function displayHome(req, res, next) {
  try {
    const user = res.locals.currentUser;
    const activeUrl = getActiveUrl(navItems, req.originalUrl);
    if (!user) {
      res.render("index", {
        navItems: filterAuthNavItems(activeUrl),
      });
    } else {
      res.render("index", {
        navItems: activeUrl,
      });
    }
  } catch {
    next(new InternalServerError());
  }
}

async function displayJoinForm(req, res, next) {
  try {
    const user = res.locals.currentUser;
    if (!user) {
      req.session.flash = flashObject(
        "error",
        "Please sign in to your account first.",
      );
      return res.redirect("/sign-in");
    }

    const isGuest = !VALID_ROLES.has(user.role);
    if (!isGuest) {
      req.session.flash = flashObject(
        "error",
        "You are already member of the board.",
      );
      return res.redirect("/messages");
    }
    res.render("join-board", {
      navItems: getActiveUrl(navItems, req.originalUrl),
    });
  } catch {
    next(new InternalServerError());
  }
}

const addUserToBoard = [
  validatePassPhrase,
  async (req, res, next) => {
    try {
      const user = res.locals.currentUser;
      if (!user) {
        req.session.flash = flashObject(
          "error",
          "Please sign in to your account first.",
        );
        return res.redirect("/sign-in");
      }

      const isGuest = !VALID_ROLES.has(user.role);
      if (!isGuest) {
        req.session.flash = flashObject(
          "error",
          "You are already member of the board.",
        );
        return res.redirect("/messages");
      }
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.render("join-board", { errors: errors.array(), navItems });
      }

      await updateUserRoleToMember(user.user_id);
      req.session.flash = flashObject(
        "success",
        "You have successfully joined the board.",
      );
      res.redirect("/messages#latest");
    } catch {
      next(new InternalServerError());
    }
  },
];

export {
  displayMessages,
  displayMessageForm,
  sendMessage,
  displayDeleteForm,
  deleteMessage,
  displayHome,
  displayJoinForm,
  addUserToBoard,
};
