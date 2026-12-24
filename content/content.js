(() => {
  "use strict";

  const STORAGE_KEY = "tecScheduleGroupPriorities";
  const TABLE_HEADERS = [
    "sede", "grupo", "horario aula", "profesor", "cupo reservado", "estado"
  ];

  const normalize = (value) => (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s\-_/]+/g, " ")
    .replace(/[^\w ]/g, "")
    .trim();

  const readPriorities = async () => {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY);
      return result[STORAGE_KEY] || {};
    } catch (error) {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      } catch {
        return {};
      }
    }
  };

  const savePriority = async (key, value) => {
    const priorities = await readPriorities();
    if (value === "") delete priorities[key];
    else priorities[key] = Number(value);

    try {
      await chrome.storage.local.set({ [STORAGE_KEY]: priorities });
    } catch (error) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(priorities));
    }
  };

  const makeGroupKey = (cells) => cells
    .map((cell) => normalize(cell.innerText || cell.textContent))
    .join("|");

  const addPriorityColumn = async (table) => {
    if (table.dataset.tecPriorityReady === "true") return;

    const headerRow = Array.from(table.querySelectorAll("thead tr"))
      .find((row) => row.querySelectorAll("th,td").length > 0)
      || Array.from(table.querySelectorAll("tr"))
        .find((row) => row.querySelectorAll("th").length > 0);

    if (!headerRow) return;

    const headers = Array.from(headerRow.querySelectorAll("th,td"));
    const normalizedHeaders = headers.map((cell) => normalize(cell.innerText || cell.textContent));
    const hasRequiredHeaders = TABLE_HEADERS.every((required) =>
      normalizedHeaders.some((header) => header === required || header.includes(required))
    );

    if (!hasRequiredHeaders) return;

    const stateIndex = normalizedHeaders.findIndex((header) => header === "estado" || header.includes("estado"));
    if (stateIndex < 0) return;

    const priorities = await readPriorities();

    const header = document.createElement(headers[0].tagName.toLowerCase() === "td" ? "td" : "th");
    header.className = "tec-schedule-priority-heading";
    header.textContent = "Interés";
    header.scope = "col";
    headers[stateIndex].insertAdjacentElement("afterend", header);

    const rows = Array.from(table.querySelectorAll("tbody tr"));
    rows.forEach((row) => {
      const cells = Array.from(row.querySelectorAll(":scope > td, :scope > th"));
      if (cells.length !== headers.length) return;

      const stateCell = cells[stateIndex];
      const priorityCell = document.createElement("td");
      priorityCell.className = "tec-schedule-priority-cell";

      const select = document.createElement("select");
      select.className = "tec-schedule-priority-select";
      select.setAttribute("aria-label", "Prioridad de interés para este grupo");

      const emptyOption = document.createElement("option");
      emptyOption.value = "";
      emptyOption.textContent = "—";
      select.appendChild(emptyOption);

      for (let score = 1; score <= 10; score += 1) {
        const option = document.createElement("option");
        option.value = String(score);
        option.textContent = String(score);
        select.appendChild(option);
      }

      const key = makeGroupKey(cells);
      if (priorities[key] !== undefined) select.value = String(priorities[key]);

      select.addEventListener("change", () => {
        savePriority(key, select.value);
      });

      priorityCell.appendChild(select);
      stateCell.insertAdjacentElement("afterend", priorityCell);
    });

    table.dataset.tecPriorityReady = "true";
  };

  let scheduled = false;
  const scanTables = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(async () => {
      scheduled = false;
      const tables = Array.from(document.querySelectorAll("table"));
      for (const table of tables) await addPriorityColumn(table);
    });
  };

  window.addEventListener("tec-schedule-dom-change", scanTables);
  scanTables();
  console.info("[TEC Schedule Generator] Detector de grupos iniciado.");
})();