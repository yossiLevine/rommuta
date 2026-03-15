/* ===== DYNAMIC CONTENT FROM _data/*.json ===== */
// Resolved after CMS finishes — typewriter waits for this
let _cmsReady = false;
let _cmsSubtitleHe = null;
let _cmsSubtitleEn = null;

(async function loadCmsContent() {
  try {
    const [site, gallery, reviews] = await Promise.all([
      fetch('_data/site.json?_=' + Date.now()).then(r => r.json()).catch(() => null),
      fetch('_data/gallery.json?_=' + Date.now()).then(r => r.json()).catch(() => null),
      fetch('_data/reviews.json?_=' + Date.now()).then(r => r.json()).catch(() => null),
    ]);

    // ── Site settings ──
    if (site) {
      if (site.phone_display) {
        document.querySelectorAll('[data-cms="phone"]').forEach(el => el.textContent = site.phone_display);
      }
      if (site.phone_wa) {
        document.querySelectorAll('a[href^="https://wa.me/"]').forEach(a => {
          a.href = a.href.replace(/wa\.me\/\d+/, 'wa.me/' + site.phone_wa);
        });
        document.querySelectorAll('a[href^="tel:"]').forEach(a => {
          a.href = 'tel:+' + site.phone_wa;
        });
        // Make CMS phone available globally for form submission
        window._CMS_PHONE = site.phone_wa;
      }
      // Store hero subtitles — typewriter will pick them up after CMS resolves
      _cmsSubtitleHe = site.hero_subtitle_he || null;
      _cmsSubtitleEn = site.hero_subtitle_en || null;
      // About paragraphs
      ['about_p1_he','about_p1_en','about_p2_he','about_p2_en'].forEach(k => {
        if (site[k]) {
          const el = document.querySelector('[data-cms="' + k + '"]');
          if (el) el.textContent = site[k];
        }
      });
      // Check-in/out times
      if (site.checkin_time) {
        document.querySelectorAll('[data-cms="checkin"]').forEach(el => el.textContent = site.checkin_time);
      }
      if (site.checkout_time) {
        document.querySelectorAll('[data-cms="checkout"]').forEach(el => el.textContent = site.checkout_time);
      }
    }

    // ── Gallery ──
    if (gallery && gallery.images && gallery.images.length) {
      const gallerySection = document.querySelector('.gallery-grid');
      if (gallerySection) {
        gallerySection.innerHTML = '';
        gallery.images.forEach(img => {
          const item = document.createElement('div');
          item.className = 'gallery-item reveal';
          const imgEl = document.createElement('img');
          imgEl.src = img.src;
          imgEl.alt = img.caption_he || '';
          imgEl.loading = 'lazy';
          // Bind error handler for CMS-loaded images
          imgEl.addEventListener('error', function () {
            this.style.display = 'none';
            const galleryItem = this.closest('.gallery-item');
            if (galleryItem) {
              galleryItem.classList.add('no-img');
              const cap = galleryItem.querySelector('.gallery-caption');
              if (cap) cap.style.opacity = '1';
            }
          });
          const cap = document.createElement('div');
          cap.className = 'gallery-caption';
          cap.innerHTML = `<span class="t-he"></span><span class="t-en"></span>`;
          cap.querySelector('.t-he').textContent = img.caption_he || '';
          cap.querySelector('.t-en').textContent = img.caption_en || '';
          item.appendChild(imgEl);
          item.appendChild(cap);
          gallerySection.appendChild(item);
        });
        // Re-observe new gallery items for scroll reveal
        gallerySection.querySelectorAll('.gallery-item').forEach(el => {
          revealObserver.observe(el);
        });
        // Rebind lightbox to new gallery items
        rebindLightbox();
      }
    }

    // ── Reviews ──
    if (reviews && reviews.reviews && reviews.reviews.length) {
      const reviewsGrid = document.querySelector('.reviews-grid');
      if (reviewsGrid) {
        reviewsGrid.innerHTML = '';
        reviews.reviews.forEach(r => {
          const stars = '★'.repeat(r.stars || 5);
          const avatar = (r.author || '?').charAt(0);
          const card = document.createElement('div');
          card.className = 'review-card reveal';
          card.innerHTML = `
            <div class="review-stars" aria-label="${r.stars || 5} כוכבים מתוך 5" role="img">${stars}</div>
            <p class="review-text t-he"></p>
            <p class="review-text t-en"></p>
            <div class="review-author">
              <div class="review-avatar">${avatar}</div>
              <div class="review-meta"><strong>${r.author || ''}</strong></div>
            </div>`;
          card.querySelector('.review-text.t-he').textContent = '"' + (r.text_he || '') + '"';
          card.querySelector('.review-text.t-en').textContent = '"' + (r.text_en || '') + '"';
          reviewsGrid.appendChild(card);
        });
        // Re-observe new review cards for scroll reveal & tilt
        reviewsGrid.querySelectorAll('.review-card').forEach(el => {
          revealObserver.observe(el);
        });
      }
    }

  } catch(e) {
    console.log('CMS content not loaded, using defaults:', e.message);
  }

  _cmsReady = true;
  // Start typewriter now that CMS subtitles are available
  startTypewriterAfterCms();
})();

