// Donation box on the home page and the payment form on donate.html.
// Choices travel between them in the URL:
//   donate.html?frequency=monthly|one-time&amount=100[&method=card|paypal|check|employer]
(function () {
  // ---------- Stripe Payment Links ----------
  // Paste the links from dashboard.stripe.com/payment-links between the quotes.
  // Payment Links are meant to be public, so they are safe in this file.
  // NEVER put a Stripe secret key (sk_live_... or rk_live_...) anywhere on this site.
  // While every link is empty, the card option shows as "Coming soon".
  var STRIPE = {
    // One "Customers choose what to pay" link for one-time gifts.
    // The page passes the chosen amount to it, so donors don't type it twice.
    oneTime: "https://donate.stripe.com/28E6oB9Ktc6f5Tk5Vj0RG00",
    // Keep these equal to the minimum and maximum set on that link.
    oneTimeMin: 10,
    oneTimeMax: 10000,
    // One fixed-price monthly link per amount button (AMOUNTS below).
    monthly: {
      50: "https://buy.stripe.com/3cIfZbg8R0nxepQfvT0RG01",
      100: "https://buy.stripe.com/28EfZbcWF0nx2H8dnL0RG02",
      150: "https://buy.stripe.com/4gMdR34q9gmv95w6Zn0RG03",
      200: "https://buy.stripe.com/fZu7sFcWFfirftU6Zn0RG04"
    },
    // Customer portal login link, where monthly donors change their card or cancel
    // (Settings > Billing > Customer portal > Login link). Every "Manage my gift"
    // link uses it; while it's empty, those lines and the FAQ answer are hidden.
    portal: "https://billing.stripe.com/p/login/28E6oB9Ktc6f5Tk5Vj0RG00"
  };

  // ---------- PayPal ----------
  // The PayPal donate link of the Armenian Community Fund of State of Washington,
  // like https://www.paypal.com/donate/?hosted_button_id=XXXXXXXXXXXXX
  // While it's empty, PayPal shows as "Coming soon".
  var PAYPAL = "https://www.paypal.com/donate/?hosted_button_id=6UD5GKG6HDLS2";

  // Amount buttons for each frequency. Monthly gifts are fixed amounts, each with
  // its own Stripe link (STRIPE.monthly above). One-time gifts show these buttons
  // plus the "Other amount" box in the last slot. Each page has 4 buttons in its
  // HTML: keep 4 monthly amounts and 3 one-time amounts.
  var AMOUNTS = {
    "monthly": [50, 100, 150, 200],
    "one-time": [50, 100, 150]
  };
  var DEFAULT_AMOUNT = 100;
  var MONTHS = 36;
  var FOUNDING_FAMILY = 100;

  // "Manage my gift" links on both pages
  document.querySelectorAll("[data-portal]").forEach(function (a) {
    if (STRIPE.portal) { a.href = STRIPE.portal; a.target = "_blank"; a.rel = "noopener"; }
  });
  if (!STRIPE.portal) {
    document.querySelectorAll("[data-needs-portal]").forEach(function (el) { el.remove(); });
  }

  function money(n) {
    return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  // Check amounts: 1234.5 -> "1,234.50" and "One thousand two hundred thirty-four and 50/100"
  var SMALL = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  var TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

  function checkNumber(n) {
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function under1000(n) {
    var parts = [];
    if (n >= 100) { parts.push(SMALL[Math.floor(n / 100)] + " hundred"); n %= 100; }
    if (n >= 20) parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? "-" + SMALL[n % 10] : ""));
    else if (n > 0) parts.push(SMALL[n]);
    return parts.join(" ");
  }

  function checkWords(n) {
    var dollars = Math.floor(n);
    var cents = Math.round((n - dollars) * 100);
    if (dollars >= 1e12) return checkNumber(n);
    var parts = [];
    [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]].forEach(function (scale) {
      if (dollars >= scale[0]) {
        parts.push(under1000(Math.floor(dollars / scale[0])) + " " + scale[1]);
        dollars %= scale[0];
      }
    });
    if (dollars) parts.push(under1000(dollars));
    var text = parts.length ? parts.join(" ") : "zero";
    return text.charAt(0).toUpperCase() + text.slice(1) + " and " + (cents < 10 ? "0" : "") + cents + "/100";
  }

  // Prompt shown when no amount is chosen (monthly gifts have no box to type in).
  function askAmount(f, where) {
    return (f === "monthly" ? "Choose an amount" : "Choose or enter an amount") + (where || "") + ".";
  }

  function parseAmount(str) {
    var n = parseFloat(String(str || "").replace(/[$,\s]/g, ""));
    return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
  }

  // Wires the frequency toggle, the preset amounts and the "Other amount" box.
  function amountPicker(form, onChange) {
    var group = form.querySelector("[data-amounts]");
    var other = form.querySelector("[data-other]");
    var otherBox = other.closest(".amount-other") || other;
    var radios = group.querySelectorAll('input[name="amount"]');

    function freq() {
      var el = form.querySelector('input[name="frequency"]:checked');
      return el && el.value === "one-time" ? "one-time" : "monthly";
    }

    function amount() {
      var el = group.querySelector('input[name="amount"]:checked');
      if (el) return parseAmount(el.value);
      return freq() === "one-time" ? parseAmount(other.value) : 0;
    }

    // Shows this frequency's buttons and selects amount a: its button if there is
    // one, otherwise (one-time) the "Other amount" box. Only an amount the donor
    // typed goes in the box: a monthly button with no one-time match (say $200)
    // leaves the box empty for them to fill. A typed amount with no monthly
    // button waits in the hidden box until the donor switches back.
    function show(a, typed) {
      var list = AMOUNTS[freq()];
      radios.forEach(function (r, i) {
        var v = list[i];
        r.closest("label").hidden = v === undefined;
        r.checked = v !== undefined && v === a;
        if (v !== undefined) {
          r.value = String(v);
          r.nextElementSibling.textContent = money(v);
        }
      });
      otherBox.hidden = freq() === "monthly";
      other.value = typed && a && list.indexOf(a) === -1 ? String(a) : "";
    }

    function set(f, a) {
      var fr = form.querySelector('input[name="frequency"][value="' + f + '"]');
      if (fr) fr.checked = true;
      show(a || DEFAULT_AMOUNT, !!a);
      onChange();
    }

    // Switching frequency keeps the chosen button, or the typed amount, where it can.
    form.addEventListener("change", function (e) {
      if (e.target.name === "frequency") {
        var el = group.querySelector('input[name="amount"]:checked');
        show(el ? parseAmount(el.value) : parseAmount(other.value), !el);
      }
      if (e.target.name === "amount") other.value = "";
      onChange();
    });

    other.addEventListener("input", function () {
      if (other.value.trim()) radios.forEach(function (r) { r.checked = false; });
      onChange();
    });

    return { freq: freq, amount: amount, set: set, other: other };
  }

  // ---------- Home page: "Make a gift today" box ----------

  var giveForm = document.getElementById("give-form");
  if (giveForm) {
    var note = document.getElementById("give-note");
    var giveBtn = document.getElementById("give-btn");

    var box = amountPicker(giveForm, function () {
      var f = box.freq();
      var a = box.amount();
      giveBtn.disabled = !a;
      if (!a) {
        giveBtn.textContent = "Donate";
        note.textContent = askAmount(f);
      } else if (f === "monthly") {
        giveBtn.textContent = "Donate " + money(a) + " a month";
        note.textContent = (a >= FOUNDING_FAMILY ? "Founding Family: " : "") +
          money(a) + " a month for 3 years, " + money(a * MONTHS) + " in total.";
      } else {
        giveBtn.textContent = "Donate " + money(a);
        note.textContent = "A one-time gift of " + money(a) + " toward the new center.";
      }
    });

    giveForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var a = box.amount();
      if (!a) { box.other.focus(); return; }
      window.location.href = "donate.html?frequency=" + box.freq() + "&amount=" + a;
    });

    box.set("monthly", DEFAULT_AMOUNT);
  }

  // ---------- Donate page: payment form ----------

  var payForm = document.getElementById("pay-form");
  if (!payForm) return;

  var totalAmount = document.getElementById("total-amount");
  var totalDetail = document.getElementById("total-detail");

  // Example check
  var checkAmount = document.getElementById("check-amount");
  var checkWordsEl = document.getElementById("check-words");

  // Card (Stripe) panel
  var cardGo = document.getElementById("card-go");
  var cardGoText = document.getElementById("card-go-text");
  var cardFine = document.getElementById("card-fine");
  var cardOff = document.getElementById("card-off");
  var cardOffText = document.getElementById("card-off-text");
  var cardSwitch = document.getElementById("card-switch");

  // Monthly amounts that have a Stripe link, smallest first
  var monthlyOnStripe = Object.keys(STRIPE.monthly)
    .filter(function (k) { return STRIPE.monthly[k]; })
    .map(Number)
    .sort(function (x, y) { return x - y; });
  var stripeOn = !!STRIPE.oneTime || monthlyOnStripe.length > 0;

  // An option without its link yet shows as "Coming soon", like Zelle.
  function comingSoon(m) {
    var input = payForm.querySelector('input[name="method"][value="' + m + '"]');
    input.checked = false;
    input.disabled = true;
    var tag = document.createElement("span");
    tag.className = "soon";
    tag.textContent = "Coming soon";
    input.parentNode.appendChild(tag);
    document.getElementById("panel-" + m).remove();
  }

  if (PAYPAL) document.getElementById("paypal-go").href = PAYPAL;
  else comingSoon("paypal");

  if (!stripeOn) comingSoon("card");


  function listMoney(list) {
    var words = list.map(money);
    return words.length > 1 ? words.slice(0, -1).join(", ") + " or " + words[words.length - 1] : words[0];
  }

  // The Stripe page for this gift, or "" when there's no link for it.
  function stripeLink(f, a) {
    if (!a) return "";
    if (f === "monthly") return STRIPE.monthly[String(a)] || "";
    if (!STRIPE.oneTime || a < STRIPE.oneTimeMin || a > STRIPE.oneTimeMax) return "";
    return STRIPE.oneTime + (STRIPE.oneTime.indexOf("?") === -1 ? "?" : "&") +
      "prefilled_amount=" + Math.round(a * 100);
  }

  // Why the card button can't take this gift, and where to send the donor instead.
  function cardProblem(f, a) {
    // Checks are for one-time gifts only, so monthly gifts can only fall back to PayPal.
    var alt = PAYPAL
      ? { method: "paypal", label: "Use PayPal instead", how: "through PayPal" }
      : { method: "check", label: "Give by check instead", how: "by check" };
    if (!a) return { text: askAmount(f, " above") };
    if (f === "monthly") {
      var choose = monthlyOnStripe.length > 1 ? "one of those" : "that amount";
      if (!PAYPAL) {
        return {
          text: monthlyOnStripe.length
            ? "Monthly card gifts come in " + listMoney(monthlyOnStripe) + ". Please choose " + choose + " above."
            : "Monthly card gifts aren't open yet. Please check back soon, or make a one-time gift."
        };
      }
      if (!monthlyOnStripe.length) {
        return { text: "Monthly card gifts aren't open yet. Please give through PayPal for now.", method: alt.method, label: alt.label };
      }
      return {
        text: "Monthly card gifts come in " + listMoney(monthlyOnStripe) + ". Choose " + choose +
          " above, or give " + money(a) + " a month through PayPal.",
        method: alt.method, label: alt.label
      };
    }
    if (!STRIPE.oneTime) {
      return { text: "One-time card gifts aren't open yet. Please give " + alt.how + " for now.", method: alt.method, label: alt.label };
    }
    if (a < STRIPE.oneTimeMin) return { text: "Card gifts start at " + money(STRIPE.oneTimeMin) + "." };
    return {
      text: "Card gifts go up to " + money(STRIPE.oneTimeMax) + ". For a larger gift, a check saves the center the card fees.",
      method: "check", label: "Give by check instead"
    };
  }

  var pay = amountPicker(payForm, update);

  function update() {
    var f = pay.freq();
    var a = pay.amount();

    totalAmount.textContent = a ? money(a) : "—";
    if (a && f === "monthly") {
      var per = document.createElement("small");
      per.textContent = " / month";
      totalAmount.appendChild(per);
      totalDetail.textContent = "Monthly, cancel anytime." +
        (a >= FOUNDING_FAMILY ? " Welcome, Founding Family." : "");
    } else {
      totalDetail.textContent = a ? "One-time gift" : askAmount(f);
    }

    document.querySelectorAll('[data-fill="amount"]').forEach(function (el) {
      el.textContent = a ? money(a) : "your amount";
    });
    checkAmount.textContent = a ? checkNumber(a) : "";
    checkWordsEl.textContent = a ? checkWords(a) : "";
    document.querySelectorAll("[data-show]").forEach(function (el) {
      el.hidden = el.getAttribute("data-show") !== f;
    });
    if (stripeOn) updateCard(f, a);
    keepMethodOpen();
  }

  // A method can be picked when it's switched on and shown for this frequency
  // (Check by mail is one-time only).
  function isOpen(input) {
    return !input.disabled && !input.closest("label").hidden;
  }

  // If the chosen method just closed (or none is chosen), move to the first open one.
  function keepMethodOpen() {
    var el = payForm.querySelector('input[name="method"]:checked');
    if (el && isOpen(el)) return;
    var open = [].filter.call(payForm.querySelectorAll('input[name="method"]'), isOpen)[0];
    if (open) open.checked = true;
    else if (el) el.checked = false;
    showMethod();
  }

  function updateCard(f, a) {
    var url = stripeLink(f, a);
    cardGo.hidden = !url;
    cardFine.hidden = !url;
    cardOff.hidden = !!url;
    if (url) {
      cardGo.href = url;
      cardGoText.textContent = "Donate " + money(a) + (f === "monthly" ? " a month" : "");
      return;
    }
    var problem = cardProblem(f, a);
    cardOffText.textContent = problem.text;
    cardSwitch.hidden = !problem.method;
    if (problem.method) {
      cardSwitch.textContent = problem.label;
      cardSwitch.setAttribute("data-method", problem.method);
    }
  }

  function method() {
    var el = payForm.querySelector('input[name="method"]:checked');
    return el ? el.value : "";
  }

  function showMethod() {
    var m = method();
    payForm.querySelectorAll(".panel").forEach(function (panel) {
      panel.classList.toggle("show", panel.id === "panel-" + m);
    });
  }

  function chooseMethod(m) {
    var el = payForm.querySelector('input[name="method"][value="' + m + '"]');
    if (!el || !isOpen(el)) return false;
    el.checked = true;
    showMethod();
    return true;
  }

  payForm.addEventListener("change", function (e) {
    if (e.target.name === "method") showMethod();
  });
  payForm.addEventListener("submit", function (e) { e.preventDefault(); });

  if (stripeOn) {
    cardSwitch.addEventListener("click", function () {
      var m = cardSwitch.getAttribute("data-method");
      if (chooseMethod(m)) payForm.querySelector('input[name="method"][value="' + m + '"]').focus();
    });
  }

  // Start from the choices in the URL
  var params = new URLSearchParams(window.location.search);
  // Checks are one-time only, so a link to the check option opens the one-time form.
  var oneTimeFirst = params.get("frequency") === "one-time" ||
    (!params.get("frequency") && params.get("method") === "check");
  var startFreq = oneTimeFirst ? "one-time" : "monthly";
  pay.set(startFreq, parseAmount(params.get("amount")));
  if (/^(card|paypal|check|employer)$/.test(params.get("method") || "")) chooseMethod(params.get("method"));
  showMethod();
})();
