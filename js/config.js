/* ABO Multi Power — public (browser-safe) Supabase keys.
   These two values are PUBLIC BY DESIGN; the database rules
   (Row Level Security + grants in supabase/schema.sql) are what
   protect the data. NEVER put the service_role key in this file —
   it lives only in the host's environment variables. */
window.ABO_CONFIG = {
  SUPABASE_URL: 'https://jdwjomuzzlcjdktsmnxn.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_VCSqoE2kwpfuJpefqRX1Hg_as-sdhE7'
};