/* ===== IMAGE FALLBACK HANDLER ===== */
document.querySelectorAll('img').forEach(img => {
  img.addEventListener('error', function () {
    this.style.display = 'none';
    const galleryItem = this.closest('.gallery-item');
    if (galleryItem) {
      galleryItem.classList.add('no-img');
      const cap = galleryItem.querySelector('.gallery-caption');
      if (cap) cap.style.opacity = '1';
    }
    const aboutImg = this.closest('.about-image');
    if (aboutImg) aboutImg.classList.add('no-img');
  });
});

/* ===== NAVBAR SCROLL ===== */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

/* ===== MOBILE NAV TOGGLE ===== */
const navToggle = document.getElementById('navToggle');
const navLinks  = document.getElementById('navLinks');

function closeMobileNav() {
  navLinks.classList.remove('open');
  document.body.style.overflow = '';
  navToggle.setAttribute('aria-expanded', 'false');
}

navToggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  document.body.style.overflow = isOpen ? 'hidden' : '';
  navToggle.setAttribute('aria-expanded', String(isOpen)); // M11
});

navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', closeMobileNav);
});

// M6 – Escape key closes mobile nav
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navLinks.classList.contains('open')) {
    closeMobileNav();
    navToggle.focus();
  }
});

/* ===== HERO SLIDESHOW ===== */
const slides = document.querySelectorAll('.hero-slide');
let currentSlide = 0;
let slideshowInterval = null;

function nextSlide() {
  slides[currentSlide].classList.remove('active');
  currentSlide = (currentSlide + 1) % slides.length;
  slides[currentSlide].classList.add('active');
}

if (slides.length > 1) {
  slideshowInterval = setInterval(nextSlide, 5000);

  // M2 – Pause slideshow when tab is hidden (Page Visibility API)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearInterval(slideshowInterval);
      slideshowInterval = null;
    } else if (!slideshowInterval) {
      slideshowInterval = setInterval(nextSlide, 5000);
    }
  });

  // M14 – Clear interval on page unload
  window.addEventListener('pagehide', () => {
    clearInterval(slideshowInterval);
  });
}

/* ===== SCROLL REVEAL ===== */
const revealEls = document.querySelectorAll(
  '.section-header, .room-card, .bath-card, .amenity-category, ' +
  '.gallery-item, .highlight-item, .about-text p, .location-detail, ' +
  '.contact-form, .contact-card, .rooms-summary, .review-card'
);

revealEls.forEach(el => el.classList.add('reveal'));

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const siblings = Array.from(entry.target.parentElement.children)
        .filter(c => c.classList.contains('reveal'));
      const idx = siblings.indexOf(entry.target);
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, idx * 90);
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

revealEls.forEach(el => revealObserver.observe(el));

/* ===== CONTACT FORM ===== */
const PHONE = '972532447304';
// Use CMS phone if available (set by loadCmsContent when site.json is loaded)
function getPhone() { return window._CMS_PHONE || PHONE; }
let isSubmitting = false; // M8 – prevent double submit

// M3 – Set minimum date to today on both date fields
(function setMinDates() {
  const today = new Date().toISOString().split('T')[0];
  const checkinEl  = document.getElementById('checkin');
  const checkoutEl = document.getElementById('checkout');
  if (checkinEl)  checkinEl.setAttribute('min', today);
  if (checkoutEl) checkoutEl.setAttribute('min', today);

  // Update checkout min when checkin changes
  if (checkinEl && checkoutEl) {
    checkinEl.addEventListener('change', () => {
      if (checkinEl.value) checkoutEl.setAttribute('min', checkinEl.value);
    });
  }
})();

