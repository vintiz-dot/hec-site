/**
 * includes.js — Runtime utilities for HEC
 *
 * Responsibilities:
 *  1. Bind the language toggle to HEC_I18N.toggle()
 *  2. Scroll-reveal observer for .reveal elements
 *  3. Navbar scroll shadow
 *  4. Countdown timer for the scarcity section
 *  5. Copyright year
 */

document.addEventListener('DOMContentLoaded', () => {

  /* ── Load Partials ────────────────────────────────────────── */
  const loadPartials = async () => {
    const navPh = document.getElementById('nav-placeholder');
    const footPh = document.getElementById('footer-placeholder');

    if (navPh) {
      if (!document.querySelector('link[href="assets/hec-nav.css"]')) {
        const css = document.createElement('link');
        css.rel = 'stylesheet'; css.href = 'assets/hec-nav.css';
        document.head.appendChild(css);
      }
      try {
        const response = await fetch('assets/partials/navbar.html');
        if (response.ok) navPh.innerHTML = await response.text();
      } catch (err) { console.error('Error loading navbar', err); }
    }

    if (footPh) {
      try {
        const response = await fetch('assets/partials/footer.html');
        if (response.ok) footPh.innerHTML = await response.text();
      } catch (err) { console.error('Error loading footer', err); }
    }
  };

  loadPartials().then(() => {
    /* ── Language toggle ──────────────────────────────────────── */
    document.querySelectorAll('.lang-toggle').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        if (typeof HEC_I18N !== 'undefined') {
          HEC_I18N.toggle();
        }
      });
    });

    // Make sure dynamically loaded data-i18n tags get processed immediately
    if (typeof HEC_I18N !== 'undefined') {
      HEC_I18N.apply();
    }
  });

  /* ── Scroll reveal ────────────────────────────────────────── */
  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach(el => observer.observe(el));
  } else {
    // Fallback: just show everything
    revealEls.forEach(el => el.classList.add('visible'));
  }

  /* ── Navbar scroll effect ─────────────────────────────────── */
  const navbar = document.querySelector('.navbar');
  if (navbar) {
    const onScroll = () => {
      navbar.classList.toggle('scrolled', window.scrollY > 30);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── Countdown timer ──────────────────────────────────────── */
  const countdownEl = document.getElementById('countdown');
  if (countdownEl) {
    // Target: May 15, 2026 (configurable)
    // Summer Camp 2027 opens June 7, 08:00 Vietnam time
    const target = new Date('2027-06-07T08:00:00+07:00').getTime();

    function updateCountdown() {
      const now = Date.now();
      const diff = Math.max(0, target - now);

      const days    = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours   = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      const daysEl    = document.getElementById('cd-days');
      const hoursEl   = document.getElementById('cd-hours');
      const minutesEl = document.getElementById('cd-minutes');
      const secondsEl = document.getElementById('cd-seconds');

      if (daysEl)    daysEl.textContent = String(days).padStart(2, '0');
      if (hoursEl)   hoursEl.textContent = String(hours).padStart(2, '0');
      if (minutesEl) minutesEl.textContent = String(minutes).padStart(2, '0');
      if (secondsEl) secondsEl.textContent = String(seconds).padStart(2, '0');
    }

    updateCountdown();
    setInterval(updateCountdown, 1000);
  }

  /* ── Floating Zalo CTA ───────────────────────────────────── */
  const floatZalo = document.getElementById('float-zalo');
  if (floatZalo) {
    window.addEventListener('scroll', () => {
      floatZalo.classList.toggle('visible', window.scrollY > 300);
    }, { passive: true });
  }

  /* ── Back-to-top button ───────────────────────────────────── */
  const btt = document.getElementById('back-to-top');
  if (btt) {
    window.addEventListener('scroll', () => {
      btt.classList.toggle('visible', window.scrollY > 400);
    }, { passive: true });
    btt.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ── Seat bar animation ───────────────────────────────────── */
  document.querySelectorAll('.seat-bar-fill').forEach(bar => {
    const pct = bar.getAttribute('data-fill');
    if (pct) {
      // Trigger after a brief delay for visual effect
      setTimeout(() => { bar.style.width = pct + '%'; }, 300);
    }
  });

  /* ── Copyright year ───────────────────────────────────────── */
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  /* ── Enrollment form validation & submit ─────────────────── */
  const enrollForm = document.getElementById('enrollment-form');
  if (enrollForm) {
    enrollForm.addEventListener('submit', async function (e) {
      e.preventDefault();

      const phoneEl  = document.getElementById('f-phone');
      const hintEl   = document.getElementById('f-phone-hint');
      const errorBanner = document.getElementById('form-error-banner');
      const submitBtn   = document.getElementById('f-submit');

      // Reset previous error states
      phoneEl.classList.remove('is-invalid');
      hintEl.classList.add('d-none');
      errorBanner.style.display = 'none';

      const phone = phoneEl.value.trim();
      const phoneValid = /^[0-9\s\+\-\(\)]{7,15}$/.test(phone);

      if (!phone || !phoneValid) {
        phoneEl.classList.add('is-invalid');
        hintEl.classList.remove('d-none');
        errorBanner.style.display = '';
        phoneEl.focus();
        return;
      }

      // Loading state
      const originalHTML = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Sending…';

      // Saved to the HEC app's sign-up list (assets/signups.js; Admin > People > Website sign-ups).
      // Until 7 Dec 2026 this only waited 1.2 s and showed the thank-you, so nothing sent here was kept.
      try {
        if (!window.HEC_SIGNUPS) throw new Error('signups.js not loaded');
        const val = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
        const program = val('f-program');
        const isCamp = /summer camp|trại hè/i.test(program);
        const child = val('f-student-name');
        const grade = val('f-grade');
        await window.HEC_SIGNUPS.send({
          kind: isCamp ? 'camp' : 'enquiry',
          camp_year: isCamp ? 2027 : null,
          parent_name: val('f-parent-name'),
          phone: phone,
          zalo: val('f-zalo'),
          program: program,
          children: child || grade ? [{ name: child, grade: grade }] : [],
          message: val('f-message')
        });
        // On success: hide form, show success card
        enrollForm.style.display = 'none';
        const successEl = document.getElementById('form-success');
        if (successEl) {
          successEl.style.display = '';
          if (typeof HEC_I18N !== 'undefined') HEC_I18N.apply();
        }
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHTML;
        errorBanner.style.display = '';
        const alertEl = errorBanner.querySelector('[role="alert"]');
        const vi = document.documentElement.lang.toLowerCase().startsWith('vi');
        if (alertEl) alertEl.textContent = vi
          ? 'Chưa gửi được. Vui lòng thử lại, hoặc gọi/nhắn Zalo cho chúng tôi: 0975 679 889.'
          : 'We couldn\'t send this. Please try again, or call or Zalo us on 0975 679 889.';
      }
    });
  }

  /* ── Smooth scroll for anchor links ───────────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Close mobile nav if open
        const navCollapse = document.getElementById('nav');
        if (navCollapse && navCollapse.classList.contains('show')) {
          const toggler = document.querySelector('.navbar-toggler');
          if (toggler) toggler.click();
        }
      }
    });
  });

});