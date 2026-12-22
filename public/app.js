let personal = false;
let printing = false,
  previousPage;
const $ = (s) => document.querySelector(s),
  dialog = $("dialog"),
  section = $("section");
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (x) => "&#" + x.charCodeAt(0) + ";");
const ico = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[k] +
  "</svg>";
const btn = (label, action, icon = "", cls = "") =>
  `<button type="button" class="${cls}" data-go="${esc(action)}">${icon ? ico(icon) : ""}${esc(label)}</button>`;
const tile = (icon, i) => `<span class="tile c${i % 4}">${ico(icon)}</span>`;
const euro = (n) =>
  Number(n).toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " €";
const tabs = {
  products: ["Товары", "package", "товар"],
  makers: ["Производители", "factory", "производителя"],
  suppliers: ["Поставщики", "truck", "поставщика"],
  offers: ["Предложения", "tags", "предложение"],
  quotes: ["Наши КП", "file-text", "КП"],
  reports: ["Отчёты", "chart-column"],
  settings: ["Данные", "database"],
};
const pagesDemo = location.hostname.endsWith(".github.io");
const key = pagesDemo ? "nex-demo-v1" : "nex-market-v1";
let db,
  tab = "products",
  pid = "",
  query = "",
  filter = "",
  cat = "",
  page = 1,
  sort = -1,
  dir = 1,
  rows,
  cols,
  shared = !pagesDemo && location.protocol !== "file:",
  editable = true,
  rev = 0;
const get = (t, id) => db[t].find((x) => x.id === id);
const offers = (id) =>
  db.offers
    .filter((o) => o.product === id)
    .sort((a, b) => a.price - b.price || a.days - b.days);
