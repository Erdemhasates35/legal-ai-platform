export interface PrivateProLeaderboard {
  user_id: string;
  total_prestige: number;
  total_income_signal: number;
  income_by_currency: Record<string, number>;
  session_count: number;
  last_active: string | null;
  updated_at: string;
}

export async function getPrivateProLeaderboard(
  db: any,
  userId: string,
): Promise<PrivateProLeaderboard | null> {
  const { data, error } = await db
    .from("private_discovery_leaderboard")
    .select("user_id,total_prestige,total_income_signal,income_by_currency,session_count,last_active,updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message ?? "Private Pro leaderboard read failed.");
  return (data as PrivateProLeaderboard | null) ?? null;
}
