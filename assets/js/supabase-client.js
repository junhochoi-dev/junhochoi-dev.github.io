import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export const SUPABASE_URL = 'https://xtgbkhxciqqnsjmmfmvl.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_vJ4h-3_w0b9eO7DMOa2Eog_aHDlghtq';

let client = null;

export function getSupabase() {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  }
  return client;
}

window.getSupabase = getSupabase;