function buildWhatsAppText(form) {
  const isEn    = document.body.classList.contains('lang-en');
  // M5 – use .elements to avoid conflict with HTMLFormElement.name property
  const name     = form.elements['name'].value.trim();
  const phone    = form.elements['phone'].value.trim();
  const checkin  = form.elements['checkin'].value;
  const checkout = form.elements['checkout'].value;
  const guests   = form.elements['guests'].value;
  const message  = form.elements['message'].value.trim();

  const formatDate = d => {
    if (!d) return '—';
    const [y, m, day] = d.split('-');
    return `${day}/${m}/${y}`;
  };

  if (isEn) {
    return encodeURIComponent(
      `Hello! 🏡 *Rommuta Vacation Rental*\n\n` +
      `*Name:* ${name}\n` +
      `*Phone:* ${phone}\n` +
      `*Check-in:* ${formatDate(checkin)}\n` +
      `*Check-out:* ${formatDate(checkout)}\n` +
      `*Guests:* ${guests || '—'}\n` +
      (message ? `*Notes:* ${message}\n` : '') +
      `\nLooking forward to hearing from you 🙏`
    );
  }
  return encodeURIComponent(
    `שלום! 🏡 *צימר רוממותא*\n\n` +
    `*שם:* ${name}\n` +
    `*טלפון:* ${phone}\n` +
    `*הגעה:* ${formatDate(checkin)}\n` +
    `*עזיבה:* ${formatDate(checkout)}\n` +
    `*אורחים:* ${guests || '—'}\n` +
    (message ? `*הערות:* ${message}\n` : '') +
    `\nאשמח לפרטים נוספים 🙏`
  );
}

const form = document.getElementById('contactForm');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (isSubmitting) return; // M8

    const isEn  = document.body.classList.contains('lang-en');
    // M5 – use .elements
    const name  = form.elements['name'].value.trim();
    const phone = form.elements['phone'].value.trim();

    // C6 – Language-aware validation alert
    if (!name || !phone) {
      alert(isEn ? 'Please enter your name and phone number' : 'נא למלא שם וטלפון');
      return;
    }

    // C4 – Checkout must be after checkin
    const checkinVal  = form.elements['checkin'].value;
    const checkoutVal = form.elements['checkout'].value;
    if (checkinVal && checkoutVal && checkoutVal <= checkinVal) {
      alert(isEn
        ? 'Check-out date must be after check-in date'
        : 'תאריך עזיבה חייב להיות אחרי תאריך הגעה');
      return;
    }

    isSubmitting = true;
    const waBtn = form.querySelector('button[value="whatsapp"]');
    waBtn.textContent = isEn ? '✓ Opening WhatsApp...' : '✓ פותח WhatsApp...';
    waBtn.style.background = 'linear-gradient(135deg, #2db36a, #27a05d)';
    waBtn.disabled = true;

    const text = buildWhatsAppText(form);

    setTimeout(() => {
      window.open(`https://wa.me/${getPhone()}?text=${text}`, '_blank');
      setTimeout(() => {
        // C2 – Language-aware button label reset
        const stillEn = document.body.classList.contains('lang-en');
        waBtn.innerHTML = stillEn
          ? '<span>💬</span> <span class="t-en">Send via WhatsApp</span>'
          : '<span>💬</span> <span class="t-he">שלח ב-WhatsApp</span>';
        waBtn.style.background = '';
        waBtn.disabled = false;
        isSubmitting = false;
      }, 3000);
    }, 400);
  });
}

/* ===== LANGUAGE TOGGLE ===== */
const langToggle = document.getElementById('langToggle');
let currentLang = localStorage.getItem('rommuta-lang') || 'he';

