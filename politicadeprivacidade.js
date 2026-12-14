(() => {
    function initMenu() {
        const header = document.querySelector('.danubia-privacidade .danubia-header');
        if (!header || header.dataset.menuReady) return;
        const menu = header.querySelector('.menu');
        const nav = header.querySelector('nav');
        if (!menu || !nav) return;
        header.dataset.menuReady = 'true';
        function toggle(open) {
            nav.classList.toggle('open', open);
            menu.setAttribute('aria-expanded', String(open));
            menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
        }
        menu.addEventListener('click', () => toggle(!nav.classList.contains('open')));
        document.addEventListener('click', event => {
            if (!header.contains(event.target) || event.target.closest('a')) toggle(false);
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && nav.classList.contains('open')) {
                toggle(false);
                menu.focus();
            }
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMenu);
    else initMenu();
})();
