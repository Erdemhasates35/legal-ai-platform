export interface PrivateProLeaderboard {
  user_id: string;
  total_prestige: number;
  total_income_signal: number;
  income_by_currency: Record<string, number>;
  session_count: number;
  last_active: string;
  updated_at: string;
}

export async function refreshPrivateProLeaderboard(
  db: { rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message?: string } | null }> },
  userId: string,
): Promise<PrivateProLeaderboard | null> {
  const { data, error } = await db.rpc("refresh_private_pro_leaderboard", { p_user_id: userId });
  if (error) throw new Error(error.message ?? "Private Pro leaderboard refresh failed.");
  return (data as PrivateProLeaderboard | null) ?? null;
}
