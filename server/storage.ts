import { type User, type InsertUser, type Token, type InsertToken, type SystemStatus, type InsertSystemStatus, users, tokens, systemStatus } from "@shared/schema";
import { randomUUID } from "crypto";
import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import { eq, and, sql, desc, count } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Token operations
  getTokens(filters?: { riskLevel?: string; timeFilter?: string; search?: string }): Promise<Token[]>;
  getTokenByAddress(address: string): Promise<Token | undefined>;
  createToken(token: InsertToken): Promise<Token>;
  updateToken(address: string, updates: Partial<InsertToken>): Promise<Token | undefined>;
  deleteToken(address: string): Promise<boolean>;
  getTokenCount(): Promise<number>;
  getHighRiskTokenCount(threshold: number): Promise<number>;
  
  // System status operations
  getSystemStatus(): Promise<SystemStatus[]>;
  updateSystemStatus(service: string, status: InsertSystemStatus): Promise<SystemStatus>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private tokens: Map<string, Token>;
  private systemStatuses: Map<string, SystemStatus>;

  constructor() {
    this.users = new Map();
    this.tokens = new Map();
    this.systemStatuses = new Map();
    
    // Initialize system status
    this.initializeSystemStatus();
  }

  private async initializeSystemStatus() {
    const services = [
      { service: "solana_rpc", status: "connected", latency: 15, requestCount: 0, requestLimit: 10000 },
      { service: "rugcheck_api", status: "connected", latency: 120, requestCount: 0, requestLimit: 5000 },
      { service: "supabase_db", status: "connected", latency: 25, requestCount: 0, requestLimit: null },
      { service: "jupiter_api", status: "connected", latency: 80, requestCount: 0, requestLimit: 1000 },
      { service: "raydium_api", status: "connected", latency: 45, requestCount: 0, requestLimit: 2000 },
      { service: "background_jobs", status: "processing", latency: null, requestCount: 3, requestLimit: null }
    ];

    for (const serviceData of services) {
      const systemStatus: SystemStatus = {
        id: randomUUID(),
        ...serviceData,
        lastChecked: new Date(),
      };
      this.systemStatuses.set(serviceData.service, systemStatus);
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getTokens(filters?: { riskLevel?: string; timeFilter?: string; search?: string }): Promise<Token[]> {
    let tokens = Array.from(this.tokens.values());

    if (filters?.search) {
      const search = filters.search.toLowerCase();
      tokens = tokens.filter(token => 
        token.name.toLowerCase().includes(search) ||
        token.symbol.toLowerCase().includes(search) ||
        token.address.toLowerCase().includes(search)
      );
    }

    if (filters?.riskLevel && filters.riskLevel !== 'all') {
      tokens = tokens.filter(token => {
        const score = parseFloat(token.rugcheckScore);
        switch (filters.riskLevel) {
          case 'high': return score < 0.3;
          case 'medium': return score >= 0.3 && score < 0.7;
          case 'low': return score >= 0.7;
          default: return true;
        }
      });
    }

    if (filters?.timeFilter && filters.timeFilter !== 'all') {
      const now = new Date();
      const cutoffTime = new Date();
      
      switch (filters.timeFilter) {
        case '24h':
          cutoffTime.setHours(now.getHours() - 24);
          break;
        case '7d':
          cutoffTime.setDate(now.getDate() - 7);
          break;
        case '30d':
          cutoffTime.setDate(now.getDate() - 30);
          break;
      }
      
      if (filters.timeFilter !== 'all') {
        tokens = tokens.filter(token => new Date(token.createdAt) >= cutoffTime);
      }
    }

    return tokens.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getTokenByAddress(address: string): Promise<Token | undefined> {
    return this.tokens.get(address);
  }

  async createToken(insertToken: InsertToken): Promise<Token> {
    const id = randomUUID();
    const now = new Date();
    const token: Token = {
      id,
      ...insertToken,
      createdAt: now,
      updatedAt: now,
    };
    this.tokens.set(token.address, token);
    return token;
  }

  async updateToken(address: string, updates: Partial<InsertToken>): Promise<Token | undefined> {
    const token = this.tokens.get(address);
    if (!token) return undefined;

    const updatedToken: Token = {
      ...token,
      ...updates,
      updatedAt: new Date(),
    };
    this.tokens.set(address, updatedToken);
    return updatedToken;
  }

  async deleteToken(address: string): Promise<boolean> {
    return this.tokens.delete(address);
  }

  async getTokenCount(): Promise<number> {
    return this.tokens.size;
  }

  async getHighRiskTokenCount(threshold: number): Promise<number> {
    return Array.from(this.tokens.values()).filter(token => 
      parseFloat(token.rugcheckScore) < threshold
    ).length;
  }

  async getSystemStatus(): Promise<SystemStatus[]> {
    return Array.from(this.systemStatuses.values());
  }

  async updateSystemStatus(service: string, updates: InsertSystemStatus): Promise<SystemStatus> {
    const existing = this.systemStatuses.get(service);
    const systemStatus: SystemStatus = {
      id: existing?.id || randomUUID(),
      service,
      ...updates,
      lastChecked: new Date(),
    };
    this.systemStatuses.set(service, systemStatus);
    return systemStatus;
  }
}

export class DrizzleStorage implements IStorage {
  private db: ReturnType<typeof drizzle>;

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is required");
    }
    
    const connection = neon(connectionString);
    this.db = drizzle(connection, {
      schema: { users, tokens, systemStatus }
    });
    
    // Initialize system status
    setTimeout(() => this.initializeSystemStatus(), 1000);
  }

  private async initializeSystemStatus() {
    try {
      const existingServices = await this.db.select().from(systemStatus);
      if (existingServices.length === 0) {
        const services = [
          { service: "solana_rpc", status: "connected", latency: 15, requestCount: 0, requestLimit: 10000 },
          { service: "rugcheck_api", status: "connected", latency: 120, requestCount: 0, requestLimit: 5000 },
          { service: "supabase_db", status: "connected", latency: 25, requestCount: 0, requestLimit: null },
          { service: "jupiter_api", status: "connected", latency: 80, requestCount: 0, requestLimit: 1000 },
          { service: "raydium_api", status: "connected", latency: 45, requestCount: 0, requestLimit: 2000 },
          { service: "background_jobs", status: "processing", latency: null, requestCount: 3, requestLimit: null }
        ];

        for (const serviceData of services) {
          try {
            await this.db.insert(systemStatus).values(serviceData);
          } catch (error) {
            console.error(`Failed to initialize system status for ${serviceData.service}:`, error);
          }
        }
      }
    } catch (error) {
      console.error("Failed to initialize system status:", error);
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await this.db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async getTokens(filters?: { riskLevel?: string; timeFilter?: string; search?: string }): Promise<Token[]> {
    let query = this.db.select().from(tokens);

    const conditions = [];

    if (filters?.search) {
      const search = `%${filters.search.toLowerCase()}%`;
      conditions.push(
        sql`(LOWER(${tokens.name}) LIKE ${search} OR LOWER(${tokens.symbol}) LIKE ${search} OR LOWER(${tokens.address}) LIKE ${search})`
      );
    }

    if (filters?.riskLevel && filters.riskLevel !== 'all') {
      switch (filters.riskLevel) {
        case 'high':
          conditions.push(sql`${tokens.rugcheckScore} < 0.3`);
          break;
        case 'medium':
          conditions.push(sql`${tokens.rugcheckScore} >= 0.3 AND ${tokens.rugcheckScore} < 0.7`);
          break;
        case 'low':
          conditions.push(sql`${tokens.rugcheckScore} >= 0.7`);
          break;
      }
    }

    if (filters?.timeFilter && filters.timeFilter !== 'all') {
      const now = new Date();
      let cutoffDate = new Date();
      
      switch (filters.timeFilter) {
        case '24h':
          cutoffDate.setHours(now.getHours() - 24);
          break;
        case '7d':
          cutoffDate.setDate(now.getDate() - 7);
          break;
        case '30d':
          cutoffDate.setDate(now.getDate() - 30);
          break;
      }
      
      conditions.push(sql`${tokens.createdAt} >= ${cutoffDate.toISOString()}`);
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const result = await query.orderBy(desc(tokens.createdAt));
    return result;
  }

  async getTokenByAddress(address: string): Promise<Token | undefined> {
    const result = await this.db.select().from(tokens).where(eq(tokens.address, address)).limit(1);
    return result[0];
  }

  async createToken(insertToken: InsertToken): Promise<Token> {
    const result = await this.db.insert(tokens).values(insertToken).returning();
    return result[0];
  }

  async updateToken(address: string, updates: Partial<InsertToken>): Promise<Token | undefined> {
    const result = await this.db
      .update(tokens)
      .set({
        ...updates,
        updatedAt: sql`NOW()`,
      })
      .where(eq(tokens.address, address))
      .returning();
    return result[0];
  }

  async deleteToken(address: string): Promise<boolean> {
    const result = await this.db.delete(tokens).where(eq(tokens.address, address));
    return result.rowCount > 0;
  }

  async getTokenCount(): Promise<number> {
    const result = await this.db.select({ count: count() }).from(tokens);
    return result[0].count;
  }

  async getHighRiskTokenCount(threshold: number): Promise<number> {
    const result = await this.db
      .select({ count: count() })
      .from(tokens)
      .where(sql`${tokens.rugcheckScore} < ${threshold}`);
    return result[0].count;
  }

  async getSystemStatus(): Promise<SystemStatus[]> {
    return await this.db.select().from(systemStatus);
  }

  async updateSystemStatus(service: string, updates: InsertSystemStatus): Promise<SystemStatus> {
    // Try to update existing record first
    const existing = await this.db
      .update(systemStatus)
      .set({
        ...updates,
        lastChecked: sql`NOW()`,
      })
      .where(eq(systemStatus.service, service))
      .returning();
    
    if (existing.length > 0) {
      return existing[0];
    }
    
    // If no existing record, insert new one
    const result = await this.db
      .insert(systemStatus)
      .values({
        service,
        ...updates,
      })
      .returning();
    return result[0];
  }
}

// Use MemStorage for now due to database connection issues
export const storage = new MemStorage();
