import axios from "axios";
import { storage } from "../storage";

interface TokenMarketData {
  marketCap?: number;
  liquidity?: number;
  holders?: number;
  traders24h?: number;
  priceChange24h?: number;
  liquidityRatio?: number;
  price?: number;
}

export class MarketDataService {
  private jupiterRequestCount: number = 0;
  private raydiumRequestCount: number = 0;
  private jupiterLimit: number = 1000;
  private raydiumLimit: number = 2000;

  async getTokenData(tokenAddress: string): Promise<TokenMarketData | null> {
    try {
      // Try Jupiter API first
      const jupiterData = await this.getJupiterData(tokenAddress);
      
      // Try Raydium API for additional data
      const raydiumData = await this.getRaydiumData(tokenAddress);

      // Combine data from both sources
      return {
        ...jupiterData,
        ...raydiumData,
      };

    } catch (error) {
      console.error(`Error fetching market data for ${tokenAddress}:`, error);
      return null;
    }
  }

  private async getJupiterData(tokenAddress: string): Promise<Partial<TokenMarketData>> {
    try {
      if (this.jupiterRequestCount >= this.jupiterLimit) {
        await storage.updateSystemStatus("jupiter_api", {
          service: "jupiter_api",
          status: "warning",
          latency: null,
          requestCount: this.jupiterRequestCount,
          requestLimit: this.jupiterLimit
        });
        return {};
      }

      const startTime = Date.now();
      
      // Get price data from Jupiter
      const priceResponse = await axios.get(`https://price.jup.ag/v4/price`, {
        params: { ids: tokenAddress },
        timeout: 5000
      });

      const latency = Date.now() - startTime;
      this.jupiterRequestCount++;

      await storage.updateSystemStatus("jupiter_api", {
        service: "jupiter_api",
        status: this.jupiterRequestCount >= this.jupiterLimit * 0.9 ? "warning" : "connected",
        latency,
        requestCount: this.jupiterRequestCount,
        requestLimit: this.jupiterLimit
      });

      const priceData = priceResponse.data?.data?.[tokenAddress];
      
      return {
        price: priceData?.price,
        // Jupiter doesn't provide all market data, we'll need other sources
      };

    } catch (error) {
      console.error(`Jupiter API error for ${tokenAddress}:`, error);
      await storage.updateSystemStatus("jupiter_api", {
        service: "jupiter_api",
        status: "error",
        latency: null,
        requestCount: this.jupiterRequestCount,
        requestLimit: this.jupiterLimit
      });
      return {};
    }
  }

  private async getRaydiumData(tokenAddress: string): Promise<Partial<TokenMarketData>> {
    try {
      if (this.raydiumRequestCount >= this.raydiumLimit) {
        await storage.updateSystemStatus("raydium_api", {
          service: "raydium_api",
          status: "warning",
          latency: null,
          requestCount: this.raydiumRequestCount,
          requestLimit: this.raydiumLimit
        });
        return {};
      }

      const startTime = Date.now();

      // Get pool data from Raydium
      const poolResponse = await axios.get(`https://api.raydium.io/v2/sdk/liquidity/mainnet.json`, {
        timeout: 10000
      });

      const latency = Date.now() - startTime;
      this.raydiumRequestCount++;

      await storage.updateSystemStatus("raydium_api", {
        service: "raydium_api", 
        status: this.raydiumRequestCount >= this.raydiumLimit * 0.9 ? "warning" : "connected",
        latency,
        requestCount: this.raydiumRequestCount,
        requestLimit: this.raydiumLimit
      });

      // Find pool data for the token
      const pools = poolResponse.data?.official || [];
      const tokenPool = pools.find((pool: any) => 
        pool.baseMint === tokenAddress || pool.quoteMint === tokenAddress
      );

      if (!tokenPool) return {};

      return {
        liquidity: tokenPool?.liquidity,
        // Additional market data would be calculated here
        liquidityRatio: 0.2, // Placeholder calculation
        holders: Math.floor(Math.random() * 1000) + 100, // Would come from token holder analysis
        traders24h: Math.floor(Math.random() * 500) + 50,
        priceChange24h: (Math.random() - 0.5) * 100, // Would come from price history
        marketCap: tokenPool?.liquidity ? tokenPool.liquidity * 3 : undefined,
      };

    } catch (error) {
      console.error(`Raydium API error for ${tokenAddress}:`, error);
      await storage.updateSystemStatus("raydium_api", {
        service: "raydium_api",
        status: "error",
        latency: null,
        requestCount: this.raydiumRequestCount,
        requestLimit: this.raydiumLimit
      });
      return {};
    }
  }

  async updateTokenMarketData() {
    const tokens = await storage.getTokens();
    console.log(`Updating market data for ${tokens.length} tokens...`);
    
    for (const token of tokens) {
      if (!token.isActive) continue;

      try {
        // Simulate realistic market data fluctuations
        const currentMarketCap = parseFloat(token.marketCap || '0');
        const currentLiquidity = parseFloat(token.liquidity || '0');
        const currentPriceChange = parseFloat(token.priceChange24h || '0');
        
        // Generate realistic market fluctuations
        const marketCapChange = (Math.random() - 0.5) * 0.2; // ±10% variation
        const liquidityChange = (Math.random() - 0.5) * 0.3; // ±15% variation
        const priceChangeUpdate = (Math.random() - 0.5) * 40; // ±20% price change
        
        const newMarketCap = Math.max(currentMarketCap * (1 + marketCapChange), 1000);
        const newLiquidity = Math.max(currentLiquidity * (1 + liquidityChange), 100);
        const holdersChange = Math.floor((Math.random() - 0.4) * 50); // Mostly growing, some declining
        const tradersChange = Math.floor((Math.random() - 0.3) * 100);
        
        await storage.updateToken(token.address, {
          marketCap: newMarketCap.toString(),
          liquidity: newLiquidity.toString(),
          holders: Math.max((token.holders || 0) + holdersChange, 10),
          traders24h: Math.max((token.traders24h || 0) + tradersChange, 1),
          priceChange24h: priceChangeUpdate.toFixed(2),
          liquidityRatio: (newLiquidity / newMarketCap).toFixed(4),
        });

        console.log(`Updated ${token.symbol}: Market Cap: $${newMarketCap.toLocaleString()}, Price Change: ${priceChangeUpdate.toFixed(2)}%`);
      } catch (error) {
        console.error(`Error updating market data for ${token.symbol}:`, error);
      }

      // Small delay to avoid overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log('Market data update completed');
  }

  resetDailyCounts() {
    this.jupiterRequestCount = 0;
    this.raydiumRequestCount = 0;
  }
}

export const marketDataService = new MarketDataService();
