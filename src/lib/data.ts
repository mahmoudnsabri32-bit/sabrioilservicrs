import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Customer, GarageSettings, Service, Vehicle } from "./service-status";

export type VehicleWithCustomer = Vehicle & { customers: Pick<Customer, "id" | "full_name" | "mobile" | "whatsapp"> | null };

export function useCustomers() {
  return useQuery({
    queryKey: ["customers"],
    queryFn: async (): Promise<Customer[]> => {
      const { data, error } = await supabase.from("customers").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useVehicles() {
  return useQuery({
    queryKey: ["vehicles"],
    queryFn: async (): Promise<VehicleWithCustomer[]> => {
      const { data, error } = await supabase
        .from("vehicles")
        .select("*, customers(id, full_name, mobile, whatsapp)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as VehicleWithCustomer[];
    },
  });
}

export function useVehicle(id: string) {
  return useQuery({
    queryKey: ["vehicle", id],
    queryFn: async (): Promise<VehicleWithCustomer | null> => {
      const { data, error } = await supabase
        .from("vehicles")
        .select("*, customers(id, full_name, mobile, whatsapp)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as VehicleWithCustomer | null;
    },
  });
}

export function useServices(vehicleId?: string) {
  return useQuery({
    queryKey: ["services", vehicleId ?? "all"],
    queryFn: async (): Promise<Service[]> => {
      let q = supabase.from("services").select("*").order("service_date", { ascending: false });
      if (vehicleId) q = q.eq("vehicle_id", vehicleId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: async (): Promise<GarageSettings | null> => {
      const { data, error } = await supabase.from("garage_settings").select("*").limit(1).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useInvalidateAll() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries();
  };
}

export function useSaveMutation<T>(fn: (input: T) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries();
    },
  });
}

export async function uploadImage(file: File, folder: string) {
  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("garage").upload(path, file, { upsert: true });
  if (error) throw error;
  return path;
}

export async function signedUrl(path: string | null | undefined) {
  if (!path) return null;
  const { data } = await supabase.storage.from("garage").createSignedUrl(path, 60 * 60 * 24);
  return data?.signedUrl ?? null;
}

export type ReminderLog = {
  id: string;
  vehicle_id: string;
  channel: string;
  message: string;
  due_date: string | null;
  sent_at: string;
};

export function useReminderLogs() {
  return useQuery({
    queryKey: ["reminder_logs"],
    queryFn: async (): Promise<ReminderLog[]> => {
      const { data, error } = await supabase
        .from("reminder_logs")
        .select("*")
        .order("sent_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ReminderLog[];
    },
  });
}

export async function logReminder(input: { vehicle_id: string; message: string; due_date: string | null }) {
  const { error } = await supabase.from("reminder_logs").insert({
    vehicle_id: input.vehicle_id,
    message: input.message,
    due_date: input.due_date,
    channel: "whatsapp",
  });
  if (error) throw error;
}