const nameOf = (t, id) => get(t, id)?.name || "—";
function go(t, id = "") {
  tab = t;
  pid = id;
  query = filter = cat = "";
  page = 1;
  sort = -1;
  dir = 1;
  render();
}
function render() {
  const product = get("products", pid),
    title = product?.name || tabs[tab][0];
  const nav = (keys) =>
    keys
      .split(" ")
      .map((k) =>
        btn(tabs[k][0], "tab:" + k, tabs[k][1], tab === k ? "active" : ""),
      )
      .join("");
  $("aside").innerHTML =
    `<div class="logo">${ico("layers")}Nex${btn("", "close", "x", "mobile bare spacer")}</div>
<nav><small>Справочники</small>${nav("products makers suppliers")}<small>Коммерция</small>${nav("offers quotes reports")}</nav>
<footer><nav>${nav("settings")}</nav><br><b>${db.demo ? "Демо-данные" : "Рабочая база"}</b><small>${personal ? "Личная база · GitHub" : shared ? (editable ? "Общая база · редактор" : "Общая база · просмотр") : "Хранятся в этом браузере"}</small></footer>`;
  $("header").innerHTML =
    btn("", "menu", "menu", "bare mobile") +
    '<span class="crumb">Рабочее пространство</span>' +
    ico("chevron-right") +
    esc(tabs[tab][0]) +
    '<span class="spacer">🇪🇺 &nbsp; Рынок ЕС &nbsp; · &nbsp; EUR</span>' +
    (shared && !personal ? '<a href="/logout">Выйти</a>' : "");
  const add = product ? "offers" : tab;
  section.innerHTML = `<div class="row"><div class="heading">${product ? btn("К товарам", "tab:products", "arrow-left", "bare") : ""}<h1>${esc(title)}</h1></div><div class="spacer"></div>
${tab === "settings" ? "" : btn("Экспорт", "csv", "download")}${tab === "reports" ? btn("Печать", "print", "printer") : editable && tabs[add][2] ? btn("Добавить " + tabs[add][2], "edit:" + add, "plus", "primary") : ""}</div>`;
  if (tab === "settings") {
    section.innerHTML +=
      '<div class="panel padded"><h3>' +
      (personal
        ? "Личная база GitHub Codespaces"
        : shared
          ? "Общая база"
          : "Локальная база") +
      "</h3><p>" +
      (personal
        ? "При удалении среды записи исчезнут. Скачивайте копии и оставляйте порт 3000 приватным."
        : shared
          ? "Изменения доступны коллегам после обновления страницы."
          : "Изменения сохраняются только в текущем браузере. Для переноса используйте копию JSON.") +
      "</p><p>" +
      (db.demo
        ? "Пример содержит вымышленные компании, цены и контакты. Перед началом работы создайте пустую базу."
        : "Сохраняйте резервные копии регулярно.") +
      '</p><br><div class="row">' +
      btn("Скачать копию", "backup", "download") +
      (editable
        ? btn("Восстановить", "restore", "database") +
          btn("Пустая база", "empty", "", "danger") +
          btn("Загрузить пример", "demo")
        : "") +
      "</div></div>";
    return;
  }
  if (product) {
    const m = get("makers", product.maker);
    section.innerHTML += `<div class="panel padded"><div class="row"><b>${esc(product.sku)}</b> · ${esc(m.name)} · ${esc(m.country)} · ${esc(product.category)}<div class="spacer"></div>${editable ? btn("Изменить", "edit:products:" + pid, "pencil") : ""}</div><p class="wrap">Состав — ${esc(product.parts || "нет данных")}</p><p>${/^https?:\/\//i.test(product.sheet) ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(product.sheet) + '">Открыть datasheet ↗</a>' : "Datasheet не добавлен"}</p></div><br><h3>Сравнение поставщиков · ${offers(pid).length}</h3>`;
  } else if (["products", "reports"].includes(tab)) {
    section.innerHTML +=
      '<div class="cards">' +
      Object.keys(tabs)
        .slice(0, 4)
        .map(
          (k, i) =>
            `<button class="card" data-go="tab:${k}">${tile(tabs[k][1], i)}<div><small>${["Товаров", "Производителей", "Поставщиков", "Предложений"][i]}</small><b>${db[k].length}</b></div></button>`,
        )
        .join("") +
      "</div>";
  }
  let filters = "";
  if (!pid && ["products", "reports"].includes(tab))
    filters =
      selectFilter(
        "filter",
        "Все производители",
        db.makers.map((m) => [m.id, m.name]),
      ) +
      selectFilter(
        "cat",
        "Все категории",
        [...new Set(db.products.map((p) => p.category))].map((c) => [c, c]),
      );
  if (tab === "offers")
    filters = selectFilter(
      "filter",
      "Все товары",
      db.products.map((p) => [p.id, p.name + " · " + p.sku]),
    );
  section.innerHTML += `<div class="panel"><div class="row tools"><label class="search">${ico("search")}<input type="search" value="${esc(query)}" placeholder="${tab === "products" && !pid ? "Поиск по названию, артикулу…" : "Поиск по таблице…"}"></label><div class="spacer"></div>${filters}</div><div id="grid"></div></div>`;
  $(".search input").oninput = (e) => {
    query = e.target.value;
    page = 1;
    grid();
  };
  for (const el of document.querySelectorAll(".tools select"))
    el.onchange = () => {
      if (el.id === "filter") filter = el.value;
      else cat = el.value;
      page = 1;
      grid();
    };
  grid();
}
function selectFilter(id, title, list) {
  return (
    '<select id="' +
    id +
    '"><option value="">' +
    title +
    "</option>" +
    list
      .map(
        ([v, n]) =>
          '<option value="' +
          esc(v) +
          '" ' +
          ((id === "filter" ? filter : cat) === v ? "selected" : "") +
          ">" +
          esc(n) +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}
function grid() {
  rows = [];
  const add = (action, values, html = {}) =>
    rows.push({ action, values, html });
  if (pid || tab === "offers") {
    cols = [
      "Товар",
      "Поставщик",
      "Страна",
      "Цена, €",
      "Срок, дн.",
      "Обновлено",
      "Контакт",
    ];
    for (const o of pid ? offers(pid) : db.offers) {
      if (filter && filter !== o.product) continue;
      const s = get("suppliers", o.supplier),
        p = get("products", o.product);
      add(
        "edit:offers:" + o.id,
        [
          p.name + " · " + p.sku,
          s.name,
          s.country,
          o.price,
          o.days,
          o.date,
          s.contact,
        ],
        { 3: '<b class="money">' + euro(o.price) + "</b>", 4: o.days + " дн." },
      );
    }
  } else if (tab === "products" || tab === "reports") {
    cols = [
      "Товар",
      "Производитель",
      "Категория",
      "Поставщики",
      "Мин. цена, €",
      "Срок при мин. цене, дн.",
    ];
    if (tab === "reports")
      cols.push(
        "Макс. цена, €",
        "Мин. срок, дн.",
        "Поставщик по мин. цене",
        "Состав",
        "Datasheet",
      );
    db.products.forEach((p, i) => {
      if ((filter && p.maker !== filter) || (cat && p.category !== cat)) return;
      const m = get("makers", p.maker),
        list = offers(p.id),
        best = list[0],
        count = new Set(list.map((o) => o.supplier)).size;
      let values = [
        p.name + " " + p.sku,
        m.name,
        p.category,
        count,
        best?.price,
        best?.days,
      ];
      if (tab === "reports")
        values.push(
          list.at(-1)?.price,
          best ? Math.min(...list.map((o) => o.days)) : null,
          nameOf("suppliers", best?.supplier),
          p.parts,
          p.sheet,
        );
      add("product:" + p.id, values, {
        0: `<div class="flex">${tile(icons[p.icon] ? p.icon : "package", i)}<div><b>${esc(p.name)}</b><small>${esc(p.sku)}</small></div></div>`,
        1: esc(m.country.split(" ")[0]) + " &nbsp;" + esc(m.name),
        3: '<span class="badge">' + ico("truck") + count + "</span>",
        4: best ? '<b class="money">' + euro(best.price) + "</b>" : "—",
        5: best ? best.days + " дн." : "—",
      });
    });
  } else if (tab === "quotes") {
    cols = [
      "Клиент",
      "Товар",
      "Кол-во",
      "Цена, €",
      "Сумма, €",
      "Срок, дн.",
      "Действует до",
      "Статус",
    ];
    for (const q of db.quotes)
      add(
        "quote:" + q.id,
        [
          q.client,
          nameOf("products", q.product),
          q.qty,
          q.price,
          +(q.qty * q.price).toFixed(2),
          q.days,
          q.until,
          q.status,
        ],
        {
          4: euro(q.qty * q.price),
          7: '<span class="badge">' + esc(q.status) + "</span>",
        },
      );
  } else {
    cols = [
      "Компания",
      "Страна",
      "Контакт",
      tab === "makers" ? "Товары" : "Предложения",
    ];
    for (const c of db[tab])
      add("edit:" + tab + ":" + c.id, [
        c.name,
        c.country,
        c.contact,
        tab === "makers"
          ? db.products.filter((p) => p.maker === c.id).length
          : db.offers.filter((o) => o.supplier === c.id).length,
      ]);
  }
  rows = rows.filter((r) =>
    r.values.join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  if (sort >= 0)
    rows.sort(
      (a, b) =>
        dir *
        String(a.values[sort] ?? "").localeCompare(
          String(b.values[sort] ?? ""),
          "ru",
          { numeric: true },
        ),
    );
  if (sort >= 0 && rows.some((r) => typeof r.values[sort] === "number"))
    rows.sort(
      (a, b) =>
        dir * ((a.values[sort] ?? Infinity) - (b.values[sort] ?? Infinity)),
    );
  const size = printing ? Math.max(rows.length, 1) : 10,
    pages = Math.ceil(rows.length / size);
  page = Math.max(1, Math.min(pages, page));
  $("#grid").innerHTML =
    '<div class="scroll"><table><thead><tr>' +
    cols
      .map(
        (c, i) =>
          "<th>" +
          btn(
            c + (sort === i ? (dir > 0 ? " ↑" : " ↓") : ""),
            "sort:" + i,
            sort === i ? "" : "arrow-up-down",
          ) +
          "</th>",
      )
      .join("") +
    "<th></th></tr></thead><tbody>" +
    rows
      .slice((page - 1) * size, page * size)
      .map(
        (r) =>
          '<tr data-go="' +
          r.action +
          '">' +
          r.values
            .map((v, i) => "<td>" + (r.html[i] ?? esc(v ?? "—")) + "</td>")
            .join("") +
          "<td>" +
          btn("", r.action, "chevron-right", "bare muted") +
          "</td></tr>",
      )
      .join("") +
    '</tbody></table></div><div class="bottom row">' +
    (rows.length
      ? (page - 1) * size +
        1 +
        "–" +
        Math.min(page * size, rows.length) +
        " из " +
        rows.length
      : "Нет записей") +
    '<div class="spacer"></div>' +
    Array.from({ length: pages }, (_, i) => i + 1)
      .filter((n) => Math.abs(n - page) < 3 || n === pages || n === 1)
      .map((n) => btn(n, "page:" + n, "", page === n ? "active" : ""))
      .join("") +
    "</div>";
}
function modal(title, body) {
  dialog.innerHTML =
    '<div class="row"><h2>' +
    esc(title) +
    "</h2>" +
    btn("", "close", "x", "bare spacer") +
    "</div>" +
    body;
  dialog.showModal();
}
function inform(msg) {
  if (dialog.open) {
    let el = $("dialog .error");
    if (!el) {
      el = document.createElement("p");
      el.className = "error danger";
      dialog.append(el);
    }
    el.textContent = msg;
    return;
  }
  $("#toast").textContent = msg;
  $("#toast").style.display = "block";
  setTimeout(() => ($("#toast").style.display = "none"), 3000);
}
function edit(t, id) {
  let obj = get(t, id) || {
    product: pid,
    date: new Date().toISOString().slice(0, 10),
    qty: 1,
  };
  let body = "";
  for (const [k, label] of Object.entries(fields[t])) {
    let v = obj[k] ?? "",
      list = refs[k]
        ? db[refs[k]].map((c) => [c.id, c.name + (c.sku ? " · " + c.sku : "")])
        : (k === "country" ? countries : k === "status" ? statuses : null)?.map(
            (s) => [s, s],
          );
    if (list && !list.length)
      return modal(
        "Заполните справочник",
        "<p>Сначала добавьте запись в раздел «" +
          tabs[refs[k]][0] +
          "».</p><br>" +
          btn("Перейти", "tab:" + refs[k], "arrow-left"),
      );
    const type = numbers.includes(k)
      ? "number"
      : ["date", "until"].includes(k)
        ? "date"
        : k === "sheet"
          ? "url"
          : "text";
    let attr =
      'name="' +
      k +
      '" ' +
      (optional.includes(k) ? "" : "required ") +
      (editable ? "" : "disabled ");
    body +=
      "<label>" +
      label +
      (list
        ? "<select " +
          attr +
          ">" +
          list
            .map(
              ([val, n]) =>
                '<option value="' +
                esc(val) +
                '" ' +
                (v === val ? "selected" : "") +
                ">" +
                esc(n) +
                "</option>",
            )
            .join("") +
          "</select>"
        : ["parts", "notes"].includes(k)
          ? "<textarea " + attr + ">" + esc(v) + "</textarea>"
          : "<input " +
            attr +
            'type="' +
            type +
            '" value="' +
            esc(v) +
            '" min="' +
            (k === "qty" ? 1 : 0) +
            '" step="' +
            (k === "price" ? 0.01 : 1) +
            '" maxlength="300">') +
      "</label>";
    if (editable && t === "quotes" && k === "price")
      body +=
        '<div class="row"><label>Наценка к мин. цене, %<input id="markup" type="number" value="20" min="0" step="any"></label>' +
        btn("Рассчитать", "calculate") +
        "</div>";
  }
  modal(
    id ? tabs[t][0] : "Добавить " + tabs[t][2],
    "<form>" +
      body +
      '<div class="row">' +
      (editable && id
        ? btn("Удалить", "delete:" + t + ":" + id, "trash-2", "danger")
        : "") +
      '<div class="spacer"></div>' +
      btn("Закрыть", "close") +
      (editable ? '<button class="primary">Сохранить</button>' : "") +
      "</div></form>",
  );
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const item = {
      ...(t === "products" ? { icon: obj.icon || "package" } : {}),
      id: id || crypto.randomUUID(),
    };
    for (const [k, v] of new FormData(e.target))
      item[k] = numbers.includes(k) ? Number(v) : v.trim();
    if (
      t === "products" &&
      db.products.some(
        (p) =>
          p.id !== id &&
          p.maker === item.maker &&
          p.sku.toLowerCase() === item.sku.toLowerCase(),
      )
    )
      return inform("У производителя уже есть такой артикул.");
    if (
      t === "offers" &&
      db.offers.some(
        (o) =>
          o.id !== id &&
          o.product === item.product &&
          o.supplier === item.supplier,
      )
    )
      return inform(
        "Для этого поставщика уже есть цена. Измените существующую запись.",
      );
    const next = structuredClone(db);
    if (!id) {
      page = 1;
      filter = cat = query = "";
    }
    if (id)
      Object.assign(
        next[t].find((x) => x.id === id),
        item,
      );
    else next[t].unshift(item);
    save(next);
  };
}
async function save(next, reset = false) {
  try {
    if (!valid(next))
      return inform(
        "Проверьте поля и ссылки. Перед удалением уберите связанные записи.",
      );
    if (shared) {
      const res = await fetch("./api/data", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rev, data: next }),
      });
      if (!res.ok)
        return inform(
          res.status === 409
            ? "Коллега обновил базу. Обновите страницу перед повтором."
            : "Ошибка записи в общую базу.",
        );
      rev = (await res.json()).rev;
    } else localStorage.setItem(key, JSON.stringify(next));
    db = next;
    dialog.close();
    if (reset || (pid && !get("products", pid))) go("products");
    else render();
    inform("Сохранено");
  } catch {
    inform("Не удалось сохранить данные");
  }
}
function download(file, str) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([str], { type: "application/octet-stream" }),
  );
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function quote(id) {
  const q = get("quotes", id),
    p = get("products", q.product);
  modal(
    "Коммерческое предложение",
    `<p>${esc(q.company)}</p><br><b>Кому — ${esc(q.client)}</b><p>Действует до ${esc(q.until)}</p><br><h3>${esc(p.name)} · ${esc(p.sku)}</h3><p>${esc(nameOf("makers", p.maker))}</p><p>${q.qty} шт. × ${euro(q.price)}</p><p>Срок поставки — ${q.days} дн.</p><p class="wrap">${esc(q.notes)}</p><br><h2>Итого ${euro(q.qty * q.price)}</h2><br><div class="row">${editable ? btn("Изменить", "edit:quotes:" + id, "pencil") : ""}${btn("Печать / PDF", "print", "printer", "primary")}</div>`,
  );
}
document.onclick = (e) => {
  const target = e.target.closest("[data-go]");
  if (!e.target.closest("aside")) $("aside").classList.remove("open");
  if (!target) return;
  const [a, t, id] = target.dataset.go.split(":");
  if (a !== "menu") $("aside").classList.remove("open");
  switch (a) {
    case "menu":
      $("aside").classList.add("open");
      break;
    case "close":
      dialog.close();
      break;
    case "tab":
      dialog.close();
      go(t);
      break;
    case "product":
      go("products", t);
      break;
    case "quote":
      quote(t);
      break;
    case "page":
      page = +t;
      grid();
      break;
    case "sort":
      dir = sort === +t ? -dir : 1;
      sort = +t;
      page = 1;
      grid();
      break;
    case "edit":
      edit(t, id);
      break;
    case "delete":
      if (confirm("Удалить запись?"))
        save({ ...db, [t]: db[t].filter((c) => c.id !== id) });
      break;
    case "calculate": {
      const f = $("form").elements,
        best = offers(f.product.value)[0];
      if (!best) return inform("Для товара нет предложений.");
      f.price.value = (
        best.price *
        (1 + Number($("#markup").value) / 100)
      ).toFixed(2);
      f.days.value = best.days;
      break;
    }
    case "print":
      window.print();
      break;
    case "csv":
      download(
        "Nex-" + tabs[tab][0] + ".csv",
        "\uFEFF" +
          [cols, ...rows.map((r) => r.values)]
            .map((line) =>
              line
                .map(
                  (v) =>
                    '"' +
                    String(v ?? "")
                      .replace(/^[\s]*[=+@-]/, "'$&")
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(";"),
            )
            .join("\r\n"),
      );
      break;
    case "backup":
      download("Nex.json", JSON.stringify(db, null, 2));
      break;
    case "restore": {
      const file = document.createElement("input");
      file.type = "file";
      file.accept = ".json";
      file.onchange = async () => {
        try {
          const next = JSON.parse(await file.files[0].text());
          if (confirm("Заменить текущую базу данными из файла?"))
            save(next, true);
        } catch {
          inform("Ошибка чтения файла");
        }
      };
      file.click();
      break;
    }
    case "demo":
    case "empty":
      if (
        confirm(
          "Заменить всю базу? Несохранённые в резервной копии данные будут потеряны.",
        )
      )
        save(
          a === "demo"
            ? example()
            : {
                demo: false,
                makers: [],
                products: [],
                suppliers: [],
                offers: [],
                quotes: [],
              },
          true,
        );
      break;
  }
};
async function init() {
  if (shared) {
    const res = await fetch("/api/data");
    if (!res.ok) throw Error();
    const result = await res.json();
    personal = result.personal;
    db = result.data;
    rev = result.rev;
    editable = result.editable;
  } else db = JSON.parse(localStorage.getItem(key)) || example();
  render();
}
init().catch(
  () =>
    (section.innerHTML =
      "<h2>База недоступна</h2><p>Обновите страницу для повторного входа.</p>"),
);
window.onbeforeprint = () => {
  if ($("#grid")) {
    previousPage = page;
    printing = true;
    grid();
  }
};
window.onafterprint = () => {
  if (printing) {
    printing = false;
    page = previousPage;
    grid();
  }
};

if(pagesDemo) document.querySelector("#demo-notice").hidden=false;
