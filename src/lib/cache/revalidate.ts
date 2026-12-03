import { revalidatePath } from "next/cache";

export function revalidatePortfolioPaths(): void {
  try {
    revalidatePath("/");
    revalidatePath("/projects");
    revalidatePath("/research");
    revalidatePath("/sitemap.xml");
  } catch {
    // Safe no-op during non-request unit test execution
  }
}
