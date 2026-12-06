// Phone and tablet menu: the "Menu" button in the header opens the section links.
(function () {
  var header = document.querySelector(".site-header");
  var toggle = header && header.querySelector(".nav-toggle");
  if (!toggle) return;

  function setOpen(open) {
    header.classList.toggle("nav-is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Menu");
  }

  toggle.addEventListener("click", function () {
    setOpen(!header.classList.contains("nav-is-open"));
  });
  // Close after choosing a section, on Escape, or on a tap outside the header.
  header.querySelectorAll(".nav-links a").forEach(function (a) {
    a.addEventListener("click", function () { setOpen(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && header.classList.contains("nav-is-open")) { setOpen(false); toggle.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (!header.contains(e.target)) setOpen(false);
  });
})();

// "Share with a friend" on the thank-you page: the phone's share sheet, or copy the link.
(function () {
  var btn = document.querySelector("[data-share]");
  if (!btn) return;
  var status = document.querySelector("[data-share-status]");
  var data = {
    title: "Armenian Community Center",
    text: "Help build the Armenian Community Center in Redmond.",
    url: "https://armenianheritagecenter.org/"
  };
  btn.addEventListener("click", function () {
    if (navigator.share) {
      navigator.share(data).catch(function () {});
      return;
    }
    function done(msg) { if (status) status.textContent = msg; }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(data.url).then(
        function () { done("Link copied. Paste it into a message to a friend."); },
        function () { done("Share this link: " + data.url); }
      );
    } else {
      done("Share this link: " + data.url);
    }
  });
})();

// "Copy number" buttons (Zelle on the donate page).
(function () {
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      function show(msg) {
        btn.textContent = msg;
        setTimeout(function () { btn.textContent = label; }, 2000);
      }
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(
          function () { show(btn.getAttribute("data-copied") || "Copied"); },
          function () { show(text); }
        );
      } else {
        show(text);
      }
    });
  });
})();
