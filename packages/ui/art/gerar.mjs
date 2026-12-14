// Gera os SVGs dos personagens, o manifesto e a galeria.
// Rodar: node docs/design-system/personagens/gerar.mjs
// Nova skin: acrescente uma entrada em `skins`. Novo chapéu: uma entrada em `chapeus`.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const INK = "#5b3b33";
const GOLD = "#e3b04b";
const PAPER = "#f8eedb";
const line = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

// Cores de cada skin. As quatro são variações reais de axolote.
const skins = {
  rosa: { nome: "Rosa", nota: "padrão", body: "#f6c1cd", belly: "#fde6ea", gill: "#e8839c", cheek: "#f08fa6" },
  dourado: { nome: "Dourado", nota: "nível 10", body: "#f6dc9a", belly: "#fdf3d3", gill: "#eda05a", cheek: "#f0a37a" },
  selvagem: { nome: "Selvagem", nota: "nível 20", body: "#a3ad82", belly: "#dde2c0", gill: "#b0607a", cheek: "#c98a8a", spots: GOLD },
  melanoide: { nome: "Melanoide", nota: "nível 30", body: "#8a8299", belly: "#c2bbcf", gill: "#5f5775", cheek: "#b79ac0" },
};

const poses = {
  parado: { nome: "Parado", uso: "retrato, ficha do jogador, estado padrão" },
  estudando: { nome: "Estudando", uso: "cronômetro rodando, tela Estudar" },
  comemorando: { nome: "Comemorando", uso: "subir de nível, fechar volta, conquista" },
  dormindo: { nome: "Dormindo", uso: "telas vazias, volta depois de dias fora, offline" },
};

const star = (cx, cy, r) => {
  const k = r * 0.3;
  return `<path d="M${cx} ${cy - r}L${cx + k} ${cy - k}L${cx + r} ${cy}L${cx + k} ${cy + k}L${cx} ${cy + r}L${cx - k} ${cy + k}L${cx - r} ${cy}L${cx - k} ${cy - k}Z" fill="${GOLD}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
};

const gillLines = `<path d="M48 76L20 46"/><path d="M42 94L8 92"/><path d="M48 112L20 134"/><path d="M152 76L180 46"/><path d="M158 94L192 92"/><path d="M152 112L180 134"/>`;

const arms = {
  down: (s) => `<g fill="${s.body}" ${line}><ellipse cx="58" cy="158" rx="9" ry="13" transform="rotate(25 58 158)"/><ellipse cx="142" cy="158" rx="9" ry="13" transform="rotate(-25 142 158)"/></g>`,
  up: (s) => `<g fill="${s.body}" ${line}><ellipse cx="50" cy="136" rx="9" ry="16" transform="rotate(-38 50 136)"/><ellipse cx="150" cy="136" rx="9" ry="16" transform="rotate(38 150 136)"/></g>`,
  none: () => "",
};

const eyes = {
  open: `<g fill="#3a2d22"><circle cx="68" cy="92" r="7.5"/><circle cx="132" cy="92" r="7.5"/></g><g fill="#fff"><circle cx="70.5" cy="89.5" r="2.6"/><circle cx="134.5" cy="89.5" r="2.6"/></g>`,
  down: `<g fill="#3a2d22"><circle cx="70" cy="97" r="7.5"/><circle cx="130" cy="97" r="7.5"/></g><g fill="#fff"><circle cx="72" cy="94" r="2.6"/><circle cx="132" cy="94" r="2.6"/></g>`,
  happy: `<g fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"><path d="M59 95q9-12 18 0"/><path d="M123 95q9-12 18 0"/></g>`,
  sleep: `<g fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"><path d="M59 91q9 9 18 0"/><path d="M123 91q9 9 18 0"/></g>`,
};

const mouths = {
  smile: `<path d="M80 106Q100 122 120 106" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
  small: `<path d="M90 110Q100 117 110 110" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
  open: `<path d="M84 104Q100 128 116 104Z" fill="#8a4450" ${line}/>`,
  tiny: `<circle cx="100" cy="111" r="3.5" fill="#8a4450" stroke="${INK}" stroke-width="2.5"/>`,
};

