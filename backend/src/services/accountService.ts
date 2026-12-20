import { clothsyClient } from "../integrations/clothsyClient";

export const accountService = {
  getBalance() {
    return clothsyClient.getAccount().then((account) => account.credits);
  },

  /** Refuses a render chain upfront if the balance can't cover its worst-case cost. */
  async canAfford(uncachedStepsUpperBound: number): Promise<boolean> {
    const credits = await this.getBalance();
    return credits >= uncachedStepsUpperBound;
  },
};