function setLang(lang) {
  currentLang = lang;
  const isEn = lang === 'en';
  document.body.classList.toggle('lang-en', isEn);
  document.documentElement.lang = isEn ? 'en' : 'he';
  document.documentElement.dir  = isEn ? 'ltr' : 'rtl';
  if (langToggle) {
    langToggle.textContent = isEn ? '🌐 עב' : '🌐 EN';
    langToggle.setAttribute('aria-label',
      isEn ? 'Switch to Hebrew – עבור לעברית' : 'Switch to English');
  }
  localStorage.setItem('rommuta-lang', lang);

  // M16 – Update page title
  document.title = isEn
    ? 'Rommuta – Luxury Vacation Rental in Mitzad, Gush Etzion'
    : 'רוממותא – צימר יוקרתי במיצד, גוש עציון';

  // M17 – Update floating WhatsApp aria-label
  const floatWA = document.querySelector('.float-whatsapp');
  if (floatWA) {
    floatWA.setAttribute('aria-label',
      isEn ? 'Send WhatsApp message' : 'שלח הודעה ב-WhatsApp');
  }

  // C5 – Update Google Maps language
  const mapsIframe = document.querySelector('.map-container iframe');
  if (mapsIframe) {
    mapsIframe.src = mapsIframe.src.replace(/hl=\w+/, `hl=${isEn ? 'en' : 'he'}`);
  }

  // C10 / M1 – Update form placeholders and select options
  const nameInput = document.getElementById('name');
  if (nameInput) nameInput.placeholder = isEn ? 'Israel Israeli' : 'ישראל ישראלי';

  const msgInput = document.getElementById('message');
  if (msgInput) {
    msgInput.placeholder = isEn
      ? 'Additional details, special requests...'
      : 'פרטים נוספים, בקשות מיוחדות...';
  }

  // M1 – Update guest select options
  const guestsSelect = document.getElementById('guests');
  if (guestsSelect) {
    const opts = guestsSelect.options;
    if (opts[0]) opts[0].text = isEn ? 'Select number of guests' : 'בחרו מספר אורחים';
    if (opts[1]) opts[1].text = isEn ? 'Up to 10' : 'עד 10';
    if (opts[2]) opts[2].text = isEn ? '11–15' : '11-15';
    if (opts[3]) opts[3].text = isEn ? '16–18' : '16-18';
    if (opts[4]) opts[4].text = isEn ? '18+' : '18+';
  }
}

// Apply saved language on load
setLang(currentLang);

if (langToggle) {
  langToggle.addEventListener('click', () => {
    closeMobileNav(); // M10 – close mobile nav on lang switch
    setLang(currentLang === 'he' ? 'en' : 'he');
  });
}

/* ===== SMOOTH ACTIVE NAV LINK ===== */
// C7 – Only observe sections that actually have nav links
const navLinkedIds = new Set(['about', 'rooms', 'amenities', 'gallery', 'reviews', 'contact']);
const sections    = document.querySelectorAll('section[id]');
const navAnchors  = document.querySelectorAll('.nav-links a');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navAnchors.forEach(a => a.classList.remove('active-link'));
      const match = document.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
      if (match) match.classList.add('active-link');
    }
  });
}, { threshold: 0.4 });

sections.forEach(s => {
  if (navLinkedIds.has(s.id)) sectionObserver.observe(s);
});

/* ===== NUMBER COUNTER ANIMATION ===== */
const statNums = document.querySelectorAll('.stat-num[data-count]');
if (statNums.length > 0) {
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el       = entry.target;
        const target   = parseInt(el.getAttribute('data-count'), 10);
        const suffix   = el.getAttribute('data-suffix') || '';
        const duration = 1400;
        const startTime = performance.now();

        function animateCounter(now) {
          const elapsed  = now - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased    = 1 - Math.pow(1 - progress, 3);
          const current  = Math.round(eased * target);
          el.textContent = current + suffix;
          if (progress < 1) requestAnimationFrame(animateCounter);
        }
        requestAnimationFrame(animateCounter);
        counterObserver.unobserve(el);
      }
    });
  }, { threshold: 0.6 });

  statNums.forEach(el => counterObserver.observe(el));
}

