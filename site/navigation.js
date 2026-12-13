for (const dialog of document.querySelectorAll('dialog.directory')) {
  const trigger = document.querySelector(`button[aria-controls="${dialog.id}"]`);
  trigger.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

const estimate = document.querySelector('.estimate');
if (estimate) {
  const [count, minutes] = estimate.querySelectorAll('input');
  const output = estimate.querySelector('output');
  const format = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
  function calculate() {
    if (!count.validity.valid || !minutes.validity.valid) {
      output.value = 'İşlem sayısını ve süreyi kontrol edin.';
      return;
    }
    const tenths = count.valueAsNumber * Math.round(minutes.valueAsNumber * 10);
    const hours = Math.floor(tenths / 600);
    const rest = tenths % 600 / 10;
    output.value = 'Ayda ' + [hours && format.format(hours) + ' saat',
      rest && format.format(rest) + ' dakika'].filter(Boolean).join(' ');
  }
  estimate.addEventListener('input', calculate);
  window.addEventListener('pageshow', calculate);
  calculate();
}
