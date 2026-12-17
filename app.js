"use strict";

const screen = document.querySelector("#screen");
const screenActions = document.querySelector("#screen-actions");
const navigation = document.querySelector("#navigation");
const announcement = document.querySelector("#announcement");
const favoriteStorage = "lookin-demo:favorites:v1";
const tabLabels = [
  ["event", "Событие", "event"], ["authors", "Авторы", "authors"],
  ["favorites", "Избранное", "favorite"], ["route", "Маршрут", "route"], ["tickets", "Билеты", "ticket"]
];
const priceFormatter = new Intl.NumberFormat("ru-RU");
const authorState = { lastHash: "#authors/map", sort: "table", pages: new Map() };
let renderedAuthorHash = null;
const savedAuthors = readFavorites();

function readFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(favoriteStorage));
    return new Set(authors.filter(author => Array.isArray(stored) && stored.includes(author.id)).map(author => author.id));
  } catch {
    return new Set();
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function icon(name, size = 20) {
  if (name === "back") {
    return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M19 12H5M12 5L5 12L12 19" stroke="#1e1e1e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  return `<img class="icon" src="assets/${name}.svg" alt="" width="${size}" height="${size}">`;
}

function route() {
  const match = location.hash.slice(1).split("/");
  try {
    return match.map(decodeURIComponent);
  } catch {
    return ["event"];
  }
}

function hash(path) {
  return "#" + path.split("/").map(encodeURIComponent).join("/");
}

function backLink(path, label) {
  return `<a class="back-link" href="${hash(path)}">${icon("back", 20)}${label}</a>`;
}

function button(label, path, style = "") {
  return `<a class="button ${style}" href="${hash(path)}">${label}</a>`;
}

function renderEvent() {
  return `<div class="stack">
    <article class="card hero">
      <div class="placeholder event-cover" aria-hidden="true"></div>
      <h1>${eventInfo.title}</h1>
      <p class="muted">${eventInfo.theme}</p>
      <div class="event-meta"><span class="date-icon" aria-hidden="true"><small>ФЕВ</small>14</span><div>
        <strong>${eventInfo.date.toLocaleLowerCase("ru")}</strong><p class="muted">${eventInfo.time}</p>
      </div></div>
      <div class="event-meta"><span class="pin-icon" aria-hidden="true">${icon("pin")}</span><div>
        <strong>улица Веткина 4</strong><p class="muted">Москва, Россия</p>
      </div></div>
      <div class="event-buttons">${button("Купить билет", "tickets", "primary")}${button("Гид по площадке", "route")}</div>
    </article>
    <section class="stack compact">
      <h2>Прошедшие события</h2>
      ${archivedEvents.map(event => `<a class="card archive-row" href="${hash("event/archive/" + event.id)}">
        <span class="avatar" aria-hidden="true"></span><span class="grow"><strong>${event.name}</strong><span class="muted">${event.date}</span></span>
        <span class="chevron" aria-hidden="true">›</span></a>`).join("")}
    </section>
  </div>`;
}

function archiveGallery() {
  // В прототипе три кадра одной иллюстрации заменяют фотографии с маркета.
  const positions = ["center", "top", "bottom"];
  return `<section class="archive-gallery" aria-label="Галерея">
    <div class="gallery-heading">
      <h2>Галерея</h2>
      <button type="button" data-step="-1" aria-label="Предыдущее фото">${icon("back", 18)}</button>
      <span class="gallery-count" aria-live="polite">1 / ${positions.length}</span>
      <button type="button" data-step="1" aria-label="Следующее фото">${icon("back", 18)}</button>
    </div>
    <div class="gallery-strip" tabindex="0" role="group" aria-label="Фотографии события">
      ${positions.map(position => `<img src="assets/circus.png" style="object-position: center ${position}" alt="" loading="lazy">`).join("")}
    </div>
  </section>`;
}

function setupGallery(gallery) {
  const strip = gallery.querySelector(".gallery-strip");
  const count = gallery.querySelector(".gallery-count");
  const total = strip.childElementCount;
  const current = () => Math.round(strip.scrollLeft / strip.clientWidth);
  strip.addEventListener("scroll", () => {
    const index = Math.max(0, Math.min(total - 1, current()));
    const label = `${index + 1} / ${total}`;
    if (count.textContent !== label) count.textContent = label;
  });
  gallery.addEventListener("click", event => {
    const control = event.target.closest("[data-step]");
    if (!control) return;
    const next = (current() + Number(control.dataset.step) + total) % total;
    strip.scrollTo({ left: next * strip.clientWidth });
  });
}

function renderArchive(id) {
  const event = archivedEvents.find(candidate => candidate.id === id);
  if (!event) return renderEvent();
  const circus = event.id === "circus";
  return `<article class="stack">
    ${backLink("event", "Все события")}
    ${circus ? '<img class="archive-cover" src="assets/circus.png" alt="Иллюстрация к «Цирковому Луку»">' : ""}
    <p class="eyebrow muted">Прошедшее событие</p>
    <h1>${event.name}</h1>
    <p class="archive-date">${event.date}</p>
    ${circus ? `<p class="muted">Даниловский Event Hall<br>Москва, Дубининская ул., 71</p>
      <h2>Кратко о событии</h2><p>Маркет с цирковой темой, авторским мерчем и квестом для посетителей.</p>
      <h2>Что было на маркете</h2><p>Квест для посетителей<br>Задания у авторов и две гачи с призами.</p>` : ""}
    ${archiveGallery()}
  </article>`;
}

function bookmark(author) {
  const active = savedAuthors.has(author.id);
  const title = active ? `Убрать из избранного: ${author.name}` : `В избранное: ${author.name}`;
  return `<button type="button" class="bookmark" data-favorite="${author.id}" aria-pressed="${active}" aria-label="${title}" title="${title}">${icon("favorite")}</button>`;
}

function authorPath(author, from) {
  return hash(`author/${author.id}/${from}`);
}

function authorCard(author, { row = false, from = "catalog", showTable = true } = {}) {
  const link = authorPath(author, from);
  return `<article class="card author-card ${row ? "author-row" : ""}">
    <a class="avatar" href="${link}" aria-label="${author.name}"></a>
    <div class="grow author-label">
      <a class="author-name" href="${link}">${author.name}</a>
      ${showTable ? `<p class="muted">Стол ${author.table}</p>` : ""}
      <p class="muted">${author.merch}</p>
    </div>
    ${bookmark(author)}
    <a class="author-arrow" href="${link}" aria-label="Открыть профиль — ${author.name}">${icon("back", 18)}</a>
  </article>`;
}

function renderAuthor(id, from, merchOpen) {
  const author = authors.find(candidate => candidate.id === id);
  if (!author) return renderAuthors("catalog");
  const parent = from === "map" ? `authors/map/${author.table}` : "authors/catalog";
  return `<div class="stack">
    ${backLink(parent, "Назад")}
    <article class="card author-profile">
      <span class="avatar" aria-hidden="true"></span>${bookmark(author)}
      <h1>${author.name}</h1>
      <p class="muted">${author.merch}</p>
      <a class="table-link author-entry" href="${hash("authors/map/" + author.table)}">Стол ${author.table} <span>На карте →</span></a>
      <div class="placeholder merch-cover" aria-hidden="true"></div>
      <details class="merch-details"${merchOpen ? " open" : ""}>
        <summary class="button">Карта мерча</summary>
        <p>${author.merch}</p>
        <p class="muted">${author.fandoms.join(" · ")}</p>
      </details>
    </article>
  </div>`;
}

function renderFavorites() {
  const selected = authors.filter(author => savedAuthors.has(author.id));
  return `<h1>Избранное</h1>` + (selected.length ?
    `<div class="stack compact favorites-list">
      ${selected.map(author => authorCard(author, { row: true })).join("")}
      ${button("Добавить авторов", "authors/catalog", "primary fit author-entry")}
    </div>` :
    `<div class="favorites-empty">
      ${icon("favorite", 32)}
      <h2>Здесь будут<br>ваши авторы</h2>
      <p class="muted">Отмечайте интересных участников, чтобы быстро вернуться к ним на маркете.</p>
      ${button("Добавить авторов", "authors/catalog", "primary fit author-entry")}
    </div>`);
}

function tableQuery(query) {
  const match = query.trim().toUpperCase().match(/^(?:СТОЛ\s*)?([AАБBВVГG])\s*(\d{1,2})$/u);
  if (!match) return "";
  const alias = { A: "А", B: "В", V: "В", G: "Г" };
  return (alias[match[1]] || match[1]) + Number(match[2]);
}

function normalize(value) {
  return value.toLocaleLowerCase("ru").replace(/ё/g, "е").trim();
}

function matchingAuthors(query) {
  const table = tableQuery(query);
  if (table) return authors.filter(author => author.table === table);

  const text = normalize(query);
  const numberedName = text.match(/^автор\s*№?\s*(\d+)$/u);
  if (numberedName) {
    const digits = numberedName[1];
    return authors.filter(author => {
      const number = normalize(author.name).match(/^автор\s*(\d+)$/u)?.[1];
      return number && (digits === "0" ? number.startsWith("0") : Number(number) === Number(digits));
    });
  }

  const terms = text.split(/\s+/).filter(Boolean);
  return authors.filter(author => {
    const searchText = normalize([author.name, author.table, author.merch, ...author.fandoms].join(" "));
    return terms.every(term => {
      if (!/^\d+$/.test(term)) return searchText.includes(term);
      return searchText.match(/\d+/g)?.some(number => Number(number) === Number(term));
    });
  });
}

function renderAuthors(view, tableId = "", previousQuery) {
  const selectedTable = hallTables.find(table => table.id === tableId);
  const catalog = view === "catalog";
  const query = previousQuery ?? (catalog ? "" : selectedTable?.id ?? "");
  return `<div class="stack compact">
    <h1>Авторы</h1>
    <div class="subnav" aria-label="Виды раздела «Авторы»">
      <a class="author-entry" href="#authors/map" ${!catalog ? 'aria-current="page"' : ""}>Карта столов</a>
      <a class="author-entry" href="#authors/catalog" ${catalog ? 'aria-current="page"' : ""}>Каталог</a>
    </div>
    <form class="search" data-search="${catalog ? "catalog" : "map"}" role="search">
      <label class="sr-only" for="author-search">Поиск авторов и столов</label>
      <input id="author-search" type="search" name="query" autocomplete="off"
        placeholder="${catalog ? "Имя автора или фандом" : "Имя автора или номер стола"}" value="${escapeHtml(query)}">
    </form>
    ${catalog ? `<label class="sort">Сортировка <select id="sort-order">
      <option value="table">Номер стола: по возрастанию</option>
      <option value="table-desc">Номер стола: по убыванию</option>
      <option value="name">Имя автора: А–Я</option>
    </select></label>` : ""}
    <div id="author-results">${catalog ? renderCatalog(query) : renderMapResults(query, selectedTable)}</div>
  </div>`;
}

function renderCatalog(query) {
  const matched = matchingAuthors(query);
  const compareName = (a, b) => a.name.localeCompare(b.name, "ru", { numeric: true });
  const compareTable = (a, b) => a.table.localeCompare(b.table, "ru", { numeric: true }) || compareName(a, b);
  const sortBy = {
    table: compareTable,
    "table-desc": (a, b) => compareTable(b, a),
    name: compareName
  }[authorState.sort];
  const items = matched.sort(sortBy);
  return items.length ?
    `<div class="author-grid">${items.map(author => authorCard(author)).join("")}</div>` :
    '<p class="empty-note muted" role="status">Авторы не найдены. Попробуйте имя, фандом или номер стола.</p>';
}

function tablePlan(selectedTable) {
  const bounds = selectedTable ?
    { x: Math.max(0, Math.min(175, selectedTable.x - 35)), y: Math.max(0, Math.min(470, selectedTable.y - 54)), w: 175, h: 130 } :
    { x: 0, y: 0, w: 350, h: 600 };

  function position(x, y, w, h) {
    return `left:${(x - bounds.x) / bounds.w * 100}%;top:${(y - bounds.y) / bounds.h * 100}%;width:${w / bounds.w * 100}%;height:${h / bounds.h * 100}%`;
  }

  const visible = hallTables.filter(table => table.x >= bounds.x && table.y >= bounds.y &&
    table.x + table.width <= bounds.x + bounds.w && table.y + table.height <= bounds.y + bounds.h);
  const markers = [[40,381,"А"], [107,344,"Б"], [229,344,"В"], [287,342,"Г"], [95,570,"Вход"]];
  return `<div class="hall-plan ${selectedTable ? "hall-zoom" : ""}" role="group" aria-label="Схема зала">
    ${visible.map(table => `<a href="${hash("authors/map/" + table.id)}" class="hall-table author-entry"
      style="${position(table.x, table.y, table.width, table.height)}" aria-label="Стол ${table.id}"
      ${selectedTable?.id === table.id ? 'aria-current="location"' : ""}><span style="transform:rotate(${table.rotation}deg)">${table.id}</span></a>`).join("")}
    ${selectedTable ? "" : markers.map(([x, y, name]) =>
      `<span class="hall-marker" aria-hidden="true" style="${position(x,y,48,20)}">${name}</span>`).join("")}
  </div>`;
}

function renderMapResults(query, table) {
  const entered = query.trim();
  if (table && entered === table.id) {
    const people = authors.filter(author => author.table === table.id);
    return `<section class="stack compact">
      <div class="table-heading"><strong>Стол ${table.id}</strong>${button("Весь зал", "authors/map", "small author-entry")}</div>
      ${tablePlan(table)}
      <h2>Авторы за столом ${table.id}</h2>
      ${people.length ? people.map(author => authorCard(author, { row: true, from: "map", showTable: false })).join("") :
        '<p class="muted">В демо для этого стола пока нет карточек авторов.</p>'}
    </section>`;
  }
  if (!entered) {
    return `<p class="map-hint muted">Нажмите на стол, чтобы посмотреть авторов. Прокрутите вниз, чтобы увидеть весь зал.</p>${tablePlan()}`;
  }

  const exactTable = hallTables.find(item => item.id === tableQuery(entered));
  const results = matchingAuthors(entered);
  return `<div class="stack compact">
    ${exactTable ? button("Показать стол " + exactTable.id, "authors/map/" + exactTable.id, "primary fit author-entry") : ""}
    ${results.map(author => authorCard(author, { row: true, from: "map" })).join("")}
    ${!exactTable && !results.length ? '<p class="empty-note muted" role="status">Стол или автор не найден. Проверьте запрос.</p>' : ""}
  </div>`;
}

const directions = ["Выход № 1 к театру «Сатирикон»", "По Шереметьевской улице до улицы Веткина", "По улице Веткина до дома 4"];

function renderRoute() {
  const walkingRoute = new URLSearchParams({
    rtext: eventInfo.metroExit.join(",") + "~" + eventInfo.venuePoint.join(","),
    rtt: "pd",
    mode: "routes"
  });
  const [startLat, startLon] = eventInfo.metroExit;
  const [endLat, endLon] = eventInfo.venuePoint;
  const center = [(startLon + endLon) / 2, (startLat + endLat) / 2];
  const widget = "https://yandex.ru/map-widget/v1/?";
  const overviewUrl = widget + new URLSearchParams({
    ll: center.join(","),
    z: "14",
    pt: `${endLon},${endLat}~${startLon},${startLat}`
  });
  const walkingUrl = widget + walkingRoute;
  const mapUrl = "https://yandex.ru/maps/213/moscow/?" + walkingRoute;
  return `<div class="stack">
    <h1>Как добраться</h1>
    <div class="card venue-card"><h2>${eventInfo.venue}</h2><p>${eventInfo.address}</p>
      <p>Метро «${eventInfo.metro}», выход № 1</p><p class="muted">14 февраля · ${eventInfo.time}</p>
    </div>
    <div class="stack compact">
      <div class="map-modes" role="group" aria-label="Вид карты">
        <button type="button" aria-pressed="true" data-map-url="${escapeHtml(overviewUrl)}">Площадка</button>
        <button type="button" aria-pressed="false" data-map-url="${escapeHtml(walkingUrl)}">Пешком от метро</button>
      </div>
      <iframe class="area-map" src="${escapeHtml(overviewUrl)}"
        title="Метро «${eventInfo.metro}» и ${eventInfo.venue} на Яндекс Картах" allowfullscreen></iframe>
      <a class="button dark" href="${escapeHtml(mapUrl)}" target="_blank" rel="noopener noreferrer">Построить маршрут</a>
    </div>
    <section class="stack compact">
      <h2>Путь от метро</h2>
      ${directions.map(label => `<figure class="card directions"><div class="placeholder" aria-hidden="true"></div><figcaption>${label}</figcaption></figure>`).join("")}
    </section>
    <button class="button primary" type="button" data-download-guide>Скачать гид</button>
    <p class="muted small-print">Адрес, схема столов и сохранённые авторы в HTML-файле, который можно открыть без интернета.</p>
  </div>`;
}

function renderTickets() {
  return `<div class="stack compact">
    <h1>Билеты</h1>
    <p class="muted">${ticketEvent}</p>
    ${tickets.map(ticket => `<a class="card ticket-card" href="${hash("tickets/details/" + ticket.id)}">
      <div class="ticket-heading"><h2>${ticket.name}</h2><strong>${priceFormatter.format(ticket.price)} ₽</strong></div>
      <p>${ticket.entry}</p><p class="muted">${ticket.note || ticket.items.join(", ")}</p>
      <span class="ticket-link">Подробнее о билете <span aria-hidden="true">→</span></span>
    </a>`).join("")}
  </div>`;
}

function renderTicketDetails(id) {
  const ticket = tickets.find(candidate => candidate.id === id);
  if (!ticket) return renderTickets();
  screenActions.innerHTML = `<div class="ticket-actions">
    <a class="button primary" href="${ticketUrl}" target="_blank" rel="noopener noreferrer">Купить через Qtickets</a>
    <p class="muted small-print">В демо откроется архивная страница Qtickets</p>
  </div>`;
  return `<div class="stack ticket-details">
    ${backLink("tickets", "К билетам")}
    <p class="muted">${ticketEvent}</p>
    <h1>${ticket.name}</h1>
    <p>${ticket.entry.replace("Ранний вход", "Вход")}</p>
    <div class="ticket-heading price-row">
      ${ticket.entry.startsWith("Ранний") ? '<span class="badge">Ранний вход</span>' : "<span></span>"}
      <strong>${priceFormatter.format(ticket.price)} ₽</strong>
    </div>
    <div class="placeholder ticket-photo">Фото набора</div>
    <section class="card ticket-includes"><h2>Что входит в билет</h2>
      <ul>${ticket.items.map(item => `<li>${item}</li>`).join("")}</ul>
    </section>
  </div>`;
}

function render({ resetScroll = true } = {}) {
  const [section, view, id] = route();
  const isAuthorSection = section === "authors" || section === "author";
  const nextAuthorHash = isAuthorSection ? location.hash : null;
  if (renderedAuthorHash && renderedAuthorHash !== nextAuthorHash) {
    authorState.pages.set(renderedAuthorHash, {
      query: screen.querySelector("#author-search")?.value,
      merchOpen: screen.querySelector(".merch-details")?.open,
      scrollTop: screen.scrollTop
    });
  }
  renderedAuthorHash = nextAuthorHash;
  if (nextAuthorHash) authorState.lastHash = nextAuthorHash;
  const authorPage = authorState.pages.get(nextAuthorHash);

  screenActions.replaceChildren();
  const pages = {
    event: () => view === "archive" ? renderArchive(id) : renderEvent(),
    authors: () => renderAuthors(view, id, authorPage?.query),
    author: () => renderAuthor(view, id, authorPage?.merchOpen),
    favorites: renderFavorites,
    route: renderRoute,
    tickets: () => view === "details" ? renderTicketDetails(id) : renderTickets()
  };
  screen.innerHTML = Object.hasOwn(pages, section) ? pages[section]() : renderEvent();
  const gallery = screen.querySelector(".archive-gallery");
  if (gallery) setupGallery(gallery);
  const activeSection = isAuthorSection ? "authors" : Object.hasOwn(pages, section) ? section : "event";
  navigation.innerHTML = tabLabels.map(([path, label, art]) => `<a href="${path === "authors" ? escapeHtml(authorState.lastHash) : hash(path)}"
    ${path === activeSection ? 'aria-current="page"' : ""}>${icon(art, 20)}<span>${label}</span></a>`).join("");
  const sort = screen.querySelector("#sort-order");
  if (sort) sort.value = authorState.sort;
  if (resetScroll) screen.scrollTop = authorPage?.scrollTop ?? 0;
}

function updateSearch(form) {
  const query = form.elements.query.value;
  const target = screen.querySelector("#author-results");
  if (form.dataset.search === "catalog") {
    target.innerHTML = renderCatalog(query);
  } else {
    const selected = hallTables.find(table => table.id === route()[2]);
    target.innerHTML = renderMapResults(query, selected);
  }
}

function downloadGuide() {
  const favorites = authors.filter(author => savedAuthors.has(author.id));
  const pinned = new Set(favorites.map(author => author.table));
  const svg = hallTables.map(({ id, x, y, width, height, rotation }) => {
    const cx = x + width / 2;
    const cy = y + height / 2;
    const fill = pinned.has(id) ? "#e6c2e9" : "#ededed";
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="3.5" fill="${fill}" stroke="#777" stroke-width=".6"/><text x="${cx}" y="${cy}" transform="rotate(${rotation} ${cx} ${cy})">${id}</text>`;
  }).join("");
  const content = `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Гид LOOKIN</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:560px;margin:32px auto;padding:0 16px}
    svg{width:100%;max-width:400px;border:1px solid #ddd;border-radius:12px}text{font-size:10px;text-anchor:middle;dominant-baseline:central}</style>
    <h1>Гид по арт-маркету «Лук»</h1><p>${eventInfo.theme} · ${eventInfo.date} · ${eventInfo.time}</p>
    <p>${eventInfo.venue} · ${eventInfo.address}<br>Ближайшее метро — «${eventInfo.metro}»</p>
    <h2>Сохранённые авторы</h2>
    ${favorites.length ? `<ul>${favorites.map(author => `<li>${author.name} · стол ${author.table} · ${author.merch}</li>`).join("")}</ul>` :
      "<p>К моменту скачивания список был пуст.</p>"}
    <h2>Карта столов</h2><p>Сиреневым выделены столы сохранённых авторов.</p>
    <svg viewBox="0 0 350 600" role="img" aria-label="Схема столов">${svg}<text x="119" y="580">Вход</text></svg>
    <p>Демонстрационные данные LOOKIN.</p></html>`;
  const url = URL.createObjectURL(new Blob([content], { type: "text/html;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "lookin-guide.html";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announcement.textContent = "Гид скачан";
}

screen.addEventListener("input", event => {
  const form = event.target.closest("[data-search]");
  if (form) updateSearch(form);
});

screen.addEventListener("change", event => {
  if (event.target.id !== "sort-order") return;
  authorState.sort = event.target.value;
  updateSearch(screen.querySelector("[data-search]"));
});

screen.addEventListener("submit", event => {
  if (!event.target.matches("[data-search]")) return;
  event.preventDefault();
  const selected = tableQuery(event.target.elements.query.value);
  if (event.target.dataset.search === "map" && hallTables.some(table => table.id === selected)) {
    const destination = hash("authors/map/" + selected);
    authorState.pages.delete(destination);
    if (location.hash === destination) render();
    else location.hash = destination;
  }
});

screen.addEventListener("click", event => {
  const mapMode = event.target.closest("[data-map-url]");
  if (mapMode && mapMode.getAttribute("aria-pressed") !== "true") {
    for (const mode of screen.querySelectorAll("[data-map-url]")) {
      mode.setAttribute("aria-pressed", String(mode === mapMode));
    }
    screen.querySelector(".area-map").src = mapMode.dataset.mapUrl;
    return;
  }
  const button = event.target.closest("[data-favorite]");
  if (button) {
    const author = authors.find(item => item.id === button.dataset.favorite);
    const active = !savedAuthors.has(author.id);
    if (active) savedAuthors.add(author.id);
    else savedAuthors.delete(author.id);
    try {
      localStorage.setItem(favoriteStorage, JSON.stringify([...savedAuthors]));
    } catch (error) {
      console.warn("Избранное доступно до закрытия страницы.", error);
    }
    announcement.textContent = active ? `${author.name} в избранном` : `${author.name} убран из избранного`;
    if (route()[0] === "favorites") {
      render({ resetScroll: false });
      screen.querySelector(".bookmark, .favorites-empty .button")?.focus({ preventScroll: true });
    } else {
      const replacement = document.createElement("template");
      replacement.innerHTML = bookmark(author);
      button.replaceWith(replacement.content.firstElementChild);
      screen.querySelector(`[data-favorite="${author.id}"]`)?.focus({ preventScroll: true });
    }
    return;
  }
  if (event.target.closest("[data-download-guide]")) downloadGuide();

  const entry = event.target.closest("a.author-entry");
  if (entry && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    authorState.pages.delete(entry.hash);
    if (location.hash === entry.hash) render();
  }
});

window.addEventListener("hashchange", () => {
  render();
  screen.focus({ preventScroll: true });
});
render();
