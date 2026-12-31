
/* ═══════════════════════════════════════════════════
   INVITACIÓN DE BODA — Coral & Sergio
   Script: countdown, carruseles, animaciones, formulario
   ═══════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ─────────────────────────────────────
     1. COUNTDOWN — Cuenta atrás (6 Marzo 2027)
     ───────────────────────────────────── */
  const EVENT_DATE = new Date('2027-03-06T12:00:00+01:00').getTime();

  const timerEls = {
    days: document.getElementById('days'),
    hours: document.getElementById('hours'),
    minutes: document.getElementById('minutes'),
    seconds: document.getElementById('seconds'),
  };

  function updateCountdown() {
    const now = Date.now();
    const diff = EVENT_DATE - now;

    if (diff <= 0) {
      timerEls.days.textContent = '00';
      timerEls.hours.textContent = '00';
      timerEls.minutes.textContent = '00';
      timerEls.seconds.textContent = '00';
      clearInterval(countdownInterval);
      return;
    }

    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const m = Math.floor((diff / (1000 * 60)) % 60);
    const s = Math.floor((diff / 1000) % 60);

    timerEls.days.textContent = String(d).padStart(2, '0');
    timerEls.hours.textContent = String(h).padStart(2, '0');
    timerEls.minutes.textContent = String(m).padStart(2, '0');
    timerEls.seconds.textContent = String(s).padStart(2, '0');
  }

  const countdownInterval = setInterval(updateCountdown, 1000);
  updateCountdown();


  /* ─────────────────────────────────────
     2. CARRUSELES — Swipe táctil + autoplay
     ───────────────────────────────────── */
  const carousels = document.querySelectorAll('[data-carousel]');

  /* ── Carruseles sincronizados de "Nosotros" ────────────── */
  const coupleSection = document.querySelector('.couple-section');
  const nosotrosCarousels = coupleSection
    ? Array.from(coupleSection.querySelectorAll('[data-carousel]'))
    : [];

  // Estado compartido para los carruseles de Nosotros
  const sync = {
    current: 0,
    total: 0,
    stopped: false,
    timer: null,
    instances: []
  };

  // Inicializar cada carrusel de Nosotros
  nosotrosCarousels.forEach((carousel) => {
    const track = carousel.querySelector('.carousel-track');
    const dotsContainer = carousel.querySelector('.carousel-dots');
    const slides = Array.from(track.children);
    const total = slides.length;

    if (total <= 1) return;

    // Crear dots
    for (let i = 0; i < total; i++) {
      const dot = document.createElement('button');
      dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `Foto ${i + 1}`);
      dot.addEventListener('click', () => syncGoTo(i, true));
      dotsContainer.appendChild(dot);
    }

    const dots = Array.from(dotsContainer.children);
    const inst = { track, dots, total, carousel };
    sync.instances.push(inst);
    if (total > sync.total) sync.total = total;

    // Touch / swipe
    let startX = 0, deltaX = 0, isDragging = false, localCurrent = 0;

    inst.getLocal = () => localCurrent;
    inst.setLocal = (v) => { localCurrent = v; };

    carousel.addEventListener('touchstart', (e) => {
      isDragging = true;
      startX = e.touches[0].clientX;
      deltaX = 0;
      localCurrent = sync.current;
      track.style.transition = 'none';
    }, { passive: true });

    carousel.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      deltaX = e.touches[0].clientX - startX;
      const offset = -(localCurrent * 100) + (deltaX / carousel.offsetWidth) * 100;
      track.style.transform = `translateX(${offset}%)`;
    }, { passive: true });

    carousel.addEventListener('touchend', () => {
      isDragging = false;
      track.style.transition = '';

      const threshold = carousel.offsetWidth * 0.2;

      if (deltaX < -threshold) {
        syncGoTo((sync.current + 1) % sync.total, true);
      } else if (deltaX > threshold) {
        syncGoTo((sync.current - 1 + sync.total) % sync.total, true);
      } else {
        syncGoTo(sync.current);
      }
    });
  });

  // Ir a una slide en todos los carruseles de Nosotros
  function syncGoTo(index, manual = false) {
    if (manual) {
      sync.stopped = true;
      clearInterval(sync.timer);
    }

    if (index < 0) index = 0;
    if (index >= sync.total) index = sync.total - 1;
    sync.current = index;

    sync.instances.forEach((inst) => {
      const clamped = Math.min(index, inst.total - 1);
      inst.track.style.transform = `translateX(-${clamped * 100}%)`;
      inst.dots.forEach((d, i) => d.classList.toggle('active', i === clamped));
    });
  }

  // Avance automático sincronizado e infinito
  function syncNext() {
    if (sync.stopped) return;
    syncGoTo((sync.current + 1) % sync.total);
  }

  if (sync.instances.length > 0 && sync.total > 1) {
    sync.timer = setInterval(syncNext, 4500);
  }

  /* ── Carruseles normales (fuera de Nosotros) ───────────── */
  carousels.forEach((carousel) => {
    if (nosotrosCarousels.includes(carousel)) return;

    const track = carousel.querySelector('.carousel-track');
    const dotsContainer = carousel.querySelector('.carousel-dots');
    const slides = Array.from(track.children);
    const total = slides.length;

    if (total <= 1) return;

    let current = 0;
    let startX = 0;
    let deltaX = 0;
    let isDragging = false;
    let autoplayTimer = null;

    // Crear dots
    for (let i = 0; i < total; i++) {
      const dot = document.createElement('button');
      dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `Foto ${i + 1}`);
      dot.addEventListener('click', () => goTo(i));
      dotsContainer.appendChild(dot);
    }

    const dots = Array.from(dotsContainer.children);

    function goTo(index) {
      current = ((index % total) + total) % total;
      track.style.transform = `translateX(-${current * 100}%)`;
      dots.forEach((d, i) => d.classList.toggle('active', i === current));
      resetAutoplay();
    }

    function next() {
      goTo(current + 1);
    }

    function startAutoplay() {
      autoplayTimer = setInterval(next, 4500);
    }

    function resetAutoplay() {
      clearInterval(autoplayTimer);
      startAutoplay();
    }

    startAutoplay();

    // Touch / swipe
    carousel.addEventListener('touchstart', (e) => {
      isDragging = true;
      startX = e.touches[0].clientX;
      deltaX = 0;
      track.style.transition = 'none';
    }, { passive: true });

    carousel.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      deltaX = e.touches[0].clientX - startX;
      const offset = -(current * 100) + (deltaX / carousel.offsetWidth) * 100;
      track.style.transform = `translateX(${offset}%)`;
    }, { passive: true });

    carousel.addEventListener('touchend', () => {
      isDragging = false;
      track.style.transition = '';

      const threshold = carousel.offsetWidth * 0.2;

      if (deltaX < -threshold && current < total - 1) {
        goTo(current + 1);
      } else if (deltaX > threshold && current > 0) {
        goTo(current - 1);
      } else {
        goTo(current);
      }
    });
  });


  /* ─────────────────────────────────────
     3. SCROLL ANIMATIONS — Fade-in
     ───────────────────────────────────── */
  const fadeElements = document.querySelectorAll('.fade-in');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.15,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    fadeElements.forEach((el) => observer.observe(el));
  } else {
    fadeElements.forEach((el) => el.classList.add('visible'));
  }


  /* ─────────────────────────────────────
     4. FORMULARIO ÚNICO — Envío de todo
     ───────────────────────────────────── */

  const ENDPOINTS = {
    rsvp: 'https://script.google.com/macros/s/AKfycbyBpfX6dNPBZruiehLpmcK5vaLTV6KKdqR2VDyjEh-k-GmXUfV0QJc2_RR9x5IgrP_s/exec',
  };

  /**
   * Enviar datos a Google Apps Script
   * usando un iframe oculto + formulario real.
   */

