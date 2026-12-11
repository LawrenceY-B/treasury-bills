import puppeteer, { Page } from "puppeteer";
import { IRates } from "../interfaces/rates.interface";

const BOG_URL = "https://www.bog.gov.gh/treasury-and-the-markets/treasury-bill-rates/";
// The BoG site is sometimes slower than Puppeteer's 30s default.
const PAGE_TIMEOUT_MS = 90_000;
const ATTEMPTS = 2;

const openRatesPage = async (page: Page) => {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto(BOG_URL, { timeout: PAGE_TIMEOUT_MS, waitUntil: "domcontentloaded" });
      await page.waitForSelector("#table_1", { timeout: PAGE_TIMEOUT_MS });
      return;
    } catch (error) {
      if (attempt >= ATTEMPTS) throw error;
      console.error(`BoG page attempt ${attempt} failed, retrying:`, String(error));
    }
  }
};

export class TBillScrapper {
  private Day: string[] = [];
  private securityType: string[] = [];
  private interestRate: string[] = [];
  private discountRate: string[] = [];
  constructor() {}

  protected initiateScrapping = async () => {
    const browser = await puppeteer.launch({
      headless: true,
      executablePath: process.env.CHROME_PATH || undefined,
      args: process.env.CI ? ["--no-sandbox", "--disable-setuid-sandbox"] : [],
    });
    // Close Chrome even when the page fails, or the open browser keeps the job alive until GitHub cancels it.
    try {
      const page = await browser.newPage();
      await openRatesPage(page);
      const t_BillTable = await page.$$("#table_1");

      for (const table of t_BillTable) {
        const data = await table.$$("tbody > tr");
        for (const td of data) {
          const days = await td.$$("td:nth-child(1)");
          const Type = await td.$$("td:nth-child(3)");
          const d_Rate = await td.$$("td:nth-child(4)");
          const i_Rate = await td.$$("td:nth-child(5)");
          for (const day of days) {
            const value = await day.evaluate((node) => node.innerText);
            this.Day.push(value);
          }
          for (const type of Type) {
            const value = await type.evaluate((node) => node.innerText);
            this.securityType.push(value);
          }
          for (const rate of d_Rate) {
            const value = await rate.evaluate((node) => node.innerText);
            this.discountRate.push(value);
          }
          for (const rate of i_Rate) {
            const value = await rate.evaluate((node) => node.innerText);
            this.interestRate.push(value);
          }
        }
      }
    } finally {
      await browser.close();
    }
  };
  public async getTBill() {
    const tBill: IRates[] = [];
    const loadingInterval = setInterval(() => {
      process.stdout.write(`${this.getRandomEmoji()} \t`); 
    }, 500);
    try {
      await this.initiateScrapping();
      for (let item = 0; item < this.Day.length; item++) {
        tBill[item] = {
          days: this.Day[item],
          securityType: this.securityType[item],
          discountRate: this.discountRate[item],
          interestRate: this.interestRate[item],
        };
      }
      
     
      return tBill;
    } finally {
      clearInterval(loadingInterval);
      console.log(`\n${this.getRandomEmoji()}  Done!`);
    }
  }
  private getRandomEmoji() {
    const emojis = [
      "😊",
      "🚀",
      "🌟",
      "🎉",
      "🥷🏾",
      "🔦",
      "🍕",
      "💯",
      "🎈",
      "🌺",
      "✅",
      "📝",
      "🧟‍♂️",
      "🤩",
      "🫀",
      "🍾",
      "🥂",
      "🏃🏽‍♂️",
      "👑",
      "🔥",
    ];
    const randomIndex = Math.floor(Math.random() * emojis.length);
    return emojis[randomIndex];
  }
}
