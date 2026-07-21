import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "./useTenant";

export const useNewQuestionsCount = () => {
  const { tenant } = useTenant();

  return useQuery({
    queryKey: ["new-questions-count", tenant?.id],
    queryFn: async () => {
      if (!tenant?.id) return 0;

      const { count, error } = await supabase
        .from("new_questions")
        .select("*", { count: "exact", head: true })
        .eq("tenant_id", tenant.id);

      if (error) {
        console.error("Error fetching new questions count:", error);
        return 0;
      }

      return count || 0;
    },
    enabled: !!tenant?.id,
    refetchInterval: 30000, // Refresh every 30 seconds
  });
};
