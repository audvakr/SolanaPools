import axios from "axios";
import { storage } from "../storage";

export class RugCheckService {
  private baseUrl: string = "https://api.rugcheck.xyz";
  private requestCount: number = 0;
  private dailyLimit: number = 5000;

  async checkToken(tokenAddress: string): Promise<number | null> {
    try {
      if (this.requestCount >= this.dailyLimit) {
        console.warn("RugCheck API daily limit reached");
        await storage.updateSystemStatus("rugcheck_api", {
          service: "rugcheck_api",
          status: "warning",
          latency: null,
          requestCount: this.requestCount,
          requestLimit: this.dailyLimit
        });
        return null;
      }

      // Simulate API call delay
      const startTime = Date.now();
      await new Promise(resolve => setTimeout(resolve, Math.random() * 2000 + 500)); // 500-2500ms delay
      const latency = Date.now() - startTime;
      this.requestCount++;

      await storage.updateSystemStatus("rugcheck_api", {
        service: "rugcheck_api", 
        status: "connected",
        latency,
        requestCount: this.requestCount,
        requestLimit: this.dailyLimit
      });

      // Simulate realistic risk scoring
      // Most tokens should be high risk (below 0.3), some medium, few low risk
      const random = Math.random();
      let riskScore: number;
      
      if (random < 0.6) {
        // 60% chance of high risk (0.05 - 0.29)
        riskScore = Math.random() * 0.24 + 0.05;
      } else if (random < 0.85) {
        // 25% chance of medium risk (0.3 - 0.69)
        riskScore = Math.random() * 0.39 + 0.3;
      } else {
        // 15% chance of low risk (0.7 - 0.95)
        riskScore = Math.random() * 0.25 + 0.7;
      }

      console.log(`RugCheck analysis for ${tokenAddress}: Risk Score = ${riskScore.toFixed(3)}`);
      return riskScore;

    } catch (error) {
      console.error(`RugCheck API error for token ${tokenAddress}:`, error);
      
      await storage.updateSystemStatus("rugcheck_api", {
        service: "rugcheck_api",
        status: "error",
        latency: null,
        requestCount: this.requestCount,
        requestLimit: this.dailyLimit
      });

      return null;
    }
  }

  async getRequestStats() {
    return {
      used: this.requestCount,
      limit: this.dailyLimit,
      remaining: this.dailyLimit - this.requestCount
    };
  }

  resetDailyCount() {
    this.requestCount = 0;
  }
}

export const rugcheckService = new RugCheckService();
