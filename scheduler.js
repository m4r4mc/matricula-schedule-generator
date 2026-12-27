// Combina un grupo por curso, sin choques. Si no caben todos, deja cursos por fuera.
const chocan = (a, b) => a.reuniones.some((x) => b.reuniones.some((y) =>
  x.dia === y.dia && x.inicio < y.fin && y.inicio < x.fin));

function generar(grupos, maximo = 30) {
  const cursos = Object.values(grupos.reduce((o, g) => ((o[g.idMateria] ||= []).push(g), o), {}));
  cursos.forEach((c) => c.sort((a, b) => b.interes - a.interes));
  let mejores = [], pasos = 0, cortado = false;
  const orden = (a, b) => b.grupos.length - a.grupos.length || b.puntos - a.puntos;
  (function probar(i, elegidos, puntos) {
    if (++pasos > 300000) { cortado = true; return; }
    if (i === cursos.length) {
      if (!elegidos.length) return;
      // Descarta las parciales a las que todavía les cabe otro curso.
      const sobra = cursos.some((c) => !elegidos.some((e) => e.idMateria === c[0].idMateria) &&
        c.some((g) => elegidos.every((e) => !chocan(e, g))));
      if (sobra) return;
      mejores.push({ grupos: [...elegidos], puntos });
      if (mejores.length > 500) mejores = mejores.sort(orden).slice(0, maximo);
      return;
    }
    for (const g of cursos[i])
      if (elegidos.every((e) => !chocan(e, g))) probar(i + 1, [...elegidos, g], puntos + g.interes);
    probar(i + 1, elegidos, puntos);
  })(0, [], 0);
  return { total: cursos.length, cortado, opciones: mejores.sort(orden).slice(0, maximo) };
}
