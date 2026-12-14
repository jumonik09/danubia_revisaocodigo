(() => {
    "use strict";

    function initDanubia() {
        const root = document.querySelector(".wp-danubia-servicos");
        if (!root || root.dataset.wpDanubiaReady) return;
        root.dataset.wpDanubiaReady = "true";

        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        const animations = new Set();
        const listen = (target, handler) => {
            if (target && typeof target.addEventListener === "function") target.addEventListener("change", handler);
            else if (target && typeof target.addListener === "function") target.addListener(handler);
        };
        const canAutoPlay = () => !motion.matches && !connection ?.saveData && !/^(slow-2g|2g)$/.test(connection ?.effectiveType || "");

        // MÍDIA: prepara somente os vídeos próximos da tela; reproduz os visíveis.
        const states = new Map();
        const videos = [...root.querySelectorAll("video")];

        function prepare(video, state) {
            if (state.prepared || document.hidden || !canAutoPlay()) return;
            state.prepared = true;
            video.preload = "auto";
            // Inicia a seleção do recurso se o navegador ainda não iniciou a leitura.
            // Nunca reinicia um vídeo que já está carregando ou reproduzindo.
            if (video.paused && !state.pending && video.readyState === 0 &&
                (video.networkState === 0 || video.networkState === 1)) {
                video.load();
            }
        }

        function suspend(video, state) {
            if (!video.paused) {
                state.internalPauses++;
                video.pause();
            }
        }

        function update(video, state) {
            if (document.hidden || !state.visible) {
                suspend(video, state);
                return;
            }
            // Respeita a pausa manual, economia de dados e preferência de movimento.
            if (!canAutoPlay() || state.manualPause || state.pending || state.blocked || !video.paused) return;
            prepare(video, state);
            state.pending = true;
            const attempt = video.play();
            Promise.resolve(attempt).catch((error) => {
                // Uma pausa por rolagem pode interromper uma tentativa de reprodução.
                if (error ?.name !== "AbortError") state.blocked = true;
            }).finally(() => {
                state.pending = false;
                if (!state.visible || document.hidden) suspend(video, state);
            });
        }

        videos.forEach((video) => {
            const opening = !!video.closest(".services-portrait");
            const rate = Number(video.dataset.playbackRate || 1);
            const state = { opening, near: opening, visible: false, prepared: false, manualPause: false, internalPauses: 0, pending: false, blocked: false };
            states.set(video, state);
            if (Number.isFinite(rate) && rate > 0) {
                video.defaultPlaybackRate = rate;
                video.playbackRate = rate;
            }
            video.addEventListener("pause", () => {
                if (state.internalPauses > 0) { state.internalPauses--; return; }
                if (state.visible && !document.hidden && !video.ended) state.manualPause = true;
            });
            video.addEventListener("play", () => {
                state.manualPause = false;
                state.blocked = false;
                // Preserva a reprodução iniciada manualmente, inclusive com economia de dados.
                if (document.hidden) suspend(video, state);
            });
            if (opening) prepare(video, state);
        });

        if ("IntersectionObserver" in window) {
            const nearObserver = new IntersectionObserver((entries) => {
                entries.forEach(({ target, isIntersecting }) => {
                    const state = states.get(target);
                    state.near = isIntersecting || state.opening;
                    if (state.near) prepare(target, state);
                });
            }, { rootMargin: "600px 0px", threshold: 0 });
            const playObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    const state = states.get(entry.target);
                    state.visible = entry.isIntersecting && entry.intersectionRatio >= 0.1;
                    if (!state.visible) state.blocked = false;
                    update(entry.target, state);
                });
            }, { threshold: [0, 0.1] });
            videos.forEach((video) => {
                nearObserver.observe(video);
                playObserver.observe(video);
            });
        } else {
            // Compatibilidade: sem observador, apenas a abertura tem reprodução automática.
            videos.forEach((video) => {
                const state = states.get(video);
                state.visible = state.opening;
                if (state.opening) update(video, state);
            });
        }

        document.addEventListener("visibilitychange", () => {
            states.forEach((state, video) => {
                if (!document.hidden && state.near) prepare(video, state);
                if ("IntersectionObserver" in window || state.opening) update(video, state);
                else if (document.hidden) suspend(video, state);
            });
        });

        function refreshMedia() {
            states.forEach((state, video) => {
                if (!canAutoPlay()) suspend(video, state);
                else {
                    if (state.near) prepare(video, state);
                    if ("IntersectionObserver" in window || state.opening) update(video, state);
                }
            });
        }
        listen(motion, refreshMedia);
        listen(connection, refreshMedia);

        // Animações e menu originais.
        function enter(element, distance = 10, duration = 480) {
            if (motion.matches || typeof element.animate !== "function") return;
            const animation = element.animate([
                { opacity: 0, transform: `translateY(${distance}px)` },
                { opacity: 1, transform: "translateY(0)" }
            ], { duration, easing: "cubic-bezier(.2,.65,.3,1)" });
            animations.add(animation);
            animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
            return animation;
        }
        const menu = root.querySelector(".menu");
        const nav = root.querySelector("#main-navigation");
        if (menu && nav) {
            let menuAnimation;

            function setMenu(open) {
                menuAnimation ?.cancel();
                nav.classList.toggle("open", open);
                menu.setAttribute("aria-expanded", String(open));
                menu.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
                menu.textContent = open ? "×" : "☰";
                if (open) menuAnimation = enter(nav, 4, 220);
            }
            menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
            nav.addEventListener("click", (event) => {
                if (event.target.closest("a")) setTimeout(() => setMenu(false), 0);
            });
            document.addEventListener("keydown", (event) => {
                if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
                    setMenu(false);
                    menu.focus();
                }
            });
            document.addEventListener("click", (event) => {
                if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
            });
            listen(window.matchMedia("(max-width: 1100px)"), () => setMenu(false));
            root.classList.add("js");
        }
        let observer;
        if (!motion.matches && "IntersectionObserver" in window) {
            observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    observer.unobserve(entry.target);
                    enter(entry.target);
                });
            }, { threshold: 0.08 });
            root.querySelectorAll(".section-heading, .service, .contact-grid > div, .contact-heading, .contact-card")
                .forEach((element) => observer.observe(element));
        }
        listen(motion, (event) => {
            if (!event.matches) return;
            observer ?.disconnect();
            animations.forEach((animation) => animation.cancel());
            animations.clear();
        });

        // Submenu original: hover e teclado no desktop; lista aberta no mobile.
        const mobile = window.matchMedia("(max-width: 1100px)");
        root.querySelectorAll(".nav-disclosure").forEach((details) => {
            if (details.dataset.submenuReady) return;
            const summary = details.querySelector("summary");
            if (!summary) return;
            details.dataset.submenuReady = "true";
            const close = () => { details.open = mobile.matches; };
            close();
            listen(mobile, close);
            details.addEventListener("pointerenter", (event) => {
                if (!mobile.matches && event.pointerType !== "touch") details.open = true;
            });
            details.addEventListener("pointerleave", () => {
                if (!mobile.matches && !details.contains(document.activeElement)) close();
            });
            details.addEventListener("focusin", () => { details.open = true; });
            details.addEventListener("focusout", (event) => {
                if (!details.contains(event.relatedTarget)) close();
            });
            summary.addEventListener("click", (event) => {
                if (event.target.closest("a[href]")) return;
                event.preventDefault();
                details.open = true;
            });
            details.addEventListener("toggle", () => {
                if (mobile.matches && !details.open) details.open = true;
            });
            details.addEventListener("keydown", (event) => {
                if (event.key === "Escape" && !mobile.matches) {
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
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initDanubia, { once: true });
    } else {
        initDanubia();
    }
})();
