import { Request, Response } from "express";
import { authService } from "../services/authService";

export const authController = {
  login(req: Request, res: Response) {
    const { username, password } = req.body ?? {};
    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Username and password are required." });
    }

    const token = authService.login(username, password);
    if (!token) {
      return res.status(401).json({ error: "Those credentials don't match." });
    }

    res.json({ token });
  },
};
