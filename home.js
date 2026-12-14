(function() {
        "use strict";
        // Evitar operadores com e comercial neste bloco: o WordPress os converte em entidades HTML.
        function initGallery(root) {
            root.querySelectorAll('.photo-carousel').forEach(function(carousel) {
                if (carousel.dataset.danubiaGalleryReady === 'v6') return;
                var track = carousel.querySelector('.photo-track');
                var strip = carousel.querySelector('.danubia-photo-strip');
                if (!track || !strip) return;
                var slides = Array.from(strip.querySelectorAll('.photo-slide'));
                if (!slides.length) return;
                var count = carousel.querySelector('.photo-count');
                var prev = carousel.querySelector('.photo-prev');
                var next = carousel.querySelector('.photo-next');
                var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
                var onScreen = near(),
                    page = 0,
                    perPage = 1,
                    timer = null;

                function total() {
                    return Math.ceil(slides.length / perPage);
                }

                function index(p) {
                    return Math.min(p * perPage, Math.max(0, slides.length - perPage));
                }

                function near() {
                    var r = track.getBoundingClientRect();
                    return !(r.bottom <= 0 || r.top >= window.innerHeight);
                }

                function warm() {
                    if (!onScreen) return;
                    [index(page), index((page + 1) % total())].forEach(function(i) {
                        slides.slice(i, i + perPage).forEach(function(s) {
                            var img = s.querySelector('img');
                            if (!img) return;
                            img.loading = 'eager';
                            var original = img.getAttribute('data-berqwpsrc');
                            if (!original) return;
                            if (!img.getAttribute('src') || img.src.startsWith('data:')) {
                                img.src = original;
                            }
                        });
                    });
                }

                function render(animate) {
                    var first = index(page),
                        last = Math.min(first + perPage, slides.length);
                    strip.style.setProperty('transition', !animate || reduced.matches ? 'none' : 'transform 550ms ease', 'important');
                    strip.style.setProperty('transform', 'translate3d(' + (-first * 100 / perPage) + '%,0,0)', 'important');
                    track.scrollLeft = 0;
                    slides.forEach(function(s, i) {
                        s.setAttribute('aria-hidden', String(i < first || i >= last));
                    });
                    if (count) count.textContent = (first + 1 === last ? String(last) : (first + 1) + '–' + last) + ' / ' + slides.length;
                    warm();
                }

                function layout() {
                    var first = index(page);
                    perPage = Math.max(1, Math.min(slides.length, parseInt(getComputedStyle(carousel).getPropertyValue('--photos-per-page'), 10) || (window.innerWidth < 600 ? 1 : window.innerWidth < 1024 ? 2 : 4)));
                    page = Math.min(Math.ceil(first / perPage), total() - 1);
                    slides.forEach(function(s) {
                        s.style.setProperty('flex', '0 0 ' + (100 / perPage) + '%', 'important');
                        s.style.setProperty('max-width', (100 / perPage) + '%', 'important');
                    });
                    render(false);
                }

                function move(d) {
                    page = (page + d + total()) % total();
                    render(true);
                }

                function restart() {
                    if (timer !== null) clearInterval(timer);
                    timer = null;
                    if (!onScreen || document.hidden || total() <= 1) return;
                    timer = setInterval(function() {
                        move(1);
                    }, 3000);
                }

                if (prev) prev.addEventListener('click', function() {
                    move(-1);
                    restart();
                });
                if (next) next.addEventListener('click', function() {
                    move(1);
                    restart();
                });
                var lastWidth = window.innerWidth;
                window.addEventListener('resize', function() {
                    if (window.innerWidth === lastWidth) return;
                    lastWidth = window.innerWidth;
                    layout();
                    restart();
                });
                document.addEventListener('visibilitychange', restart);
                function updateVisibility() {
                    var current = near();
                    if (current === onScreen) return;
                    onScreen = current;
                    warm();
                    restart();
                }
                if ('IntersectionObserver' in window) {
                    new IntersectionObserver(updateVisibility).observe(track);
                } else {
                    window.addEventListener('scroll', updateVisibility, {passive: true});
                }
                if (reduced.addEventListener) reduced.addEventListener('change', restart);
                carousel.addEventListener('keydown', function(event) {
                    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
                    event.preventDefault();
                    move(event.key === 'ArrowLeft' ? -1 : 1);
                    restart();
                });
                var start;
                track.addEventListener('touchstart', function(event) {
                    start = event.touches.length === 1 ? event.touches[0] : null;
                }, {passive: true});
                track.addEventListener('touchend', function(event) {
                    if (!start || event.touches.length) return;
                    var end = event.changedTouches[0];
                    var dx = end.clientX - start.clientX;
                    var dy = end.clientY - start.clientY;
                    start = null;
                    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
                    move(dx < 0 ? 1 : -1);
                    restart();
                }, {passive: true});
                carousel.dataset.danubiaGalleryReady = 'v6';
                layout();
                restart();
            });
        }

        function initAudio(root) {
            var video = root.querySelector('.hero-media');
            if (!video || video.dataset.danubiaAudioReady === 'v6') return;
            var sound = root.querySelector('.hero-sound');
            video.dataset.danubiaAudioReady = 'v6';
            video.muted = true;
            // O BerqWP pode transferir o src para data-berqwpsrc.
            var source = video.querySelector('source');
            var url = video.dataset.danubiaSrc || source?.getAttribute('data-berqwpsrc');
            video.autoplay = true;
            const needsSource = !source?.getAttribute('src') || source.hasAttribute('data-berqwpsrc');
            if (needsSource ? url : false) {
                video.classList.remove('berqwp-lazy-video');
                if (source) source.removeAttribute('data-berqwpsrc');
                video.src = url;
                video.load();
            }
            video.loop = true;
            video.playsInline = true;

            function visible() {
                if (document.hidden) return false;
                var r = video.getBoundingClientRect();
                var header = root.querySelector('.danubia-header');
                var inset = 0;
                if (header ? /fixed|sticky/.test(getComputedStyle(header).position) : false) {
                    inset = Math.max(0, header.getBoundingClientRect().bottom);
                }
                var v = window.visualViewport;
                var top = v ? v.offsetTop : 0,
                    left = v ? v.offsetLeft : 0;
                var bottom = top + (v ? v.height : window.innerHeight),
                    right = left + (v ? v.width : window.innerWidth);
                top = Math.max(top, inset);
                if (!r.width || !r.height || r.left >= right || r.right <= left) return false;
                return Math.min(r.bottom, bottom) - Math.max(r.top, top) > Math.min(r.height, bottom - top) * 0.3;
            }

            function label() {
                if (!sound) return;
                sound.hidden = false;
                var text = video.muted || !video.volume || video.paused || !visible() ? 'Ativar som' : 'Silenciar';
                var span = sound.querySelector('span');
                if (sound.getAttribute("aria-label") === text) return;
                if (span) span.textContent = text;
                else sound.textContent = text;
                sound.setAttribute('aria-label', text);
            }

            function syncAudio() {
                if (!visible()) video.muted = true;
                label();
            }

            function play() {
                const attempt = video.play();
                if (attempt) attempt.catch(label);
            }

            if (sound) sound.addEventListener('click', () => {
                if (!visible()) return;
                const enable = video.muted || !video.volume || video.paused;
                if (enable) video.volume = video.volume || 1;
                video.muted = !enable;
                if (enable) play();
                label();
            });
            ['volumechange', 'playing', 'pause'].forEach(event =>
                video.addEventListener(event, syncAudio));
            window.addEventListener('scroll', syncAudio, { passive: true, capture: true });
            window.addEventListener('resize', syncAudio);
            document.addEventListener('visibilitychange', syncAudio);
            if ('IntersectionObserver' in window) {
                new IntersectionObserver(syncAudio, { threshold: [0, 0.3] }).observe(video);
            }
            syncAudio();
            play();
        }

        function initDanubia() {
            const root = document.querySelector(".wp-danubia-home");
            if (!root || root.dataset.wpDanubiaReady) return;
            root.dataset.wpDanubiaReady = "true";
            const menu = root.querySelector(".menu");
            const nav = root.querySelector("nav");
            if (menu ? nav : false) {
                menu.addEventListener("click", () => {
                    const open = menu.getAttribute("aria-expanded") !== "true";
                    menu.setAttribute("aria-expanded", String(open));
                    menu.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
                    nav.classList.toggle("open", open);
                    if (open) nav.querySelector("a").focus({preventScroll: true});
                });
                nav.querySelectorAll("a").forEach((link) =>
                    link.addEventListener("click", () => {
                        setTimeout(() => {
                            nav.classList.remove("open");
                            menu.setAttribute("aria-expanded", "false");
                            menu.setAttribute("aria-label", "Abrir menu");
                        }, 0);
                    })
                );

                // Fecha o menu ao sair da navegação ou voltar ao layout de computador.
                function closeMenu() {
                    nav.classList.remove("open");
                    menu.setAttribute("aria-expanded", "false");
                    menu.setAttribute("aria-label", "Abrir menu");
                }
                menu.setAttribute("aria-controls", "main-navigation");
                nav.id = "main-navigation";
                document.addEventListener("keydown", (event) => {
                    if (event.key !== "Escape") return;
                    if (menu.getAttribute("aria-expanded") === "true") {
                        closeMenu();
                        menu.focus();
                    }
                });
                document.addEventListener("click", (event) => {
                    if (nav.contains(event.target) || menu.contains(event.target)) return;
                    closeMenu();
                });
                window.matchMedia("(min-width: 1101px)").addEventListener("change", closeMenu);
            }

            // Entrada suave, uma única vez, sem esconder conteúdo caso a animação não rode.
            (() => {
                const motionPreference = window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                );
                if (
                    motionPreference.matches ||
                    !("IntersectionObserver" in window) ||
                    !Element.prototype.animate
                )
                    return;

                const activeAnimations = new Set();
                const observer = new IntersectionObserver(
                    (entries) => {
                        entries.forEach((entry) => {
                            if (!entry.isIntersecting) return;
                            observer.unobserve(entry.target);
                            if (motionPreference.matches) return;
                            const animation = entry.target.animate(
                                [{
                                    opacity: 0,
                                    transform: "translateY(12px)"
                                }, {
                                    opacity: 1,
                                    transform: "translateY(0)"
                                }], {
                                    duration: 600,
                                    easing: "cubic-bezier(.2,.65,.3,1)"
                                }
                            );
                            activeAnimations.add(animation);
                            animation.finished.then(
                                () => activeAnimations.delete(animation),
                                () => activeAnimations.delete(animation)
                            );
                        });
                    }, {
                        threshold: 0.08
                    }
                );

                root.querySelectorAll(
                        ".hero-copy, .about-photo, .about-copy, .services-heading, .service-row, .invite > h2, .booking-button"
                    )
                    .forEach((element) => observer.observe(element));

                motionPreference.addEventListener("change", (event) => {
                    if (!event.matches) return;
                    observer.disconnect();
                    activeAnimations.forEach((animation) => animation.cancel());
                    activeAnimations.clear();
                });
            })();

            // Submenu: hover e teclado no desktop; lista sempre aberta no mobile.
            (() => {
                function initSubmenus() {
                    const mobile = window.matchMedia("(max-width: 1100px)");
                    root.querySelectorAll(".nav-disclosure").forEach((details) => {
                        if (details.dataset.submenuReady) return;
                        details.dataset.submenuReady = "true";
                        const summary = details.querySelector("summary");
                        const close = () => {
                            details.open = mobile.matches;
                        };
                        close();
                        mobile.addEventListener("change", close);
                        details.addEventListener("pointerenter", (event) => {
                            if (mobile.matches || event.pointerType === "touch") return;
                            details.open = true;
                        });
                        details.addEventListener("pointerleave", () => {
                            if (mobile.matches || details.contains(document.activeElement)) return;
                            close();
                        });
                        details.addEventListener("focusin", () => {
                            details.open = true;
                        });
                        details.addEventListener("focusout", (event) => {
                            if (!details.contains(event.relatedTarget)) close();
                        });
                        summary.addEventListener("click", (event) => {
                            // O texto navega; a seta mantém as opções abertas.
                            if (event.target.closest("a[href]")) return;
                            event.preventDefault();
                            details.open = true;
                        });
                        details.addEventListener("toggle", () => {
                            if (mobile.matches) details.open = true;
                        });
                        details.addEventListener("keydown", (event) => {
                            if (mobile.matches) return;
                            if (event.key === "Escape") {
                                event.stopPropagation();
                                summary.focus();
                                details.open = false;
                            }
                        });
                        details.addEventListener("click", (event) => {
                            if (event.target.closest("a")) setTimeout(close, 0);
                        });
                        document.addEventListener("click", (event) => {
                            if (!details.contains(event.target)) close();
                        });
                    });
                }
                if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initSubmenus);
                else initSubmenus();
            })();
        }

        function boot() {
            var root = document.querySelector('.wp-danubia-home');
            if (!root) return;
            [function() {
                initGallery(root);
            }, initDanubia, function() {
                initAudio(root);
            }].forEach(function(fn) {
                try {
                    fn();
                } catch (e) {
                    console.error('Danubia Home V6', e);
                }
            });
            root.dataset.danubiaHomeVersion = '8.0';
        }
        // Execução imediata quando o widget já está no DOM, com fallback para carga posterior.
        boot();
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, {
            once: true
        });
        window.addEventListener('load', boot, {
            once: true
        });
    })();
