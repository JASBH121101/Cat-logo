import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  buildAdminProductSearchText,
  normalizeAdminSearchText,
  paginateAdminRows
} from "../admin-inventory-utils.mjs";

const root = new URL("../", import.meta.url);
const admin = await readFile(new URL("admin.js", root), "utf8");
const html = await readFile(new URL("admin.html", root), "utf8");
const css = await readFile(new URL("admin-inventory.css", root), "utf8");
const regressionRunner = await readFile(new URL("tests/run-regression-suite.mjs", root), "utf8");

test("inventory search normalizes accents, case and repeated whitespace", () => {
  assert.equal(normalizeAdminSearchText("  Amadérado   FRESCO "), "amaderado fresco");
  assert.equal(normalizeAdminSearchText("  JB   Parfums "), "jb parfums");
});

test("inventory search indexes product tags, subcategory, descriptions and specifications", () => {
  const product = {
    name: "Galaxy S25",
    brand: "Samsung",
    subcategory: "Gama premium",
    description: "Equipo con pantalla AMOLED",
    tags: ["Top Gaming", "Alto rendimiento"],
    specs: { RAM: "12 GB", almacenamiento: "512 GB" }
  };
  const index = buildAdminProductSearchText(product);
  for (const term of ["galaxy s25", "samsung", "gama premium", "amoled", "top gaming", "12 gb", "512 gb"]) {
    assert.ok(index.includes(normalizeAdminSearchText(term)), "search index must include " + term);
  }
});

test("perfume search indexes concentration, volume, audience, family and all note layers", () => {
  const product = {
    name: "Yara Candy",
    catalog_type: "perfumery",
    perfume_details: {
      family: "arabes",
      scent_family: "Gourmand",
      concentration: "EDP",
      volume_ml: 100,
      audience: "Femenino",
      top_notes: ["Fresa", "Mandarina"],
      heart_notes: "Caramelo",
      base_notes: "Vainilla"
    }
  };
  const index = buildAdminProductSearchText(product, value => value === "arabes" ? "Árabes" : value);
  for (const term of ["arabes", "gourmand", "edp", "100", "femenino", "fresa", "caramelo", "vainilla"]) {
    assert.ok(index.includes(normalizeAdminSearchText(term)), "perfume index must include " + term);
  }
});

test("pagination returns stable, non-overlapping pages and covers every row once", () => {
  const rows = Array.from({ length: 47 }, (_, index) => ({ id: index + 1 }));
  const first = paginateAdminRows(rows, 1, 20);
  const second = paginateAdminRows(rows, 2, 20);
  const third = paginateAdminRows(rows, 3, 20);
  assert.deepEqual([first.start, first.end, first.pageCount, first.hasPrevious, first.hasNext], [1, 20, 3, false, true]);
  assert.deepEqual([second.start, second.end, second.pageCount, second.hasPrevious, second.hasNext], [21, 40, 3, true, true]);
  assert.deepEqual([third.start, third.end, third.pageCount, third.hasPrevious, third.hasNext], [41, 47, 3, true, false]);
  assert.deepEqual([...first.items, ...second.items, ...third.items].map(row => row.id), rows.map(row => row.id));
});

test("pagination clamps stale pages after filtering and handles empty or invalid input", () => {
  const rows = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const clamped = paginateAdminRows(rows, 8, 2);
  assert.equal(clamped.page, 2);
  assert.deepEqual(clamped.items, [{ id: 3 }]);
  assert.equal(clamped.hasNext, false);
  assert.equal(clamped.hasPrevious, true);

  const empty = paginateAdminRows([], 4, 20);
  assert.equal(empty.total, 0);
  assert.equal(empty.page, 1);
  assert.equal(empty.pageCount, 1);
  assert.deepEqual(empty.items, []);
  assert.equal(empty.start, 0);
  assert.equal(empty.end, 0);

  const invalid = paginateAdminRows(rows, Number.NaN, 0);
  assert.equal(invalid.page, 1);
  assert.equal(invalid.pageSize, 20);
});

test("four inventory lists have independent pagination, reset controls and accessible page navigation", () => {
  const keys = ["published", "unpublished", "drafts", "trash"];
  for (const key of keys) {
    assert.match(html, new RegExp('data-admin-pagination="' + key + '"'));
    assert.match(html, new RegExp('data-clear-admin-list-filters="' + key + '"'));
    assert.match(html, new RegExp('data-admin-list-search="' + key + '"'));
  }
  assert.match(admin, /const adminListPages = \{ published: 1, unpublished: 1, drafts: 1, trash: 1 \}/);
  assert.match(admin, /drafts:\s*"draft-search"/);
  assert.match(admin, /paginateAdminRows\(rows, adminListPages\[key\], ADMIN_LIST_PAGE_SIZE\)/);
  assert.match(admin, /resetAdminListPages\(input\.dataset\.adminListSearch\)/);
  assert.match(admin, /data-admin-page-action/);
  assert.match(html, /aria-live="polite">Página 1 de 1/);
  assert.match(html, /aria-controls="draft-product-list"/);
});

test("inventory pagination remains responsive, theme-aware and keyboard-visible", () => {
  assert.match(css, /\.admin-list-pagination\[hidden\]\s*\{\s*display:\s*none !important;/);
  assert.match(css, /\.admin-list-pagination button:focus-visible/);
  assert.match(css, /html\[data-theme="dark"\] body\.admin-body \.admin-list-pagination button/);
  assert.match(css, /@media \(max-width: 520px\)/);
  assert.match(css, /\.admin-list-pagination-actions\s*\{[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/s);
});

test("exclusive toggle accessible name retains its visible Destacar label in every state", () => {
  assert.match(html, /id="toggle-product-exclusive"[^>]*aria-label="Destacar en el catálogo"/);
  assert.match(admin, /setAttribute\("aria-label", productIsFeatured \? "Destacar: destacado \/ exclusivo activado" : "Destacar en el catálogo"\)/);
  assert.match(admin, /setAttribute\("aria-label", value \? "Destacar: exclusividad activada" : "Destacar en el catálogo"\)/);
});

test("inventory regression tests are part of the standard admin test group", () => {
  assert.match(regressionRunner, /tests\/admin-inventory-pagination\.test\.mjs/);
});