const book = (s) =>
  `<path d="M56 150L100 159L144 150V188L100 197L56 188Z" fill="#6e3b45" ${line}/>` +
  `<path d="M61 151L100 159L139 151V183L100 191L61 183Z" fill="${PAPER}" ${line}/>` +
  `<path d="M100 159V191" stroke="${INK}" stroke-width="3"/>` +
  `<g stroke="#d6bf9f" stroke-width="3" stroke-linecap="round"><path d="M70 163l21 4.5"/><path d="M70 172l21 4.5"/><path d="M109 167.5l21-4.5"/><path d="M109 176.5l21-4.5"/></g>` +
  `<g fill="${s.body}" ${line}><ellipse cx="58" cy="170" rx="8" ry="10"/><ellipse cx="142" cy="170" rx="8" ry="10"/></g>`;

const zzz = `<g fill="none" ${line}><path d="M164 20h12l-12 13h12"/><path d="M184 4h9l-9 10h9" stroke-width="3"/></g>`;
const sparkles = star(22, 34, 11) + star(180, 26, 9) + star(186, 150, 8) + star(14, 156, 7);

// Corpo sem chapéu. Nenhuma pose desloca a cabeça, para os chapéus encaixarem em todas.
function axolote(s, pose) {
  const p = {
    parado: { arms: "down", eyes: "open", mouth: "smile", shadow: 54 },
    estudando: { arms: "none", eyes: "down", mouth: "small", shadow: 58, front: book(s) },
    comemorando: { arms: "up", eyes: "happy", mouth: "open", shadow: 46, extra: sparkles },
    dormindo: { arms: "down", eyes: "sleep", mouth: "tiny", shadow: 54, extra: zzz },
  }[pose];
  const spots = s.spots
    ? `<g fill="${s.spots}" opacity=".75"><circle cx="70" cy="62" r="4"/><circle cx="88" cy="54" r="3"/><circle cx="126" cy="58" r="4"/><circle cx="142" cy="74" r="3"/><circle cx="130" cy="150" r="3"/></g>`
    : "";
  return [
    `<ellipse cx="100" cy="200" rx="${p.shadow}" ry="7" fill="${INK}" opacity=".14"/>`,
    `<path d="M136 172C172 172 192 146 182 116C176 142 160 152 134 152Z" fill="${s.body}" ${line}/>`,
    `<g fill="${s.body}" ${line}><ellipse cx="78" cy="190" rx="13" ry="7"/><ellipse cx="122" cy="190" rx="13" ry="7"/></g>`,
    `<ellipse cx="100" cy="160" rx="42" ry="30" fill="${s.body}" ${line}/>`,
    `<ellipse cx="100" cy="166" rx="25" ry="18" fill="${s.belly}"/>`,
    p.front || "",
    `<g stroke="${INK}" stroke-width="17" stroke-linecap="round">${gillLines}</g>`,
    `<g stroke="${s.gill}" stroke-width="10.5" stroke-linecap="round">${gillLines}</g>`,
    arms[p.arms](s),
    `<ellipse cx="100" cy="92" rx="62" ry="48" fill="${s.body}" ${line}/>`,
    spots,
    eyes[p.eyes],
    `<g fill="${s.cheek}" opacity=".6"><ellipse cx="54" cy="106" rx="9" ry="6"/><ellipse cx="146" cy="106" rx="9" ry="6"/></g>`,
    mouths[p.mouth],
    p.extra || "",
  ].join("");
}

