      (function () {
        var filterButtons = Array.prototype.slice.call(document.querySelectorAll("[data-filter]"));
        var projectCards = Array.prototype.slice.call(document.querySelectorAll(".project-card"));
        var workCount = document.getElementById("work-count");

        function applyFilter(filter) {
          var visible = 0;

          projectCards.forEach(function (card) {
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

  function renderCard(project) {
    var card = el("article", "project-card");
    card.setAttribute("data-category", project.category || "");

    var top = el("div", "project-top");
    top.appendChild(el("span", "project-number", project.number || ""));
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

    (project.links || []).forEach(function (link) {
      var a = el("a", "repo-link");
      a.href = link.href;
      a.target = "_blank";
      a.rel = "noreferrer";
      a.appendChild(document.createTextNode(link.label + " "));
      var arrow = el("span", null, "\u2197");
      arrow.setAttribute("aria-hidden", "true");
      a.appendChild(arrow);
      footer.appendChild(a);
    });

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
    projects.forEach(function (project) {
      fragment.appendChild(renderCard(project));
    });

    parent.insertBefore(fragment, existing[0]);

    existing.forEach(function (card) {
      card.remove();
    });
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
