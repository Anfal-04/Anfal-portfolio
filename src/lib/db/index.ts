import type { PortfolioRepository } from "./repository";
import { isSupabaseConfigured } from "./supabase-client";
import { LocalSqliteRepository } from "./local-sqlite";
import { SupabaseRepository } from "./supabase-repo";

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
  const repo: PortfolioRepository = isSupabaseConfigured()
    ? new SupabaseRepository()
    : new LocalSqliteRepository();
  globalForRepo.__portfolioRepository = repo;
  return repo;
}
