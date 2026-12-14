(() => {
    "use strict";

    function initDanubia() {
        const page = document.querySelector('.wp-danubia-mega-hair');
        if (!page || page.dataset.wpDanubiaReady) return;
        page.dataset.wpDanubiaReady = 'true';
        page.dataset.megaReady = 'true';
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        const listen = (target, fn) => {
            if (target?.addEventListener) target.addEventListener('change', fn);
            else if (target?.addListener) target.addListener(fn);
        };
        const canAutoPlay = () => !(motion.matches || connection?.saveData);

        // Autoplay nativo + apoio do JS. Não pausa ao rolar a página.
        // Mantém os controles e não força a reprodução após uma pausa manual.
        page.querySelectorAll('.mega-video-feature video').forEach(video => {
            let pending = false;
            let started = !(video.paused || video.currentTime <= 0);
            let near = false;
            let inView = false;
            video.defaultMuted = true;
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            video.preload = 'metadata';
            video.autoplay = canAutoPlay();

            const rate = Number(video.dataset.playbackRate || 1);
            if (Number.isFinite(rate) ? rate > 0 : false) {
                video.defaultPlaybackRate = video.playbackRate = rate;
            }
            video.addEventListener('playing', () => { started = true; });

            function tryStart() {
                if (started || pending || document.hidden || !near ||
                    !canAutoPlay() || !video.paused || video.error) return;
                video.muted = true;
                pending = true;
                try {
                    Promise.resolve(video.play()).catch(() => {
                        // Se bloqueado, tenta novamente ao entrar na tela ou interagir.
                    }).finally(() => { pending = false; });
                } catch (_) { pending = false; }
            }

            if ('IntersectionObserver' in window) {
                const prepare = new IntersectionObserver(([entry]) => {
                    near = entry.isIntersecting;
                    if (near) tryStart();
                }, { rootMargin: '500px 0px' });
                const visible = new IntersectionObserver(([entry]) => {
                    inView = entry.isIntersecting;
                    if (inView) { near = true;
                        tryStart(); }
                });
                prepare.observe(video);
                visible.observe(video);
                video.addEventListener('playing', () => {
                    prepare.disconnect();
                    visible.disconnect();
                }, { once: true });
            } else {
                near = true;
                tryStart();
            }
            const retry = event => {
                if (event.isTrusted ? near || inView : false) tryStart();
            };
            document.addEventListener('click', retry);
            document.addEventListener('keydown', retry);
            document.addEventListener('visibilitychange', tryStart);
            const refresh = () => {
                video.autoplay = canAutoPlay();
                if (!canAutoPlay()) video.pause();
                else tryStart();
            };
            listen(motion, refresh);
            listen(connection, refresh);
        });

        // Animações originais.
        const animations = new Set();

        function enter(element, distance = 12, duration = 580, delay = 0) {
            if (!element || motion.matches || typeof element.animate !== 'function') return;
            const animation = element.animate([
                { opacity: 0, transform: `translateY(${distance}px)` },
                { opacity: 1, transform: 'translateY(0)' }
            ], { duration, delay, easing: 'cubic-bezier(.2,.65,.3,1)', fill: 'backwards' });
            animations.add(animation);
            animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
            return animation;
        }

        // Menu, submenu e teclado.
        const menu = page.querySelector('.menu');
        const nav = page.querySelector('#main-navigation');
        const disclosure = nav?.querySelector('.nav-disclosure');
        const summary = disclosure?.querySelector('summary');
        const mobile = window.matchMedia('(max-width: 1100px)');
        const compact = () => mobile.matches || page.getBoundingClientRect().width <= 1100;
        let menuAnimation;

        function setMenu(open) {
            if (!menu || !nav) return;
            menuAnimation?.cancel();
            nav.classList.toggle('open', open);
            menu.setAttribute('aria-expanded', String(open));
            menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
            if (!open) { if (disclosure) disclosure.open = compact(); }
            if (open) { if (compact() ? disclosure : false) disclosure.open = true;
                menuAnimation = enter(nav, 4, 220); }
        }
        if (menu ? nav : false) {
            menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
            nav.addEventListener('click', event => { if (event.target.closest('a')) setTimeout(() => setMenu(false), 0); });
            document.addEventListener('click', event => {
                if (!page.contains(event.target) || !(nav.contains(event.target) || menu.contains(event.target))) setMenu(false);
                else if (disclosure?.contains(event.target) === false) disclosure.open = compact();
            });
            page.addEventListener('keydown', event => {
                if (event.key !== 'Escape') return;
                if (disclosure?.open ? !compact() : false) { disclosure.open = false;
                    summary?.focus(); } else if (menu.getAttribute('aria-expanded') === 'true') { setMenu(false);
                    menu.focus(); }
            });
            nav.addEventListener('focusout', event => {
                if (!disclosure || !event.relatedTarget) return;
                if (!nav.contains(event.relatedTarget)) disclosure.open = compact();
            });
            if ('ResizeObserver' in window) {
                let wasCompact = compact();
                new ResizeObserver(() => { const next = compact(); if (next !== wasCompact) setMenu(false);
                    wasCompact = next; }).observe(page);
            }
            listen(mobile, () => setMenu(false));
            page.classList.add('is-ready');
        }
        page.querySelectorAll('.nav-disclosure').forEach(details => {
            if (details.dataset.submenuReady) return;
            details.dataset.submenuReady = 'true';
            const label = details.querySelector('summary');
            const close = () => { details.open = compact(); };
            close();
            listen(mobile, close);
            details.addEventListener('pointerenter', event => { if (!(compact() || event.pointerType === 'touch')) details.open = true; });
            details.addEventListener('pointerleave', () => { if (!(compact() || details.contains(document.activeElement))) close(); });
            details.addEventListener('focusin', () => { details.open = true; });
            details.addEventListener('focusout', event => { if (!details.contains(event.relatedTarget)) close(); });
            label?.addEventListener('click', event => {
                if (event.target.closest('a[href]')) return;
                event.preventDefault();
                details.open = compact() || !details.open;
            });
            details.addEventListener('toggle', () => { if (compact() ? !details.open : false) details.open = true; });
            details.addEventListener('click', event => { if (event.target.closest('a')) setTimeout(close, 0); });
            document.addEventListener('click', event => { if (!details.contains(event.target)) close(); });
        });

        let observer;
        if (motion.matches ? false : 'IntersectionObserver' in window) {
            observer = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    observer.unobserve(entry.target);
                    const card = entry.target;
                    const index = card.matches('.mega-card') ? Array.from(card.parentElement.children).indexOf(card) : 0;
                    enter(card, card.matches('.mega-hero-photo') ? 16 : 12, 580, index * 70);
                });
            }, { threshold: 0.08 });
            page.querySelectorAll('.hero > div, .mega-hero-photo, .section-heading, .mega-card, .mega-about > div, .mega-care > div, .mega-care-list, .mega-invite, .contact-grid > div').forEach(element => observer.observe(element));
        }
        page.querySelectorAll('.mega-faq details').forEach(details => {
            let responseAnimation;
            details.addEventListener('toggle', () => {
                responseAnimation?.cancel();
                if (details.open) responseAnimation = enter(details.querySelector('p'), 5, 240);
            });
        });
        listen(motion, event => {
            if (!event.matches) return;
            observer?.disconnect();
            animations.forEach(animation => animation.cancel());
            animations.clear();
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initDanubia, { once: true });
    else initDanubia();
})();
