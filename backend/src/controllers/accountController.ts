import { Request, Response } from "express";
import { accountService } from "../services/accountService";

export const accountController = {
  async balance(_req: Request, res: Response) {
    const credits = await accountService.getBalance();
    res.json({ credits });
  },
};