// Chapéus: camada separada, mesmo viewBox, sobreposta ao corpo.
const chapeus = {
  capelo: {
    nome: "Capelo", nota: "padrão",
    svg: `<rect x="80" y="38" width="40" height="12" rx="4" fill="#3a2d22" ${line}/><path d="M100 16L148 33L100 50L52 33Z" fill="#4d3a30" ${line}/><path d="M148 33v20" stroke="${GOLD}" stroke-width="3.5" stroke-linecap="round"/><circle cx="148" cy="57" r="6" fill="${GOLD}" stroke="${INK}" stroke-width="2.5"/>`,
  },
  mago: {
    nome: "Chapéu de mago", nota: "patente Analista",
    svg: `<path d="M62 50Q100 36 138 50L116 4Z" fill="#7b6aa6" ${line}/><ellipse cx="100" cy="50" rx="50" ry="9" fill="#7b6aa6" ${line}/>${star(104, 30, 8)}`,
  },
  coroa: {
    nome: "Coroa", nota: "patente Auditor",
    svg: `<path d="M66 48L60 16L82 34L100 10L118 34L140 16L134 48Z" fill="${GOLD}" ${line}/><g fill="#c9797a" stroke="${INK}" stroke-width="2"><circle cx="82" cy="42" r="3.5"/><circle cx="100" cy="40" r="3.5"/><circle cx="118" cy="42" r="3.5"/></g>`,
  },
};

