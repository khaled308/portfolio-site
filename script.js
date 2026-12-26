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