async function submitToSheet(endpoint, payload) {
  const iframe = document.createElement('iframe');
  iframe.name = 'boda-' + payload.submission_id;
  iframe.style.display = 'none';

  const form = document.createElement('form');
  form.method = 'POST';
  form.action = endpoint;
  form.target = iframe.name;
  form.style.display = 'none';

  Object.entries(payload).forEach(([key, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = value;
    form.appendChild(input);
  });

  document.body.append(iframe, form);

  function verificarGuardado() {
    return new Promise((resolve) => {
      const callback = '__bodaCheck_' +
        crypto.randomUUID().replace(/-/g, '');
      const script = document.createElement('script');
      const url = new URL(endpoint);
      let terminado = false;

      url.searchParams.set('id', payload.submission_id);
      url.searchParams.set('callback', callback);
      url.searchParams.set('_', Date.now());

      const timeout = setTimeout(() => finalizar(false), 4000);

      function finalizar(guardado) {
        if (terminado) return;
        terminado = true;
        clearTimeout(timeout);
        script.remove();
        delete window[callback];
        resolve(guardado);
      }

      window[callback] = (respuesta) =>
        finalizar(respuesta?.saved === true);

      script.onerror = () => finalizar(false);
      script.src = url.toString();
      document.head.appendChild(script);
    });
  }

  try {
    form.submit();

    for (let intento = 0; intento < 8; intento++) {
      if (await verificarGuardado()) {
        return { result: 'ok' };
      }

      await new Promise(resolve => setTimeout(resolve, 1500));
    }

    throw new Error('No se pudo verificar el registro');
  } finally {
    form.remove();
    iframe.remove();
  }
}


  function showStatus(el, message, type) {
    el.textContent = message;
    el.className = 'form-status form-status--' + type;
  }

  // ─── Formulario RSVP + Canciones ───
  const rsvpForm = document.getElementById('rsvpForm');
  const rsvpStatus = document.getElementById('rsvpStatus');
  const songsTextarea = document.getElementById('song-list');
  const contactNameInput = document.getElementById('rsvp-name');
  const guestsSelect = document.getElementById('rsvp-guests');
  const guestsCustomField = document.getElementById('rsvp-guests-custom');
  const guestCustomGroup = document.getElementById('guest-custom-group');
  const attendanceDetails = document.getElementById('attendance-details');
  const attendeeList = document.getElementById('attendee-list');
  const menuTotal = document.getElementById('menuTotal');

  function getTotalGuests() {
    if (guestsSelect.value === '5') {
      const customValue = Number(guestsCustomField?.value);

      return Number.isInteger(customValue) && customValue >= 6
        ? customValue
        : 6;
    }

    return Number(guestsSelect.value || 0) + 1;
  }

  function updateGuestCustomVisibility() {
    if (!guestCustomGroup || !guestsSelect) return;

    const shouldShow = guestsSelect.value === '5';

    guestCustomGroup.classList.toggle('visible', shouldShow);
    guestCustomGroup.style.display = shouldShow ? 'flex' : 'none';

    if (shouldShow && guestsCustomField && !guestsCustomField.value) {
      guestsCustomField.value = '6';
    }
  }

  function createAttendeeRow(index, attendee) {
    const row = document.createElement('div');
    row.className = 'attendee-row';

    const nameField = document.createElement('div');
    nameField.className = 'attendee-field';

    const isContact = index === 1;
    const nameLabel = document.createElement('label');
    nameLabel.htmlFor = `attendee-name-${index}`;
    nameLabel.textContent = isContact
      ? 'Invitado 1 (quien responde)'
      : `Invitado ${index}`;

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.id = nameLabel.htmlFor;
    nameInput.name = `invitado_nombre_${index}`;
    nameInput.placeholder = 'Nombre y apellidos';
    nameInput.maxLength = 100;
    nameInput.required = true;
    nameInput.value = isContact
      ? contactNameInput.value.trim()
      : attendee.nombre || '';
    nameInput.readOnly = isContact;

    nameField.append(nameLabel, nameInput);

    const menuField = document.createElement('div');
    menuField.className = 'attendee-field';

    const menuLabel = document.createElement('label');
    menuLabel.htmlFor = `attendee-menu-${index}`;
    menuLabel.textContent = 'Menú';

    const menuSelect = document.createElement('select');
    menuSelect.id = menuLabel.htmlFor;
    menuSelect.name = `invitado_menu_${index}`;
    menuSelect.required = true;

    [
      { value: '', label: 'Selecciona uno' },
      { value: 'Carne', label: 'Carne' },
      { value: 'Pescado', label: 'Pescado' },
    ].forEach(({ value, label }) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      menuSelect.appendChild(option);
    });

    menuSelect.value = attendee.menu || '';
    menuField.append(menuLabel, menuSelect);
    row.append(nameField, menuField);
    return row;
  }

  function syncContactNameToFirstAttendee() {
    const firstAttendeeName = attendeeList.querySelector('.attendee-row input');
    if (firstAttendeeName?.readOnly) {
      firstAttendeeName.value = contactNameInput.value.trim();
    }
  }

  function updateMenuTotal() {
    if (!attendeeList || !menuTotal) return;

    const menus = Array.from(attendeeList.querySelectorAll('select'))
      .map((select) => select.value);
    const meatMenus = menus.filter((menu) => menu === 'Carne').length;
    const fishMenus = menus.filter((menu) => menu === 'Pescado').length;
    const pendingMenus = menus.length - meatMenus - fishMenus;

    menuTotal.textContent =
      `Comensales: ${menus.length} · Carne: ${meatMenus} · Pescado: ${fishMenus}` +
      (pendingMenus ? ` · Menús pendientes: ${pendingMenus}` : '');
  }

  function updateAttendeeList() {
    if (!attendeeList) return;

    const attendees = Array.from(attendeeList.querySelectorAll('.attendee-row'))
      .map((row) => ({
        nombre: row.querySelector('input').value,
        menu: row.querySelector('select').value,
      }));

    const totalGuests = getTotalGuests();
    attendeeList.replaceChildren();

    for (let index = 0; index < totalGuests; index++) {
      attendeeList.appendChild(
        createAttendeeRow(index + 1, attendees[index] || {})
      );
    }

    updateMenuTotal();
  }

  function updateAttendanceVisibility() {
    const attending = rsvpForm.querySelector('input[name="asiste"]:checked')?.value === 'sí';
    attendanceDetails.hidden = !attending;

    if (attending) updateAttendeeList();
  }

  rsvpForm.querySelectorAll('input[name="asiste"]').forEach((radio) => {
    radio.addEventListener('change', updateAttendanceVisibility);
  });

  contactNameInput.addEventListener('input', syncContactNameToFirstAttendee);

  if (guestsSelect) {
    guestsSelect.addEventListener('change', () => {
      updateGuestCustomVisibility();
      updateAttendeeList();
    });
  }

  if (guestsCustomField) {
    guestsCustomField.addEventListener('input', () => {
      const total = Number(guestsCustomField.value);
      if (Number.isInteger(total) && total >= 6) updateAttendeeList();
    });
  }

  if (attendeeList) {
    attendeeList.addEventListener('change', updateMenuTotal);
  }

  updateGuestCustomVisibility();
  updateAttendanceVisibility();

  // ─── Envío de confirmación de asistencia ───
  if (rsvpForm) {
    rsvpForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const fd = new FormData(rsvpForm);
      const selectedGuests = Number(fd.get('acompanantes') || 0);
      const customGuestCount = Number(fd.get('acompanantes_custom') || 0);
      const attending = fd.get('asiste') === 'sí';
      const attendees = attending
        ? Array.from(attendeeList.querySelectorAll('.attendee-row')).map((row) => ({
            nombre: row.querySelector('input').value.trim(),
            menu: row.querySelector('select').value,
          }))
        : [];
      const meatMenus = attendees.filter((attendee) => attendee.menu === 'Carne').length;
      const fishMenus = attendees.filter((attendee) => attendee.menu === 'Pescado').length;
      const totalGuests = attendees.length;

      const payload = {

        submission_id: rsvpForm.dataset.pendingSubmissionId || (rsvpForm.dataset.pendingSubmissionId = crypto.randomUUID()),
        nombre: fd.get('nombre')?.trim() || 'Anónimo',
        asiste: fd.get('asiste') || 'Sin respuesta',
        acompanantes: String(attending ? Math.max(0, totalGuests - 1) : 0),
        total_comensales: String(totalGuests),
        menu_carne: String(meatMenus),
        menu_pescado: String(fishMenus),
        invitados: JSON.stringify(attendees),
        alergias: fd.get('alergias')?.trim() || 'Ninguna',
        info_extra: fd.get('info_extra')?.trim() || '',
        canciones: songsTextarea ? songsTextarea.value.trim() : '',
        timestamp: new Date().toISOString(),
      };

      // Comprobar confirmación de asistencia
      if (!fd.get('asiste')) {
        showStatus(
          rsvpStatus,
          'Por favor, indica si asistirás.',
          'error'
        );
        return;
      }

      if (!fd.get('nombre')?.trim()) {
        showStatus(
          rsvpStatus,
          'Por favor, indica el nombre de quien responde.',
          'error'
        );
        return;
      }

      if (
        attending &&
        selectedGuests === 5 &&
        (!Number.isInteger(customGuestCount) || customGuestCount < 6)
      ) {
        showStatus(
          rsvpStatus,
          'Indica un número total de comensales válido (6 o más).',
          'error'
        );
        return;
      }

      if (
        attending &&
        (attendees.some((attendee) => !attendee.nombre) ||
          attendees.some((attendee) => !['Carne', 'Pescado'].includes(attendee.menu)))
      ) {
        showStatus(
          rsvpStatus,
          'Indica el nombre y el menú de cada asistente.',
          'error'
        );
        return;
      }

      showStatus(rsvpStatus, 'Enviando…', 'sending');

      try {
        await submitToSheet(ENDPOINTS.rsvp, payload);
        delete rsvpForm.dataset.pendingSubmissionId;

        showStatus(
          rsvpStatus,
          '¡Gracias! Tu respuesta ha sido recibida. ♥',
          'success'
        );

        rsvpForm.reset();

        if (songsTextarea) songsTextarea.value = '';

        updateGuestCustomVisibility();
        attendeeList.replaceChildren();
        updateAttendanceVisibility();
        updateMenuTotal();

      } catch (err) {
        console.error('Error al enviar:', err);

      showStatus(rsvpStatus, 'No hemos podido verificar tu respuesta. Consulta con los novios antes de volver a enviarla.', 'error');

      }
    });
  }


  /* ─────────────────────────────────────
     5. SMOOTH SCROLL — Click en scroll hint
     ───────────────────────────────────── */
  const scrollHint = document.querySelector('.scroll-hint');

  if (scrollHint) {
    scrollHint.addEventListener('click', () => {
      const nextSection = document.querySelector('.hero + *');

      if (nextSection) {
        nextSection.scrollIntoView({ behavior: 'smooth' });
      }
    });

    scrollHint.style.cursor = 'pointer';
  }


  /* ─────────────────────────────────────
     6. PARALLAX SUTIL — Esquinas del hero
     ───────────────────────────────────── */
  const hero = document.getElementById('hero');
  const corners = document.querySelectorAll('.corner-ornament');

  if (
    hero &&
    corners.length > 0 &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    const cornerData = Array.from(corners).map((c) => {
      const flip = c.classList.contains('corner-tr') ? 'scaleX(-1)'
        : c.classList.contains('corner-bl') ? 'scaleY(-1)'
        : c.classList.contains('corner-br') ? 'scale(-1)'
        : '';

      const direction =
        c.classList.contains('corner-tl') ||
        c.classList.contains('corner-tr') ? 1 : -1;

      return { el: c, flip, direction };
    });

    let ticking = false;

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollY = window.scrollY;
          const heroH = hero.offsetHeight;

          if (scrollY < heroH) {
            const factor = scrollY * 0.04;

            cornerData.forEach(({ el, flip, direction }) => {
              el.style.transform =
                `${flip} translateY(${factor * direction}px)`.trim();
            });
          }

          ticking = false;
        });

        ticking = true;
      }
    });
  }

})();
