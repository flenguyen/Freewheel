import { test } from "node:test";
import assert from "node:assert/strict";
import { renderRoutes } from "../public/js/view/startMenu.js";

const routes = ["Hill", "Bay"].map((name) => ({ id: name, name, players: 0, length_m: 2000, elevation_gain_m: 40 }));

function picker(t) {
  function node() {
    return {
      dataset: {}, children: [],
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      addEventListener(name, listener) { this[name] = listener; },
      setAttribute(name, value) { this[name] = value; },
      getAttribute(name) { return this[name]; },
      get firstElementChild() { return this.children[0]; },
      querySelector(selector) {
        return this.children.find((item) => item.className?.split(" ").includes(selector.slice(1))) ??
          this.children.map((item) => item.querySelector(selector)).find(Boolean);
      },
    };
  }
  globalThis.document = { createElement: node };
  t.after(() => { delete globalThis.document; });
  const list = node();
  renderRoutes(list, routes, "Hill", () => {});
  return list;
}

test("selecting another route keeps the focused button mounted and updates its action", (t) => {
  const list = picker(t);
  const bay = list.children[1].firstElementChild;
  let picked;
  renderRoutes(list, routes, "Bay", (id) => { picked = id; });
  assert.equal(list.children[1].firstElementChild, bay);
  assert.equal(bay["aria-pressed"], "true");
  assert.equal(list.children[0].firstElementChild["aria-pressed"], "false");
  bay.click();
  assert.equal(picked, "Bay");
});

test("live rider counts change in place while browsing routes", (t) => {
  const list = picker(t);
  const hill = list.firstElementChild.firstElementChild;
  renderRoutes(list, [{ ...routes[0], players: 3 }, routes[1]], "Hill", () => {});
  assert.equal(list.firstElementChild.firstElementChild, hill);
  assert.equal(hill.querySelector(".route-riders").textContent, "3 riders");
});
