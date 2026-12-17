/**
 * Pencerelerin klavyeyle kullanımı: açılınca odak içeri girer, Tab içeride döner,
 * Esc kapatır, kapanınca odak açan düğmeye döner. Pencereyi açıp kapatan kod sayfada kalır.
 */
(function () {
  var isOpen = function (el) { return el.classList.contains('open') || el.classList.contains('active'); };
  var controls = function (el) {
    return Array.prototype.filter.call(
      el.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea'),
      function (c) { return !c.disabled && c.offsetParent !== null; }
    );
  };

  document.querySelectorAll('.modal-backdrop, .modal-overlay').forEach(function (dialog) {
    var opener = null;
    var wasOpen = false;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    var title = dialog.querySelector('h2, h3');
    if (title) {
      title.id = title.id || dialog.id + 'Title';
      dialog.setAttribute('aria-labelledby', title.id);
    }
    var close = dialog.querySelector('.modal-close') || dialog.querySelector('[onclick*="close"]');
    if (close && !close.getAttribute('aria-label')) close.setAttribute('aria-label', 'Kapat');

    // Yanındaki alana bağlanmamış etiketler
    dialog.querySelectorAll('label:not([for])').forEach(function (label) {
      var field = label.parentElement.querySelector('input:not([type=hidden]), select, textarea');
      if (field && field.id && !label.contains(field) && !field.labels.length) label.htmlFor = field.id;
    });

    new MutationObserver(function () {
      var open = isOpen(dialog);
      if (open === wasOpen) return;
      wasOpen = open;
      if (open) {
        opener = document.activeElement;
        setTimeout(function () {
          if (dialog.contains(document.activeElement)) return;
          var list = controls(dialog);
          var first = list.filter(function (c) { return c !== close; })[0] || close;
          if (first) first.focus();
        }, 60);
      } else if (opener && opener.isConnected) {
        opener.focus();
      }
    }).observe(dialog, { attributes: true, attributeFilter: ['class'] });

    dialog.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && close) { event.preventDefault(); close.click(); return; }
      if (event.key !== 'Tab') return;
      var list = controls(dialog);
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
  });
})();