function chefe(pose) {
  const base =
    `<ellipse cx="100" cy="200" rx="60" ry="7" fill="${INK}" opacity=".14"/>` +
    `<g fill="${PAPER}" ${line}><path d="M56 66C34 44 38 20 50 12C54 34 68 44 82 50Z"/><path d="M144 66C166 44 162 20 150 12C146 34 132 44 118 50Z"/></g>` +
    `<path d="M100 40C156 40 176 84 172 128C168 170 140 190 100 190C60 190 32 170 28 128C24 84 44 40 100 40Z" fill="#c9797a" ${line}/>` +
    `<g fill="#b0636a"><circle cx="52" cy="142" r="7"/><circle cx="64" cy="162" r="5"/><circle cx="150" cy="96" r="6"/></g>`;
  if (pose === "ameacando")
    return base +
      `<g fill="#fff" ${line}><ellipse cx="72" cy="106" rx="16" ry="14"/><ellipse cx="124" cy="106" rx="16" ry="14"/></g>` +
      `<g fill="#3a2d22"><circle cx="76" cy="108" r="6.5"/><circle cx="120" cy="108" r="6.5"/></g>` +
      `<g stroke="${INK}" stroke-width="7" stroke-linecap="round"><path d="M52 84L90 96"/><path d="M144 84L106 96"/></g>` +
      `<path d="M68 142Q98 126 128 142Q98 166 68 142Z" fill="#5b2f38" ${line}/>` +
      `<g fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M80 138l6 11 6-12z"/><path d="M104 137l6 12 6-11z"/></g>` +
      `<g transform="rotate(12 152 162)"><rect x="130" y="136" width="46" height="58" rx="5" fill="${PAPER}" ${line}/><text x="153" y="152" font-size="9" font-weight="700" font-family="sans-serif" text-anchor="middle" fill="${INK}">PROVA</text><g stroke="#d6bf9f" stroke-width="3" stroke-linecap="round"><path d="M138 162h30"/><path d="M138 171h30"/><path d="M138 180h20"/></g></g>` +
      `<circle cx="134" cy="166" r="11" fill="#c9797a" ${line}/>`;
  return base +
    `<g fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"><path d="M62 98l18 16M80 98l-18 16"/><path d="M116 98l18 16M134 98l-18 16"/></g>` +
    `<path d="M70 146q7-9 14 0t14 0t14 0t14 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
    `<g transform="rotate(-20 126 62)"><rect x="106" y="56" width="40" height="12" rx="3" fill="${PAPER}" ${line}/><rect x="120" y="42" width="12" height="40" rx="3" fill="${PAPER}" ${line}/></g>` +
    `<path d="M150 190L170 96" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>` +
    `<path d="M170 96C180 104 188 94 198 102L193 126C183 118 175 128 165 120Z" fill="#fff" ${line}/>` +
    `<circle cx="152" cy="170" r="11" fill="#c9797a" ${line}/>`;
}

const svg = (body, label) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 210" role="img" aria-label="${label}">${body}</svg>\n`;

const manifest = {};
const write = (path, content) => {
  mkdirSync(dirname(join(here, path)), { recursive: true });
  writeFileSync(join(here, path), content);
};

for (const [skinId, s] of Object.entries(skins))
  for (const [poseId, p] of Object.entries(poses)) {
    const file = `axolote/axolote-${skinId}-${poseId}.svg`;
    write(file, svg(axolote(s, poseId), `Axolote ${s.nome.toLowerCase()}, ${p.nome.toLowerCase()}`));
    manifest[`mascote.${skinId}.${poseId}`] = file;
  }
for (const [id, c] of Object.entries(chapeus)) {
  const file = `chapeus/chapeu-${id}.svg`;
  write(file, svg(c.svg, c.nome));
  manifest[`chapeu.${id}`] = file;
}
for (const pose of ["ameacando", "derrotado"]) {
  const file = `chefe/chefe-${pose}.svg`;
  write(file, svg(chefe(pose), `Chefe do simulado, ${pose === "ameacando" ? "ameaçando" : "derrotado"}`));
  manifest[`chefe.${pose}`] = file;
}
write("manifesto.json", JSON.stringify(manifest, null, 2) + "\n");

// Galeria: tudo em uma página, com o capelo sobreposto para mostrar o encaixe.
const cell = (body, title, note) =>
  `<figure><svg viewBox="0 0 200 210">${body}</svg><figcaption><b>${title}</b>${note}</figcaption></figure>`;
const rows = Object.entries(skins)
  .map(([, s]) =>
    `<h2>${s.nome} <small>${s.nota}</small></h2><div class="row">` +
    Object.entries(poses).map(([poseId, p]) => cell(axolote(s, poseId) + chapeus.capelo.svg, p.nome, p.uso)).join("") +
    `</div>`)
  .join("");
const hats =
  `<h2>Chapéus <small>camada separada, encaixa em qualquer skin e pose</small></h2><div class="row">` +
  Object.values(chapeus).map((c) => cell(axolote(skins.rosa, "parado") + c.svg, c.nome, c.nota)).join("") +
  cell(axolote(skins.rosa, "parado"), "Sem chapéu", "patente Estagiário") +
  `</div>`;
const boss =
  `<h2>Chefe do simulado</h2><div class="row">` +
  cell(chefe("ameacando"), "Ameaçando", "carta do chefe, antes do simulado") +
  cell(chefe("derrotado"), "Derrotado", "simulado registrado") +
  `</div>`;
write("galeria.html", `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Icle · Personagens</title>
<!-- Arquivo gerado por gerar.mjs. Não edite à mão. -->
<style>
  * { box-sizing: border-box; margin: 0; }
  body { font-family: "Alegreya Sans", "Segoe UI", system-ui, sans-serif; color: #5b3b33; font-size: 14px; }
  .stage { background: #c2a09a; border-radius: 22px; padding: 16px; }
  .sheet { background: #f1e3cc; border: 2px solid #5b3b33; border-radius: 6px; box-shadow: inset 0 0 0 4px #f1e3cc, inset 0 0 0 5px #d6bf9f, 4px 5px 0 rgb(91 59 51 / .3); padding: 16px; }
  h2 { font-size: 17px; font-weight: 800; margin: 18px 0 8px; }
  h2:first-child { margin-top: 0; }
  h2 small { font-weight: 500; font-size: 13px; color: #6f5246; }
  .row { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
  figure { background: #f8eedb; border: 2px solid #5b3b33; border-radius: 6px; padding: 8px 8px 10px; text-align: center; }
  figure svg { width: 100%; max-width: 150px; display: block; margin: 0 auto 4px; }
  figcaption { font-size: 12px; line-height: 1.25; color: #6f5246; }
  figcaption b { display: block; font-weight: 800; font-size: 14px; color: #5b3b33; }
</style>
</head>
<body>
<div class="stage"><div class="sheet">${rows}${hats}${boss}</div></div>
</body>
</html>
`);
console.log(`${Object.keys(manifest).length} arquivos gerados.`);
