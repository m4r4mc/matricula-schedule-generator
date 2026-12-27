// Solo lee lo que la página ya muestra. No matricula ni hace consultas al sistema.
(() => {
  "use strict";
  const DIAS = { lunes:1, lun:1, l:1, martes:2, mar:2, k:2, miercoles:3, mie:3, m:3,
    jueves:4, jue:4, j:4, viernes:5, vie:5, v:5, sabado:6, sab:6, s:6, domingo:7, dom:7 };
  const limpio = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  function lineas(celda) {
    if (!celda) return [];
    const copia = celda.cloneNode(true);
    copia.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
    return copia.textContent.split("\n").map((s) => s.trim()).filter(Boolean);
  }

  function reuniones(textos) {
    const lista = [];
    textos.forEach((t, i) => {
      const m = t.match(/^(\S+)\s+(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
      if (!m) return;
      const dia = DIAS[limpio(m[1])] || (/^[1-7]$/.test(m[1]) ? Number(m[1]) : 0);
      if (!dia) return;
      const sig = textos[i + 1] || "";
      lista.push({ dia, inicio: m[2] * 60 + +m[3], fin: m[4] * 60 + +m[5], texto: t,
        aula: /\d:\d\d/.test(sig) ? "" : sig });
    });
    return lista;
  }

  // Una escritura a la vez, para que dos cambios seguidos no se pisen.
  let cola = Promise.resolve();
  const cambiar = (fn) => (cola = cola.then(async () => {
    const { grupos = {} } = await chrome.storage.local.get("grupos");
    if (fn(grupos)) await chrome.storage.local.set({ grupos });
  }).catch((e) => console.error("[TEC Horarios]", e)));

  function leer(fila, idMateria) {
    const celda = (c) => fila.querySelector(":scope > td." + c);
    const texto = (c) => lineas(celda(c)).join(" ");
    const horario = lineas(celda("colHoHorario"));
    return {
      idMateria,
      materia: document.getElementById("nombre" + idMateria)?.textContent.trim() || idMateria,
      grupo: celda("colHoGrupo").firstChild?.textContent.trim(),
      sede: texto("colHoSede"), profes: lineas(celda("colHoProfesor")),
      horario, reuniones: reuniones(horario), cupo: texto("colHoCupo"),
      reservado: texto("colHoReservado"), estado: texto("colHoEstado"),
    };
  }

  async function revisar() {
    const { grupos = {} } = await chrome.storage.local.get("grupos");
    const frescos = [];
    document.querySelectorAll('tbody[id^="bodyTableHorarios_"]').forEach((cuerpo) => {
      const idMateria = cuerpo.id.slice("bodyTableHorarios_".length);
      cuerpo.querySelectorAll(":scope > tr").forEach((fila) => {
        const celda = fila.querySelector(":scope > td.colHoGrupo");
        if (!celda) return;
        const datos = leer(fila, idMateria);
        const clave = idMateria + "|" + datos.grupo;
        if (grupos[clave]) frescos.push([clave, datos]);
        if (celda.querySelector(".tech-interes")) return;
        const caja = document.createElement("label");
        caja.className = "tech-interes";
        caja.textContent = "Interés";
        const sel = document.createElement("select");
        sel.add(new Option("—", ""));
        for (let n = 1; n <= 10; n++) sel.add(new Option(n, n));
        sel.value = grupos[clave]?.interes || "";
        sel.addEventListener("change", () => cambiar((g) => {
          if (sel.value) g[clave] = { ...leer(fila, idMateria), interes: Number(sel.value) };
          else delete g[clave];
          return true;
        }));
        caja.append(sel);
        celda.append(caja);
      });
    });
    // Actualiza cupo y demás datos de los grupos ya marcados, solo si cambiaron.
    if (frescos.length) cambiar((g) => {
      let hubo = false;
      for (const [clave, datos] of frescos) {
        if (!g[clave]) continue;
        const nuevo = { ...datos, interes: g[clave].interes };
        if (JSON.stringify(nuevo) !== JSON.stringify(g[clave])) { g[clave] = nuevo; hubo = true; }
      }
      return hubo;
    });
  }

  const boton = document.createElement("button");
  boton.id = "tech-generar";
  boton.type = "button"; // sin esto enviaría el formulario de la página
  boton.textContent = "Generar horarios";
  boton.addEventListener("click", () => chrome.runtime.sendMessage("abrir-horarios"));
  document.body.append(boton);

  let espera;
  new MutationObserver(() => { clearTimeout(espera); espera = setTimeout(revisar, 200); })
    .observe(document.body, { childList: true, subtree: true });
  revisar();
})();
