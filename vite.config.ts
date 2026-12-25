import { readFileSync, writeFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({mode}) => {
  const pilot = process.env.VERCEL
    ? process.env.VERCEL_ENV==='preview' && process.env.VERCEL_GIT_COMMIT_REF==='preview/razonamiento-v2'
    : mode==='pilot';
  const faculty = process.env.VERCEL
    ? process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'borrador/docente-08-37-51'
    : mode === 'docente';
  const teacherBuild = process.env.VERCEL
    ? process.env.VERCEL_ENV === 'preview' &&
      process.env.VERCEL_GIT_COMMIT_REF === 'borrador/banco-respiratorio-04'
    : mode === 'revision';
  // A local reviewer supplies an external manifest and image. Never read
  // these files on Vercel, including on protected preview deployments.
  const manifest = !process.env.VERCEL && mode === 'study-review' && process.env.STUDY_REVIEW;
  const candidate = manifest ? JSON.parse(readFileSync(manifest,'utf8')) : null;
  return {
    define: {
      'import.meta.env.PHOTO_DEMO':JSON.stringify(process.env.VERCEL_ENV==='preview'&&['preview/fotos-perfil','preview/auditoria-movil'].includes(process.env.VERCEL_GIT_COMMIT_REF??'')),
      // Never connect this isolated UX preview to the student database.
      ...(['preview/decidir-recompensa','preview/entrevista-natural','preview/fotos-perfil','preview/auditoria-movil','preview/razonamiento-v2'].includes(process.env.VERCEL_GIT_COMMIT_REF??'') && process.env.VERCEL_ENV==='preview'
        ? {'import.meta.env.VITE_SUPABASE_URL':'undefined','import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':'undefined'}:{}),
      'import.meta.env.FACULTY': JSON.stringify(faculty), __LOCAL_STUDY__: JSON.stringify(candidate), 'import.meta.env.TEACHER_BUILD': JSON.stringify(teacherBuild)},
    plugins: [react(), tailwindcss(), pilot && {
      name:'isolated-review',
      transformIndexHtml:{order:'pre',handler:html=>html.replace('/src/main.tsx','/pilot/main.tsx')},
    }, !!process.env.VERCEL && {
      name:'server-only-pilot-route',
      async closeBundle(){
        const outfile='pilot/server.generated.mjs';
        if(!pilot){
          writeFileSync(outfile,'export default function handler(req,res){ res.statusCode=404; res.end() }');
          return;
        }
        const {build}=await import('esbuild');
        const {randomBytes}=await import('node:crypto');
        await build({entryPoints:['pilot/entry.ts'],outfile,bundle:true,platform:'node',format:'esm',
          define:{BUILD_SECRET:JSON.stringify(randomBytes(32).toString('hex'))}});
      }
    }],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
