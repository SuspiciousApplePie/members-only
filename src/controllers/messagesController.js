import {
  deleteMessageDB,
  getMessageById,
  getMessages,
  getUser,
  insertMessage,
  updateUserRoleToMember,
} from "../db/query.js";
import {
  PageNotFound,
  NotAuthorized,
  BadRequest,
  Conflict,
} from "../errors.js";
import { format } from "date-fns";
import { body, matchedData, validationResult } from "express-validator";
import argon2 from "argon2";
import navItems from "../navItems.js";
import { getActiveUrl, filterAuthNavItems } from "../utils.js";

const VALID_ROLES = new Set(["Admin", "Member"]);
const ADMIN = "Admin";

const errorMessage = {
  TEXT_LIMIT: "Text message must be only 1-2000 characters",
  TITLE_LIMIT: "Text message must be only 1-255 characters",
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
    const currentUser = res.locals.currentUser;
    const messages = await getMessages();
    if (!currentUser)
      throw new Conflict("Please sign in first to view the messages");
    const user = await getUser(currentUser.user_id);
    if (!user) throw new Conflict("Please sign in first to view the messages");
    const isMember = VALID_ROLES.has(user.role);
    const isAdmin = ADMIN === user.role;
    res.render("messages", {
      messages,
      user,
      isMember,
      isAdmin,
      format,
      navItems: getActiveUrl(navItems, req.originalUrl),
    });
  } catch (e) {
    if (e instanceof BadRequest || e instanceof Conflict) {
      return next(e);
    }
    next(new PageNotFound("Page not found"));
  }
}

async function displayMessageForm(req, res, next) {
  try {
    const currentUser = res.locals.currentUser;
    if (!currentUser)
      throw new Conflict("Please sign in first to send message");
    const user = await getUser(currentUser.user_id);
    if (!user) throw new Conflict("Please sign in first to send message");
    const isMember = VALID_ROLES.has(user.role);
    if (!isMember) throw new NotAuthorized("You are not a member of the board");
    res.render("new-message", { user, navItems });
  } catch (e) {
    if (
      e instanceof BadRequest ||
      e instanceof NotAuthorized ||
      e instanceof Conflict
    ) {
      return next(e);
    }
    next(new PageNotFound("Page not found"));
  }
}

const sendMessage = [
  validateMessage,
  async (req, res, next) => {
    try {
      const currentUser = res.locals.currentUser;
      if (!currentUser)
        throw new Conflict("Please sign in first to send message");
      const user = await getUser(currentUser.user_id);
      if (!user) throw new NotAuthorized("You are not a member of the board");
      const isMember = VALID_ROLES.has(user.role);
      if (!isMember)
        throw new NotAuthorized("You are not a member of the board");
      const errors = validationResult(req);

      if (!errors.isEmpty()) {
        return res.render("new-message", { user, errors: errors.array() });
      }

      const { title, "new-message": newMessage } = matchedData(req);
      await insertMessage({ id: currentUser.user_id, title, newMessage });
      res.redirect("/messages");
    } catch (e) {
      if (
        e instanceof BadRequest ||
        e instanceof NotAuthorized ||
        e instanceof Conflict
      ) {
        return next(e);
      }
      next(new PageNotFound("Page not found"));
    }
  },
];

async function displayDeleteForm(req, res, next) {
  try {
    const currentUser = res.locals.currentUser;
    if (!currentUser)
      throw new Conflict("Please sign in first to delete message");
    const user = await getUser(currentUser.user_id);
    if (!user) throw new NotAuthorized("You are not a member of the board");
    const isAdmin = ADMIN === user.role;
    if (!isAdmin) throw new NotAuthorized("You are not an admin of this board");
    const message = await getMessageById(req.params.msgId);
    if (!message) throw new BadRequest("Message does not exist");
    res.render("delete-msg", {
      message,
      navItems,
      msgId: req.params.msgId,
    });
  } catch (e) {
    if (
      e instanceof BadRequest ||
      e instanceof NotAuthorized ||
      e instanceof Conflict
    ) {
      return next(e);
    }
    next(new PageNotFound("Page not found"));
  }
}

async function deleteMessage(req, res, next) {
  try {
    const currentUser = res.locals.currentUser;
    if (!currentUser)
      throw new Conflict("Please sign in first to delete message");
    const user = await getUser(currentUser.user_id);
    if (!user) throw new Conflict("Please sign in first to delete message");
    const isAdmin = ADMIN === user.role;
    if (!isAdmin) throw new NotAuthorized("You are not an admin of this board");
    await deleteMessageDB(req.params.msgId);
    res.redirect("/messages");
  } catch (e) {
    if (
      e instanceof BadRequest ||
      e instanceof NotAuthorized ||
      e instanceof Conflict
    ) {
      return next(e);
    }
    next(new PageNotFound("Page not found"));
  }
}

async function displayHome(req, res, next) {
  try {
    const currentUser = res.locals.currentUser;
    if (!currentUser) throw new Conflict("Please sign in first");
    const user = await getUser(currentUser.user_id);
    if (!user) throw new Conflict("Please sign in first");
    res.render("index", { navItems: getActiveUrl(navItems, req.originalUrl) });
  } catch (e) {
    if (e instanceof Conflict) {
      return next(e);
    }
    next(new PageNotFound("Page not found"));
  }
}

async function displayJoinForm(req, res, next) {
  try {
    const currentUser = res.locals.currentUser;
    const user = await getUser(currentUser.user_id);
    if (!currentUser || !user) throw new Conflict("Please sign in first");
    const isGuest = !VALID_ROLES.has(user.role);
    if (!isGuest)
      throw new NotAuthorized("You are already member of the board");
    res.render("join-board", {
      navItems: getActiveUrl(navItems, req.originalUrl),
    });
  } catch (e) {
    if (
      e instanceof Conflict ||
      e instanceof NotAuthorized ||
      e instanceof BadRequest
    ) {
      return next(e);
    }
    next(new PageNotFound("Page not found"));
  }
}

const addUserToBoard = [
  validatePassPhrase,
  async (req, res, next) => {
    try {
      const currentUser = res.locals.currentUser;
      const user = await getUser(currentUser.user_id);
      if (!currentUser || !user) throw new Conflict("Please sign in first");
      const isGuest = !VALID_ROLES.has(user.role);
      if (!isGuest)
        throw new NotAuthorized("You are already member of the board");
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.render("join-board", { errors: errors.array() });
      }

      await updateUserRoleToMember(user.user_id);
      res.redirect("/messages");
    } catch (e) {
      if (
        e instanceof BadRequest ||
        e instanceof NotAuthorized ||
        e instanceof Conflict
      ) {
        return next(e);
      }
      next(new PageNotFound("Page not found"));
    }
  },
];

function getActiveUrl(navItems, currentURL) {
  return navItems.map((navItem) => {
    if (navItem.link === currentURL) {
      return { ...navItem, active: true };
    } else {
      return navItem;
    }
  });
}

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
