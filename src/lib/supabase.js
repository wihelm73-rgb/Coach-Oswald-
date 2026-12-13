import { createClient } from '@supabase/supabase-js';

// Clé publique du projet : elle peut figurer dans l'application, les droits sont gérés par la base.
export const supabase = createClient(
  'https://jjeflsjvaawvobapxtmk.supabase.co',
  'sb_publishable_r3AgcXxK3LHkJDp883vQ2g_owltnYAT'
);
