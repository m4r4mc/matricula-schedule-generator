const $ = (id) => document.getElementById(id);
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
let actual = { opciones: [] }, esEjemplo = false;

const columnas = ["Curso", "Grupo", "Profesor(es)", "Horario y aula", "Sede", "Cupo", "Reservado", "Estado", "Interés"];
const datos = (g) => [g.idMateria + " " + g.materia, g.grupo, g.profes.join(", "),
  g.horario.join(" / "), g.sede, g.cupo, g.reservado, g.estado, g.interes];

function pintar(grupos) {
  actual = generar(grupos);
  if (!grupos.length) {
    $("salida").innerHTML = "<p>Todavía no ha marcado grupos. En matrícula, abra un curso y elija el interés (10 es el que más quiere).</p>";
    return;
  }
  const aviso = (esEjemplo ? "<p><b>Ejemplo con datos inventados.</b></p>" : "") +
    (actual.cortado ? "<p>Hay demasiadas combinaciones y no se revisaron todas. Marque menos grupos.</p>" : "") +
    (grupos.some((g) => !g.reuniones.length) ? "<p>Ojo: hay grupos sin horario legible, así que no se pudo revisar si chocan.</p>" : "");
  $("salida").innerHTML = aviso + actual.opciones.map((o, i) =>
    `<h2>Opción ${i + 1}: ${o.grupos.length} de ${actual.total} cursos, interés promedio ${(o.puntos / o.grupos.length).toFixed(1)}</h2>
    <table><tr>${columnas.map((c) => `<th>${c}</th>`).join("")}</tr>${o.grupos.map((g) =>
      `<tr>${datos(g).map((d) => `<td>${esc(d)}</td>`).join("")}</tr>`).join("")}</table>`).join("");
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

$("html").onclick = () => bajar("horarios.html",
  `<!doctype html><meta charset="utf-8"><title>Mis horarios</title>${document.querySelector("style").outerHTML}<h1>Mis horarios</h1>${$("salida").innerHTML}`, "text/html");

$("csv").onclick = () => {
  const celda = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const filas = [["Opción", ...columnas], ...actual.opciones.flatMap((o, i) => o.grupos.map((g) => [i + 1, ...datos(g)]))];
  // BOM y punto y coma para que Excel en español abra bien tildes y columnas.
  bajar("horarios.csv", "\ufeff" + filas.map((f) => f.map(celda).join(";")).join("\r\n"), "text/csv");
};

$("ejemplo").onclick = () => {
  const g = (idMateria, materia, grupo, interes, dia, inicio, texto) => ({ idMateria, materia, grupo, interes,
    profes: ["Profe de ejemplo"], sede: "CA", cupo: "20", reservado: "No", estado: "Abierto",
    horario: [texto], reuniones: [{ dia, inicio, fin: inicio + 110 }] });
  esEjemplo = true;
  pintar([g("EJ1001", "Curso A", "1", 10, 1, 450, "Lunes 7:30-9:20"), g("EJ1001", "Curso A", "2", 6, 2, 450, "Martes 7:30-9:20"),
    g("EJ2002", "Curso B", "1", 9, 1, 450, "Lunes 7:30-9:20"), g("EJ2002", "Curso B", "2", 4, 3, 780, "Miércoles 13:00-14:50")]);
};

$("borrar").onclick = async () => {
  if (!confirm("¿Borrar todos los grupos marcados?")) return;
  await chrome.storage.local.remove("grupos");
  cargar();
};

chrome.storage.onChanged.addListener(() => { if (!esEjemplo) cargar(); });
cargar();
