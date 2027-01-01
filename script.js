      (function () {
        var filterButtons = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
        var workCount = document.getElementById("work-count");
        var activeFilter = "all";

        // Read the cards from the page each time instead of once at load: the
        // cards rendered from projects.json replace the hand-written ones after
        // this script has already run.
        function currentCards() {
          return Array.prototype.slice.call(document.querySelectorAll(".project-card"));
        }

        function applyFilter(filter) {
          var visible = 0;
          activeFilter = filter;

          currentCards().forEach(function (card) {
            var categories = (card.getAttribute("data-category") || "").split(" ");
            var shouldShow = filter === "all" || categories.indexOf(filter) !== -1;
            card.hidden = !shouldShow;
            if (shouldShow) visible += 1;
          });

          filterButtons.forEach(function (button) {
            button.setAttribute("aria-pressed", String(button.getAttribute("data-filter") === filter));
          });

          if (workCount) {
            workCount.textContent = "Showing " + visible + (visible === 1 ? " project" : " projects");
          }
        }

        filterButtons.forEach(function (button) {
          button.addEventListener("click", function () {
            applyFilter(button.getAttribute("data-filter"));
          });
        });

        // The count label states how many cards are actually in the grid, so it
        // is derived from the page rather than written into the markup. The
        // rendered cards call this again once they have replaced the old ones.
        window.refreshWorkCount = function () {
          applyFilter(activeFilter);
        };

        applyFilter("all");

        var copyButton = document.getElementById("copy-email");
        var copyStatus = document.getElementById("copy-status");
        var email = "khaledgaballa4@gmail.com";

        function fallbackCopy() {
          var textarea = document.createElement("textarea");
          textarea.value = email;
          textarea.setAttribute("readonly", "");
          textarea.style.position = "fixed";
          textarea.style.opacity = "0";
          document.body.appendChild(textarea);
          textarea.select();
          var copied = false;
          try {
            copied = document.execCommand("copy");
          } catch (error) {
            copied = false;
          }
          document.body.removeChild(textarea);
          return copied;
        }

        if (copyButton) {
          copyButton.addEventListener("click", function () {
            function done(success) {
              if (copyStatus) {
                copyStatus.textContent = success ? "Email copied." : email;
              }
              copyButton.textContent = success ? "Copied" : "Copy email address";
              window.setTimeout(function () {
                copyButton.textContent = "Copy email address";
              }, 2200);
            }

            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(email).then(
                function () { done(true); },
                function () { done(fallbackCopy()); }
              );
            } else {
              done(fallbackCopy());
            }
          });
        }

        var year = document.getElementById("year");
        if (year) year.textContent = String(new Date().getFullYear());
      })();

/* Project cards are rendered from projects.json so a new project is a data
   change, not an edit to this page. The markup below matches the cards that
   were written by hand, so the design is unchanged. */
(function () {
  var grid = null;

  function el(tag, className, textContent) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (textContent !== undefined) node.textContent = textContent;
    return node;
  }


  var ICONS = {
    github:
      "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.4 7.4 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z",
    live:
      "M6.3 11.7a1 1 0 0 1 0-1.4l3.3-3.3H7a1 1 0 0 1 0-2h5a1 1 0 0 1 1 1v5a1 1 0 0 1-2 0V8.4l-3.3 3.3a1 1 0 0 1-1.4 0Z M3 3h4a1 1 0 0 1 0 2H4v7h7v-3a1 1 0 0 1 2 0v4a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z",
  };

  function iconLink(href, label, path) {
    var a = el("a", "icon-link");
    a.href = href;
    a.target = "_blank";
    a.rel = "noreferrer";
    a.setAttribute("aria-label", label);
    a.title = label;

    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    var pathNode = document.createElementNS("http://www.w3.org/2000/svg", "path");
    pathNode.setAttribute("d", path);
    pathNode.setAttribute("fill", "currentColor");

    svg.appendChild(pathNode);
    a.appendChild(svg);
    return a;
  }

  function renderCard(project) {
    var card = el("article", "project-card");
    card.setAttribute("data-category", project.category || "");

    var top = el("div", "project-top");
    top.appendChild(el("span", "project-number", project.position || ""));
    top.appendChild(el("span", "project-type", project.type || ""));
    card.appendChild(top);

    card.appendChild(el("h3", null, project.title));
    if (project.subtitle) card.appendChild(el("p", "project-subtitle", project.subtitle));
    if (project.description) card.appendChild(el("p", "project-description", project.description));

    if (project.highlights && project.highlights.length) {
      var ul = el("ul", "project-highlights");
      project.highlights.forEach(function (item) {
        var li = el("li");
        if (item.lead) li.appendChild(el("strong", null, item.lead));
        if (item.text) li.appendChild(document.createTextNode((item.lead ? " " : "") + item.text));
        ul.appendChild(li);
      });
      card.appendChild(ul);
    }

    if (project.flow && project.flow.length) {
      var flow = el("div", "mini-flow");
      flow.setAttribute("aria-label", (project.title || "Project") + " architecture");
      project.flow.forEach(function (step, index) {
        if (index > 0) flow.appendChild(el("i", null, "\u2192"));
        flow.appendChild(el("span", null, step));
      });
      card.appendChild(flow);
    }

    var footer = el("div", "project-footer");
    var tags = el("div", "project-tags");
    (project.tags || []).forEach(function (tag) {
      tags.appendChild(el("span", "tag", tag));
    });
    footer.appendChild(tags);

    // Two icons, together: the repository and, when the project is deployed, the
    // live site. A project with no deployment shows the repository icon alone
    // rather than a link that goes nowhere.
    var actions = el("div", "card-links");
    var repo = (project.links || []).find(function (link) {
      return /github\.com/i.test(link.href);
    });

    if (repo) {
      actions.appendChild(iconLink(repo.href, "Repository on GitHub for " + project.title, ICONS.github));
    }

    if (project.liveUrl) {
      actions.appendChild(iconLink(project.liveUrl, "Live site for " + project.title, ICONS.live));
    }

    if (actions.childNodes.length) footer.appendChild(actions);

    card.appendChild(footer);
    return card;
  }

  function render(projects) {
    var existing = Array.prototype.slice.call(document.querySelectorAll("article.project-card"));
    if (!existing.length) return;

    var parent = existing[0].parentNode;

    // Insert the rendered cards before the first hand-written one, then drop the
    // old ones: removing them first would leave nothing to insert against.
    var fragment = document.createDocumentFragment();
    // The number comes from the position in the list, so adding a project
    // through the API cannot leave a gap or a duplicate behind.
    projects.forEach(function (project, index) {
      project.position = String(index + 1).padStart(2, "0");
      fragment.appendChild(renderCard(project));
    });

    parent.insertBefore(fragment, existing[0]);

    existing.forEach(function (card) {
      card.remove();
    });

    // The grid now holds the rendered cards, so the count is recomputed from
    // them: it is never a fixed number.
    if (typeof window.refreshWorkCount === "function") window.refreshWorkCount();
  }

  function init() {
    if (!window.fetch) return;
    window
      .fetch("projects.json", { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("projects.json " + response.status);
        return response.json();
      })
      .then(function (projects) {
        if (Array.isArray(projects)) render(projects);
      })
      .catch(function () {
        /* The hand-written cards stay on the page if the data cannot load. */
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
