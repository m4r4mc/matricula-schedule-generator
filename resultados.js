const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
let actual = { opciones: [] }, esEjemplo = false;

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const COLORES = ["#FF6B6B", "#4D96FF", "#6BCB77", "#FFD93D", "#845EC2", "#FF9671", "#00B8A9", "#D65DB1", "#8D6E63", "#607D8B"];
const hora = (m) => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
const hora12 = (m) => Math.floor(m / 60 + 11) % 12 + 1 + ":" + String(m % 60).padStart(2, "0");

function cuadricula(grupos, color) {
  const todas = grupos.flatMap((g) => g.reuniones);
  const desde = Math.min(420, ...todas.map((r) => Math.floor(r.inicio / 30) * 30));
  const hasta = Math.max(1320, ...todas.map((r) => Math.ceil(r.fin / 30) * 30));
  const dias = todas.some((r) => r.dia === 7) ? 7 : 6;
  let filas = "";
  for (let t = desde; t < hasta; t += 30) {
    filas += `<tr><td>${hora(t)} - ${hora(t + 30)}</td>`;
    for (let d = 1; d <= dias; d++) {
      const g = grupos.find((x) => x.reuniones.some((r) => r.dia === d && r.inicio < t + 30 && r.fin > t));
      filas += g ? `<td class="clase" style="background:${color(g)}">${esc(g.materia)}<br>G${esc(g.grupo)}</td>` : "<td></td>";
    }
    filas += "</tr>";
  }
  return `<table class="horario"><tr><th>Hora</th>${DIAS.slice(0, dias).map((d) => `<th>${d}</th>`).join("")}</tr>${filas}</table>`;
}

const columnas = ["Curso", "Grupo", "Días", "Horario", "Aula", "Profesor(es)", "Sede", "Cupo", "Reservado", "Estado", "Interés"];
const unicos = (lista) => [...new Set(lista.filter(Boolean))];
function datos(g) {
  const r = g.reuniones;
  return [g.materia, "Grupo " + g.grupo,
    unicos(r.map((x) => DIAS[x.dia - 1])).join(" & ") || "Sin dato",
    unicos(r.map((x) => hora12(x.inicio) + "-" + hora12(x.fin))).join(" / ") || g.horario.join(" / "),
    unicos(r.map((x) => x.aula)).join(" / "),
    g.profes.join(", "), g.sede, g.cupo, g.reservado, g.estado, g.interes + "/10"];
}

function pintar(grupos) {
  actual = generar(grupos);
  if (!grupos.length) {
    $("salida").innerHTML = "<p>Todavía no ha marcado grupos. En matrícula, abra un curso y elija el interés (10 es el que más quiere).</p>";
    return;
  }
  const cursos = unicos(grupos.map((g) => g.idMateria)).sort();
  const color = (g) => COLORES[cursos.indexOf(g.idMateria) % COLORES.length];
  const aviso = (esEjemplo ? "<p><b>Ejemplo con datos inventados.</b></p>" : "") +
    (actual.cortado ? "<p>Hay demasiadas combinaciones y no se revisaron todas. Marque menos grupos.</p>" : "") +
    (grupos.some((g) => !g.reuniones.length) ? "<p>Ojo: los grupos sin horario legible no salen en la cuadrícula ni se revisa si chocan.</p>" : "");
  const menu = `<nav>${actual.opciones.map((o, i) => `<a href="#h${i + 1}">Horario ${i + 1}</a>`).join("")}</nav>`;
  $("salida").innerHTML = aviso + menu + actual.opciones.map((o, i) =>
    `<section id="h${i + 1}"><h2>Horario óptimo #${i + 1} | Puntaje: ${o.puntos} | ${o.grupos.length} de ${actual.total} cursos</h2>
    ${cuadricula(o.grupos, color)}
    <table class="grupos"><caption>Grupos seleccionados</caption><tr>${columnas.map((c) => `<th>${c}</th>`).join("")}</tr>${o.grupos.map((g) =>
      `<tr class="curso">${datos(g).map((d) => `<td style="background:${color(g)}">${esc(d)}</td>`).join("")}</tr>`).join("")}</table></section>`).join("");
}

async function cargar() {
  esEjemplo = false;
  const { grupos = {} } = await chrome.storage.local.get("grupos");
  pintar(Object.values(grupos));
}

function bajar(nombre, texto, tipo) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nombre;
  a.click();
}

// Recuerda la apariencia escogida.
const opciones = [...document.querySelectorAll("#vista input")];
const clave = (o) => o.id || "azul";
try {
  const guardado = JSON.parse(localStorage.getItem("vista") || "{}");
  opciones.forEach((o) => { if (clave(o) in guardado) o.checked = guardado[clave(o)]; });
} catch {}
$("vista").onchange = () => localStorage.setItem("vista", JSON.stringify(Object.fromEntries(opciones.map((o) => [clave(o), o.checked]))));

// El archivo descargado lleva la apariencia escogida y sus casillas.
$("html").onclick = () => {
  opciones.forEach((o) => o.toggleAttribute("checked", o.checked));
  bajar("horarios.html", `<!doctype html><meta charset="utf-8"><title>Mis horarios</title>${document.querySelector("style").outerHTML}<h1>Mis horarios</h1>${$("vista").outerHTML}<main>${$("salida").innerHTML}</main>`, "text/html");
};

$("csv").onclick = () => {
  const celda = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const filas = [["Opción", ...columnas], ...actual.opciones.flatMap((o, i) => o.grupos.map((g) => [i + 1, ...datos(g)]))];
  // BOM y punto y coma para que Excel en español abra bien tildes y columnas.
  bajar("horarios.csv", "\ufeff" + filas.map((f) => f.map(celda).join(";")).join("\r\n"), "text/csv");
};

$("ejemplo").onclick = () => {
  const g = (idMateria, materia, grupo, interes, dias, inicio, fin) => ({ idMateria, materia, grupo, interes,
    profes: ["Profe de ejemplo"], sede: "CA", cupo: "20", reservado: "No", estado: "Abierto", horario: [],
    reuniones: dias.map((dia) => ({ dia, inicio, fin, aula: "B3-05" })) });
  esEjemplo = true;
  pintar([g("E1", "Dinámica", "3", 8, [3], 780, 1010), g("E2", "Transductores", "2", 8, [2], 450, 620),
    g("E3", "Laboratorio de Electricidad I", "2", 9, [4], 450, 560), g("E3", "Laboratorio de Electricidad I", "1", 5, [3], 570, 680),
    g("E4", "Electricidad I", "1", 9, [2, 4], 900, 1010), g("E5", "Termodinámica", "1", 10, [1], 450, 680),
    g("E6", "Dibujo Industrial", "1", 9, [3], 450, 680)]);
};

$("borrar").onclick = async () => {
  if (!confirm("¿Borrar todos los grupos marcados?")) return;
  await chrome.storage.local.remove("grupos");
  cargar();
};

chrome.storage.onChanged.addListener(() => { if (!esEjemplo) cargar(); });
cargar();
