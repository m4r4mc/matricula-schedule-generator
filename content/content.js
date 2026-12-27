(() => {
  "use strict";
  const STORAGE_KEY = "tecScheduleGroupPriorities";
  const COURSE_BODY_SELECTOR = "#tBodyCursos";

  const normalize = (value) => (value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[\s\-_/]+/g, " ")
    .replace(/[^\w ]/g, "").trim();

  const cellText = (cell) => normalize(cell.innerText || cell.textContent);

  async function readPriorities() {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY);
      return result[STORAGE_KEY] || {};
    } catch {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); }
      catch { return {}; }
    }
  }

  async function savePriority(key, value) {
    const priorities = await readPriorities();
    if (value === "") delete priorities[key];
    else priorities[key] = Number(value);
    try { await chrome.storage.local.set({ [STORAGE_KEY]: priorities }); }
    catch { localStorage.setItem(STORAGE_KEY, JSON.stringify(priorities)); }
  }

  function findGroupHeaderRow(table) {
    return Array.from(table.querySelectorAll("tr")).find((row) => {
      if (row.closest("table") !== table) return false;
      const cells = Array.from(row.querySelectorAll(":scope > th, :scope > td"));
      if (cells.length < 5) return false;
      const labels = cells.map(cellText);
      const has = (...terms) => labels.some(label =>
        terms.some(term => label === term || label.includes(term))
      );
      return has("sede") && has("grupo") &&
        has("horario aula", "horario") && has("profesor") &&
        has("cupo reservado", "cupo") && has("estado");
    });
  }

  function groupRowKey(row, table) {
    const cells = Array.from(row.querySelectorAll(":scope > td, :scope > th"));
    const rowText = cells.map(cell => normalize(cell.innerText || cell.textContent)).join("|");
    const courseRow = table.closest("#tBodyCursos tr");
    const context = courseRow
      ? normalize(courseRow.innerText || courseRow.textContent)
      : normalize(table.parentElement?.parentElement?.innerText || "").slice(0, 180);
    return `${context}::${rowText}`;
  }

  async function enhanceGroupTable(table) {
    if (table.dataset.tecPriorityReady === "true") return;
    const headerRow = findGroupHeaderRow(table);
    if (!headerRow) return;

    const headerCells = Array.from(headerRow.querySelectorAll(":scope > th, :scope > td"));
    const labels = headerCells.map(cellText);
    const stateIndex = labels.findIndex(label => label === "estado" || label.includes("estado"));
    if (stateIndex < 0) return;

    const dataRows = Array.from(table.querySelectorAll("tr")).filter(row =>
      row !== headerRow && row.closest("table") === table &&
      row.querySelectorAll(":scope > td, :scope > th").length === headerCells.length
    );
    if (!dataRows.length) return;

    const priorities = await readPriorities();
    const heading = document.createElement(
      headerCells[stateIndex].tagName.toLowerCase() === "td" ? "td" : "th"
    );
    heading.className = "tec-schedule-priority-heading";
    heading.textContent = "Interés";
    headerCells[stateIndex].insertAdjacentElement("afterend", heading);

    for (const row of dataRows) {
      const cells = Array.from(row.querySelectorAll(":scope > td, :scope > th"));
      const priorityCell = document.createElement("td");
      priorityCell.className = "tec-schedule-priority-cell";
      const select = document.createElement("select");
      select.className = "tec-schedule-priority-select";
      select.setAttribute("aria-label", "Prioridad de interés para este grupo");

      const empty = document.createElement("option");
      empty.value = "";
      empty.textContent = "—";
      select.appendChild(empty);
      for (let value = 1; value <= 10; value++) {
        const option = document.createElement("option");
        option.value = String(value);
        option.textContent = String(value);
        select.appendChild(option);
      }

      const key = groupRowKey(row, table);
      if (priorities[key] !== undefined) select.value = String(priorities[key]);
      select.addEventListener("change", () => savePriority(key, select.value));
      priorityCell.appendChild(select);
      cells[stateIndex].insertAdjacentElement("afterend", priorityCell);
    }

    table.dataset.tecPriorityReady = "true";
    console.info("[TEC Schedule Generator] Columna Interés agregada a una tabla de grupos.");
  }

  let queued = false;
  async function scanForGroups() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(async () => {
      queued = false;
      const courseBody = document.querySelector(COURSE_BODY_SELECTOR);
      const candidates = new Set();
      if (courseBody) courseBody.querySelectorAll("table").forEach(table => candidates.add(table));
      document.querySelectorAll("table").forEach(table => {
        if (findGroupHeaderRow(table)) candidates.add(table);
      });
      for (const table of candidates) await enhanceGroupTable(table);
    });
  }

  window.addEventListener("tec-schedule-dom-change", scanForGroups);
  scanForGroups();
  console.info("[TEC Schedule Generator] Detector preparado para #tBodyCursos y tablas de grupos.");
})();