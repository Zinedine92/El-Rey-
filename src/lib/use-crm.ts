import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_CRM_SETTINGS, type CrmSettings, type CustomerRow } from "@/lib/crm";

export function useCrmSettings() {
  return useQuery({
    queryKey: ["crm-settings"],
    queryFn: async (): Promise<CrmSettings> => {
      const { data, error } = await supabase
        .from("crm_settings")
        .select("*")
        .eq("id", true)
        .maybeSingle();
      if (error) throw error;
      if (!data) return DEFAULT_CRM_SETTINGS;
      return {
        vip_min_orders: data.vip_min_orders,
        vip_min_spent: Number(data.vip_min_spent),
        returning_min_orders: data.returning_min_orders,
        active_days: data.active_days,
        at_risk_days: data.at_risk_days,
        inactive_days: data.inactive_days,
      };
    },
  });
}

export function useCustomers() {
  return useQuery({
    queryKey: ["crm-customers"],
    queryFn: async (): Promise<CustomerRow[]> => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .order("last_order_at", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as unknown as CustomerRow[];
    },
  });
}
