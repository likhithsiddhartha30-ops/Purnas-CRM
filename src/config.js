// Supabase connection for Purna CRM.
// Both values are in the Supabase dashboard -> Project Settings (Data API / API Keys).
// The publishable key is safe in the browser: Row Level Security protects the data.
// Never put the secret / service_role key here. Override with VITE_SUPABASE_URL / VITE_SUPABASE_KEY.
export const CRM_NAME = import.meta.env.VITE_CRM_NAME || 'Purna CRM'
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://ocpaabwtllpcdieolblp.supabase.co'
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_1mcFo2vZjghy_tf4xMbILQ_6Svt_Dd4'
