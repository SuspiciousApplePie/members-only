import { Router } from "express";
import {
  displayMessages,
  displayMessageForm,
  sendMessage,
  displayDeleteForm,
  deleteMessage,
  displayHome,
  displayJoinForm,
  addUserToBoard,
} from "../controllers/messagesController.js";
const messageApp = Router();

messageApp.get("/", displayHome);
messageApp.get("/messages", displayMessages);
messageApp.get("/messages/new", displayMessageForm);
messageApp.post("/messages/new", sendMessage);
messageApp.get("/messages/delete/:msgId", displayDeleteForm);
messageApp.post("/messages/delete/:msgId", deleteMessage);
messageApp.get("/join", displayJoinForm);
messageApp.post("/join", addUserToBoard);

export default messageApp;
