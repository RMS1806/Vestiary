import { Request, Response } from "express";
import { stylingAgentService } from "../services/stylingAgentService";

export const chatController = {
  async start(_req: Request, res: Response) {
    const chat = await stylingAgentService.startChat();
    res.status(201).json(chat);
  },

  async list(_req: Request, res: Response) {
    const chats = await stylingAgentService.listChats();
    res.json(chats);
  },

  async get(req: Request, res: Response) {
    const chat = await stylingAgentService.getChat(req.params.id);
    if (!chat) return res.status(404).json({ error: "Chat not found" });
    res.json(chat);
  },

  async postMessage(req: Request, res: Response) {
    const { content } = req.body as { content?: string };
    if (!content) return res.status(400).json({ error: "content is required" });
    const result = await stylingAgentService.postMessage(req.params.id, content);
    res.json(result);
  },

  async remove(req: Request, res: Response) {
    await stylingAgentService.deleteChat(req.params.id);
    res.status(204).send();
  },
};
