import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "./useTenant";

export interface QuestionType {
  id: string;
  value: string;
  label: string;
  color: string;
}

// Default fallback types when database is empty
const defaultTypes: QuestionType[] = [
  { id: "default-1", value: "general", label: "عام", color: "primary" },
  { id: "default-2", value: "product", label: "منتجات", color: "accent" },
  { id: "default-3", value: "shipping", label: "شحن", color: "warning" },
  { id: "default-4", value: "payment", label: "دفع", color: "success" },
  { id: "default-5", value: "return", label: "إرجاع", color: "destructive" },
  { id: "default-6", value: "other", label: "أخرى", color: "muted" },
];

export const useQuestionTypes = () => {
  const { tenant } = useTenant();
  const [types, setTypes] = useState<QuestionType[]>(defaultTypes);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTypes = async () => {
      if (!tenant) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("question_types")
          .select("id, value, label, color")
          .eq("tenant_id", tenant.id)
          .order("created_at", { ascending: true });

        if (error) throw error;

        if (data && data.length > 0) {
          setTypes(data);
        } else {
          // Use defaults if no types exist
          setTypes(defaultTypes);
        }
      } catch (error) {
        console.error("Error fetching question types:", error);
        setTypes(defaultTypes);
      } finally {
        setLoading(false);
      }
    };

    fetchTypes();
  }, [tenant]);

  const getTypeLabel = (value: string): string => {
    const type = types.find(t => t.value === value);
    return type?.label || value;
  };

  const getTypeColor = (value: string): string => {
    const type = types.find(t => t.value === value);
    return type?.color || "primary";
  };

  const getTypeBadgeColor = (value: string): string => {
    const color = getTypeColor(value);
    const colorMap: Record<string, string> = {
      primary: "bg-primary/10 text-primary",
      accent: "bg-accent/10 text-accent",
      warning: "bg-warning/10 text-warning",
      success: "bg-success/10 text-success",
      destructive: "bg-destructive/10 text-destructive",
      muted: "bg-muted text-muted-foreground",
    };
    return colorMap[color] || colorMap.primary;
  };

  return {
    types,
    loading,
    getTypeLabel,
    getTypeColor,
    getTypeBadgeColor,
  };
};