/* ===== GALLERY LIGHTBOX ===== */
(function () {
  const lightbox = document.getElementById('lightbox');
  const lbImg    = document.getElementById('lightboxImg');
  const lbCap    = document.getElementById('lightboxCaption');
  const lbClose  = document.getElementById('lightboxClose');
  const lbPrev   = document.getElementById('lightboxPrev');
  const lbNext   = document.getElementById('lightboxNext');
  if (!lightbox) return;

  // galleryItems is mutable — rebindLightbox() refreshes it after CMS loads
  let galleryItems = [];
  let currentIdx = 0;

  function getCaption(item) {
    const isEn = document.body.classList.contains('lang-en');
    const cap  = item.querySelector('.gallery-caption');
    if (!cap) return '';
    const span = cap.querySelector(isEn ? '.t-en' : '.t-he');
    return span ? span.textContent.trim() : cap.textContent.trim();
  }

  function openLightbox(idx) {
    currentIdx = Math.max(0, Math.min(idx, galleryItems.length - 1));
    showImage(currentIdx);
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
    lbClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(() => { lbImg.src = ''; }, 300);
  }

  function showImage(idx) {
    const item = galleryItems[idx];
    if (!item) return;
    const img = item.querySelector('img');
    lbImg.src = img ? img.src : '';
    lbImg.alt = img ? img.alt : '';
    lbCap.textContent = getCaption(item);
    lbPrev.style.opacity = idx > 0 ? '1' : '0.25';
    lbPrev.disabled = idx === 0;
    lbNext.style.opacity = idx < galleryItems.length - 1 ? '1' : '0.25';
    lbNext.disabled = idx === galleryItems.length - 1;
  }

  function prevImage() {
    if (currentIdx > 0) { currentIdx--; showImage(currentIdx); }
  }
  function nextImage() {
    if (currentIdx < galleryItems.length - 1) { currentIdx++; showImage(currentIdx); }
  }

  // Exposed globally so CMS loader can call after replacing gallery HTML
  window.rebindLightbox = function () {
    galleryItems = Array.from(document.querySelectorAll('.gallery-item'));
    galleryItems.forEach((item, idx) => {
      // Remove old listener by cloning the node (simple approach)
      const clone = item.cloneNode(true);
      item.parentNode.replaceChild(clone, item);
      galleryItems[idx] = clone;
      clone.addEventListener('click', () => openLightbox(idx));
    });
  };

  // Initial bind (static HTML gallery)
  window.rebindLightbox();

  lbClose.addEventListener('click', closeLightbox);
  lbPrev.addEventListener('click', (e) => { e.stopPropagation(); prevImage(); });
  lbNext.addEventListener('click', (e) => { e.stopPropagation(); nextImage(); });

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') { closeLightbox(); return; }
    const isRTL = document.documentElement.dir === 'rtl';
    if (e.key === 'ArrowLeft')  { isRTL ? nextImage() : prevImage(); }
    if (e.key === 'ArrowRight') { isRTL ? prevImage() : nextImage(); }

    if (e.key === 'Tab') {
      const focusable = Array.from(lightbox.querySelectorAll('button:not([disabled])'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last  = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
      }
    }
  });

  let touchStartX = 0;
  lightbox.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  lightbox.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) < 50) return;
    const isRTL = document.documentElement.dir === 'rtl';
    if (dx > 0) { isRTL ? nextImage() : prevImage(); }
    else        { isRTL ? prevImage() : nextImage(); }
  }, { passive: true });
})();

/* ===== GALLERY SHARE ===== */
function shareGallery() {
  const isEn = document.body.classList.contains('lang-en');
  const msg = isEn
    ? 'Rommuta – Luxury Vacation Rental in Mitzad 🏡\nPerfect for the whole family – 18+ guests, 7 bedrooms, Jacuzzi & more!\nFor bookings: +972-53-244-7304'
    : 'רוממותא – צימר יוקרתי במיצד 🏡\nחוויה יוקרתית לכל המשפחה – 18+ אורחים, 7 חדרי שינה, ג\'קוזי ועוד!\nלהזמנות: 053-244-7304';
  if (navigator.share) {
    navigator.share({ text: msg }).catch(() => {});
  } else {
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
  }
}

/* ===== SAVE CONTACT (vCARD) ===== */
function saveContact() {
  const vcard = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'FN:Rommuta – Luxury Vacation Rental',
    'N:Rommuta;;;;',
    'TEL;TYPE=CELL:+972532447304',
    'ADR;TYPE=HOME:;;Mitzad;Gush Etzion;;Israel',
    'URL:https://wa.me/972532447304',
    'NOTE:Luxury vacation rental in Mitzad – Gush Etzion. 18+ guests\\, 7 bedrooms\\, Jacuzzi.',
    'END:VCARD'
  ].join('\r\n');

  // C8 – No BOM; m16 – ASCII filename for maximum app compatibility
  const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'Rommuta.vcf';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ===== SHABBAT CARDS REVEAL ===== */
const shabbatCards = document.querySelectorAll('.shabbat-card');
shabbatCards.forEach(el => el.classList.add('reveal'));
const shabbatObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const siblings = Array.from(entry.target.parentElement.children)
        .filter(c => c.classList.contains('reveal'));
      const idx = siblings.indexOf(entry.target);
      setTimeout(() => entry.target.classList.add('visible'), idx * 80);
      shabbatObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });
shabbatCards.forEach(el => shabbatObserver.observe(el));

