(function () {
  var root = document.documentElement, button = document.getElementById("theme");
  function label() {
    button.textContent = root.getAttribute("data-theme") === "dark" ? button.dataset.light : button.dataset.dark;
  }
  button.addEventListener("click", function () {
    var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", t);
    try { localStorage.setItem("theme", t); } catch (e) {}
    label();
  });
  label();
})();
