/**
 * Proyección HTML del expediente del Ecosistema 360
 * (feature 2026-12-03-v4-azure-import-enriquecimiento-inicial, E6 · REQ-018).
 *
 * Mismo patrón que la publicación SFA (build.py/template.html): documento autocontenido
 * —estilos embebidos, sin scripts ni requests externos— pensado para leerse tras la
 * sesión y exportarse a PDF con la impresión del navegador. Todo el contenido del caso
 * se escapa: el markdown del expediente es dato, nunca marcado confiable.
 */
const escapeHtml=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

const STYLE=`
:root{color-scheme:light}*{box-sizing:border-box}
body{margin:0;background:#f4f6f2;color:#1d2a24;font:15px/1.7 Georgia,'Times New Roman',serif;overflow-wrap:anywhere}
.page{max-width:860px;margin:0 auto;padding:48px 40px 80px;background:#fff;min-height:100vh;box-shadow:0 0 30px rgba(20,40,25,.08)}
header{border-bottom:3px solid #216d50;padding-bottom:18px;margin-bottom:32px}
header p{margin:6px 0 0;color:#5c6b61;font-size:13px;font-family:ui-sans-serif,system-ui,sans-serif}
h1{font-size:28px;line-height:1.3;margin:0;color:#163f2e}
h2{font-size:19px;color:#1d5038;border-bottom:1px solid #dde5da;padding-bottom:6px;margin:36px 0 14px}
h3{font-size:15px;color:#2c4a3a;margin:22px 0 8px;font-family:ui-sans-serif,system-ui,sans-serif}
ul{padding-left:24px}
li{margin:5px 0}
p{margin:10px 0}
hr{border:0;border-top:1px dashed #c6d2c4;margin:34px 0}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f5f8f2;border:1px solid #e0e8dc;border-radius:6px;padding:12px;font-size:12px}
footer{margin-top:44px;padding-top:14px;border-top:1px solid #dde5da;color:#7a867c;font-size:11px;font-family:ui-sans-serif,system-ui,sans-serif}
@media(max-width:600px){.page{padding:28px 20px 48px}h1{font-size:24px}}
@media print{body{background:#fff}.page{box-shadow:none;max-width:none;padding:0}h2{break-after:avoid}ul,p,pre{break-inside:avoid}}
`;

/** Conversión mínima del markdown del expediente (encabezados, listas, hr, párrafos). */
function markdownToHtml(markdown){
 const out=[];let list=false;
 const closeList=()=>{if(list){out.push('</ul>');list=false;}};
 for(const raw of String(markdown).split('\n')){
  const line=raw.trimEnd(),escaped=escapeHtml(line.trim());
  if(!line.trim()){closeList();continue;}
  if(line.startsWith('### ')){closeList();out.push(`<h3>${escapeHtml(line.slice(4))}</h3>`);}
  else if(line.startsWith('## ')){closeList();out.push(`<h2>${escapeHtml(line.slice(3))}</h2>`);}
  else if(line.startsWith('# ')){closeList();out.push(`<h1>${escapeHtml(line.slice(2))}</h1>`);}
  else if(/^-{3,}$/.test(line.trim())){closeList();out.push('<hr>');}
  else if(/^[-•] /.test(line.trim())){if(!list){out.push('<ul>');list=true;}out.push(`<li>${escapeHtml(line.trim().slice(2))}</li>`);}
  else if(/^\d+\. /.test(line.trim())){if(!list){out.push('<ul>');list=true;}out.push(`<li>${escaped}</li>`);}
  else if(line.startsWith('  ')){out.push(`<p>${escaped}</p>`);}
  else{closeList();out.push(`<p>${escaped}</p>`);}
 }
 closeList();return out.join('\n');
}

export function artifactHtml({markdown,title='Expediente',generatedAt=new Date().toISOString(),subtitle=''}){
 const body=markdownToHtml(markdown);
 return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${STYLE}</style>
</head>
<body>
<div class="page">
<header>
${subtitle?`<p>${escapeHtml(subtitle)}</p>`:''}
<p>Generado: ${escapeHtml(generatedAt)} · Documento de revisión humana; generar no equivale a aprobar. Exportar a PDF: imprimir desde el navegador.</p>
</header>
${body}
<footer>Onboarding V4 · Ecosistema 360 · Documento autocontenido, sin dependencias externas.</footer>
</div>
</body>
</html>`;
}
