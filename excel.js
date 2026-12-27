// Arma el .xlsx con una hoja por horario. Usa DIAS, hora y datos de resultados.js.
function crearExcel(opciones, total, color) {
  const borde = { style: "thin", color: { rgb: "D5DDE6" } };
  const celda = (v, fondo, negrita) => ({ v: v ?? "", t: "s", s: {
    font: { name: "Arial", sz: 10, bold: !!negrita, color: { rgb: fondo ? "FFFFFF" : "1B2733" } },
    alignment: { horizontal: "center", vertical: "center", wrapText: true },
    border: { top: borde, bottom: borde, left: borde, right: borde },
    ...(fondo ? { fill: { patternType: "solid", fgColor: { rgb: fondo.replace("#", "") } } } : {}),
  } });
  const libro = XLSX.utils.book_new();

  opciones.forEach((o, i) => {
    const todas = o.grupos.flatMap((g) => g.reuniones);
    const desde = Math.min(420, ...todas.map((r) => Math.floor(r.inicio / 30) * 30));
    const hasta = Math.max(1320, ...todas.map((r) => Math.ceil(r.fin / 30) * 30));
    const dias = todas.some((r) => r.dia === 7) ? 7 : 6;

    const filas = [[celda(`HORARIO ÓPTIMO #${i + 1}  |  Puntaje: ${o.puntos}  |  ${o.grupos.length} de ${total} cursos`, "2C3E50", true)],
      ["Hora", ...DIAS.slice(0, dias)].map((t) => celda(t, "1E3A5F", true))];
    for (let t = desde; t < hasta; t += 30) {
      const fila = [celda(`${hora(t)} - ${hora(t + 30)}`)];
      for (let d = 1; d <= dias; d++) {
        const g = o.grupos.find((x) => x.reuniones.some((r) => r.dia === d && r.inicio < t + 30 && r.fin > t));
        fila.push(g ? celda(`${g.materia}\nG${g.grupo}`, color(g), true) : celda(""));
      }
      filas.push(fila);
    }

    // Columnas de la tabla en el orden del Excel de referencia, con el resto al final.
    const orden = [0, 1, 2, 3, 10, 4, 5, 6, 7, 8, 9];
    filas.push([], []);
    const inicioTabla = filas.length;
    filas.push([celda("GRUPOS SELECCIONADOS", "1E3A5F", true)]);
    filas.push(orden.map((c) => celda(columnas[c], "2980B9", true)));
    o.grupos.forEach((g) => { const d = datos(g); filas.push(orden.map((c) => celda(String(d[c] ?? ""), color(g)))); });

    const hoja = XLSX.utils.aoa_to_sheet(filas);
    hoja["!cols"] = [{ wch: 28 }, ...Array(10).fill({ wch: 20 })];
    hoja["!rows"] = filas.map((_, n) => ({ hpt: n === 0 ? 26 : 30 }));
    hoja["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: dias } }, { s: { r: inicioTabla, c: 0 }, e: { r: inicioTabla, c: 10 } }];
    XLSX.utils.book_append_sheet(libro, hoja, "Horario " + (i + 1));
  });
  return libro;
}
