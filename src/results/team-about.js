'use strict';
// Equipo → «Sobre ti»: la sección administrada «## Sobre el humano» de capi.md, como formulario.
const ABOUT = [
  ['nombre', 'Nombre', 'Cómo te llamas', 'Cómo se llama', false],
  [
    'trato',
    'Cómo te gusta que te hablen',
    'Ej.: de tú, directo, con humor, sin tecnicismos…',
    'Cómo le gusta que le hablen',
    false,
  ],
  [
    'oficio',
    'A qué te dedicas',
    'Ej.: contador, estudiante de diseño, dueño de una panadería…',
    'A qué se dedica',
    false,
  ],
  [
    'prefs',
    'Preferencias',
    'Formato de las entregas, nivel de detalle, cosas a evitar, horarios…',
    'Preferencias',
    true,
  ],
];
const ABOUT_FOOTER =
  'Adapta a esta persona tu trato y tus entregas, y pásale a cada bicho lo que le sirva en su encargo.';

function aboutToMd(v) {
  const lines = ABOUT.filter(([k]) => v[k].trim()).map(
    ([k, , , label]) =>
      `- **${label}:** ` +
      v[k]
        .trim()
        .split(/\r?\n/)
        .map((s) => s.trimEnd())
        .join('\n  '),
  );
  return lines.length ? lines.join('\n') + '\n\n' + ABOUT_FOOTER : '';
}

function mdToAbout(text) {
  const v = Object.fromEntries(ABOUT.map(([k]) => [k, ''])),
    byLabel = Object.fromEntries(ABOUT.map(([k, , , label]) => [label, k]));
  let cur = null,
    found = false;
  for (const line of String(text || '').split('\n')) {
    const m = /^- \*\*(.+?):\*\* ?(.*)$/.exec(line);
    if (m && byLabel[m[1]]) {
      cur = byLabel[m[1]];
      v[cur] = m[2];
      found = true;
    } else if (cur && line.startsWith('  ')) v[cur] += '\n' + line.slice(2);
    else cur = null;
  }
  if (!found)
    v.prefs = String(text || '')
      .replace(ABOUT_FOOTER, '')
      .trim();
  return v;
}

function aboutCard(sobre) {
  const v = mdToAbout(sobre),
    c = $('div', 'card tcard tm-card'),
    inputs = {};
  c.append(cardHead('Humano', 'Sobre ti', 'Capi lo lee antes de cada tarea para adaptarse a ti'));
  for (const [k, label, ph, , multi] of ABOUT) {
    const i = multi ? area(v[k], 3, ph) : $('input');
    if (!multi) {
      i.value = v[k];
      i.placeholder = ph;
      i.maxLength = 200;
    }
    inputs[k] = i;
    c.append(field(label, i));
  }
  return { el: c, read: () => aboutToMd(Object.fromEntries(ABOUT.map(([k]) => [k, inputs[k].value]))) };
}