/* ===== DYNAMIC COPYRIGHT YEAR ===== */
// m1 – Never shows a stale year
(function () {
  const yearEl = document.getElementById('copyrightYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();

/* ===== SCROLL PROGRESS BAR ===== */
(function () {
  const bar = document.getElementById('scrollProgress');
  if (!bar) return;
  function updateBar() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = pct + '%';
  }
  window.addEventListener('scroll', updateBar, { passive: true });
  updateBar();
})();

/* ===== TYPEWRITER EFFECT ===== */
function typewrite(el) {
  const text = el.getAttribute('data-text') || '';
  el.textContent = '';
  el.classList.remove('done');
  let i = 0;
  const speed = 38;
  function tick() {
    if (i < text.length) {
      el.textContent += text[i];
      i++;
      setTimeout(tick, speed);
    } else {
      el.classList.add('done');
    }
  }
  tick();
}

function startTypewriterAfterCms() {
  const isEn = document.body.classList.contains('lang-en');
  const selector = isEn ? '.hero-subtitle .t-en.typewriter' : '.hero-subtitle .t-he.typewriter';
  const el = document.querySelector(selector);
  if (!el) return;
  // Apply CMS subtitle if available
  if (isEn && _cmsSubtitleEn) el.setAttribute('data-text', _cmsSubtitleEn);
  else if (!isEn && _cmsSubtitleHe) el.setAttribute('data-text', _cmsSubtitleHe);
  setTimeout(() => typewrite(el), 600);
}

// Typewriter starts after CMS loads (called at end of loadCmsContent)
// Fallback: if CMS takes too long, start typewriter after 1.5s anyway
setTimeout(() => {
  if (!_cmsReady) startTypewriterAfterCms();
}, 1500);

/* ===== CARD 3D TILT EFFECT ===== */
(function () {
  const tiltCards = document.querySelectorAll('.room-card, .review-card, .shabbat-card, .bath-card');
  const MAX_TILT = 8; // degrees

  tiltCards.forEach(card => {
    let tiltRaf = null;
    card.addEventListener('mousemove', (e) => {
      if (tiltRaf) return; // throttle: one rAF per frame
      tiltRaf = requestAnimationFrame(() => {
        const rect   = card.getBoundingClientRect();
        const cx     = rect.left + rect.width  / 2;
        const cy     = rect.top  + rect.height / 2;
        const dx     = (e.clientX - cx) / (rect.width  / 2);
        const dy     = (e.clientY - cy) / (rect.height / 2);
        const rotX   = (-dy * MAX_TILT).toFixed(2);
        const rotY   = ( dx * MAX_TILT).toFixed(2);
        card.style.transform = `perspective(700px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.025,1.025,1.025)`;
        tiltRaf = null;
      });
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
})();

/* ===== STAT NUMBER POP ON COMPLETE ===== */
// Adds a "pop" CSS class when a counter finishes animating
(function () {
  const origStatNums = document.querySelectorAll('.stat-num[data-count]');
  origStatNums.forEach(el => {
    // Watch for textContent changes via MutationObserver
    const target = parseInt(el.getAttribute('data-count'), 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const expectedFinal = target + suffix;

    const mo = new MutationObserver(() => {
      if (el.textContent === expectedFinal) {
        el.classList.add('popping');
        el.addEventListener('animationend', () => el.classList.remove('popping'), { once: true });
        mo.disconnect();
      }
    });
    mo.observe(el, { childList: true, subtree: true, characterData: true });
  });
})();

/* ===== PRIVACY POLICY MODAL ===== */
(function () {
  const modal   = document.getElementById('privacyModal');
  const openBtn = document.getElementById('privacyBtn');
  const closeBtn = document.getElementById('privacyModalClose');
  if (!modal || !openBtn) return;

  function openPrivacy() {
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  }

  function closePrivacy() {
    modal.setAttribute('hidden', '');
    document.body.style.overflow = '';
    if (openBtn) openBtn.focus();
  }

  openBtn.addEventListener('click', openPrivacy);
  if (closeBtn) closeBtn.addEventListener('click', closePrivacy);

  // Close on backdrop click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closePrivacy();
  });

  // Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hasAttribute('hidden')) {
      e.stopPropagation(); // don't double-trigger other Escape handlers
      closePrivacy();
    }
  });

  // Focus trap
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusable = Array.from(
      modal.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(el => !el.disabled);
    if (!focusable.length) return;
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
    }
  });
})();
