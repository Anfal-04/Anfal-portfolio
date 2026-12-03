import type { PortfolioRepository } from "./repository";
import { isSupabaseConfigured } from "./supabase-client";
import { LocalSqliteRepository } from "./local-sqlite";
import { MemoryRepository } from "./memory-repo";
import { SupabaseRepository } from "./supabase-repo";
import { logServer } from "@/lib/security/logger";

const globalForRepo = globalThis as unknown as {
  __portfolioRepository?: PortfolioRepository;
};

export function getDatabaseProvider(): "supabase" | "local" {
  return isSupabaseConfigured() ? "supabase" : "local";
}

export function getRepository(): PortfolioRepository {
  if (globalForRepo.__portfolioRepository) {
    return globalForRepo.__portfolioRepository;
  }

  let repo: PortfolioRepository;
  if (isSupabaseConfigured()) {
    repo = new SupabaseRepository();
  } else {
    try {
      repo = new LocalSqliteRepository();
    } catch (error) {
      logServer("warn", {
        event: "sqlite_unavailable_falling_back_to_memory_repository",
        error,
      });
      repo = new MemoryRepository();
    }
  }

  globalForRepo.__portfolioRepository = repo;
  return repo;
}
