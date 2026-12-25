// Fail closed on unrecognised jobs, including Vercel branch builds with inherited secrets.
export function modeFor(mode:string, env:NodeJS.ProcessEnv) {
  const remote=!!(env.VERCEL || env.VERCEL_ENV);
  const branch=env.VERCEL_ENV==='preview'?env.VERCEL_GIT_COMMIT_REF:undefined;
  const expansion=branch==='preview/expansion-clinica'
    &&env.VERCEL_GIT_REPO_OWNER==='gelartico'&&env.VERCEL_GIT_REPO_SLUG==='Hip-crates'
    &&env.VERCEL_PROJECT_ID==='prj_QAx75avspOU8EZoGQCzWNzmwcYBg';
  const pilot=remote?(branch==='preview/razonamiento-v2'||expansion):['pilot','expansion'].includes(mode);
  const beta=remote?branch==='preview/gamificacion-integral':mode==='local-accounts';
  const local=beta&&!remote;
  if(local&&(env.TEST_SUPABASE_URL!=='http://127.0.0.1:5415'||!env.TEST_ANON_KEY))
    throw Error('El modo de cuentas requiere el entorno de pruebas local.');
  // Only the existing, explicitly authorized account branch may use its existing integration.
  const legacy=branch==='preview/cuentas-progreso'
    &&env.VERCEL_PROJECT_ID==='prj_QAx75avspOU8EZoGQCzWNzmwcYBg'
    &&env.VERCEL_GIT_REPO_OWNER==='gelartico'&&env.VERCEL_GIT_REPO_SLUG==='Hip-crates';
  return {pilot,beta,local,legacy};
}
