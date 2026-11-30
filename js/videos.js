// Video thumbnails link to YouTube. With JavaScript, clicking one plays the
// video in place instead. Nothing loads from YouTube until someone clicks, and
// the player uses youtube-nocookie.com.
(function () {
  document.querySelectorAll("[data-yt]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // let "open in new tab" work
      e.preventDefault();
      var id = link.getAttribute("data-yt");
      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0&playsinline=1";
      frame.title = (link.getAttribute("aria-label") || "Video").replace(/^Play: /, "");
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      var box = document.createElement("div");
      box.className = link.className;
      box.appendChild(frame);
      link.replaceWith(box);
      frame.focus();
    });
  });
})();
