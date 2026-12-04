/* Page « Bibliothèques » : liste des albums, album ouvert, visionneuse (lightbox). */
(function () {
    'use strict';

    var root = document.getElementById('galerieRoot');
    var lightbox = document.getElementById('lightbox');
    var lbImg = document.getElementById('lightbox-img');
    var lbCount = document.getElementById('lightbox-count');
    var photos = [];
    var current = 0;

    function showError(msg) {
        root.innerHTML = '';
        root.appendChild(ES.el('p', 'state-msg error', msg));
    }

    function skeletons(n) {
        root.innerHTML = '';
        var wrap = ES.el('div', 'galerie-grille');
        for (var i = 0; i < n; i++) { wrap.appendChild(ES.el('div', 'skeleton galerie-item')); }
        root.appendChild(wrap);
    }

    /* ---------- Liste des albums ---------- */
    function renderAlbums(albums) {
        root.innerHTML = '';
        if (!albums.length) { root.appendChild(ES.el('p', 'state-msg', 'Aucune galerie pour le moment.')); return; }
        var grid = ES.el('div', 'album-list');
        albums.forEach(function (al, i) {
            var a = ES.el('a', 'album-card reveal');
            a.style.animationDelay = Math.min(i, 8) * 60 + 'ms';
            a.href = 'bibliotheques.html?album=' + al.id;
            var cover = ES.el('div', 'album-cover');
            if (al.cover) {
                var img = ES.el('img');
                img.src = al.cover;
                img.alt = '';
                img.loading = 'lazy';
                cover.appendChild(img);
            } else { cover.textContent = '📸'; }
            var info = ES.el('div', 'album-info');
            info.appendChild(ES.el('h2', null, al.title));
            info.appendChild(ES.el('span', null, ES.formatDate(al.date)));
            info.appendChild(ES.el('span', null, al.photo_count + ' photo' + (al.photo_count > 1 ? 's' : '')));
            a.appendChild(cover);
            a.appendChild(info);
            grid.appendChild(a);
        });
        root.appendChild(grid);
    }

    /* ---------- Un album ---------- */
    function renderAlbum(album) {
        document.title = album.title + ' - Espace Solidaire 93';
        root.innerHTML = '';
        var head = ES.el('div', 'album-head');
        var back = ES.el('a', 'btn btn-ghost', '← Toutes les galeries');
        back.href = 'bibliotheques.html';
        head.appendChild(back);
        head.appendChild(ES.el('h1', null, album.title));
        head.appendChild(ES.el('span', 'muted', ES.formatDate(album.date) + ' · ' + album.photos.length + ' photo' + (album.photos.length > 1 ? 's' : '')));
        if (album.description) { head.appendChild(ES.el('p', null, album.description)); }
        root.appendChild(head);

        photos = album.photos;
        if (!photos.length) { root.appendChild(ES.el('p', 'state-msg', 'Cet album ne contient pas encore de photo.')); return; }
        var grid = ES.el('div', 'galerie-grille');
        photos.forEach(function (p, i) {
            var btn = ES.el('button', 'galerie-item reveal');
            btn.type = 'button';
            btn.style.animationDelay = Math.min(i, 12) * 40 + 'ms';
            btn.setAttribute('aria-label', 'Agrandir la photo ' + (i + 1));
            var img = ES.el('img');
            img.src = p.thumb;
            img.alt = p.caption || album.title;
            img.loading = 'lazy';
            btn.appendChild(img);
            btn.addEventListener('click', function () { openLightbox(i); });
            grid.appendChild(btn);
        });
        root.appendChild(grid);
    }

    /* ---------- Lightbox ---------- */
    function show(i) {
        current = (i + photos.length) % photos.length;
        lbImg.src = photos[current].url;
        lbImg.alt = photos[current].caption || '';
        lbCount.textContent = (current + 1) + ' / ' + photos.length;
        var next = new Image();
        next.src = photos[(current + 1) % photos.length].url;
    }
    function openLightbox(i) { show(i); lightbox.classList.add('active'); document.body.style.overflow = 'hidden'; }
    function closeLightbox() { lightbox.classList.remove('active'); document.body.style.overflow = ''; }

    document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
    document.getElementById('lightbox-prev').addEventListener('click', function (e) { e.stopPropagation(); show(current - 1); });
    document.getElementById('lightbox-next').addEventListener('click', function (e) { e.stopPropagation(); show(current + 1); });
    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) { closeLightbox(); } });
    document.addEventListener('keydown', function (e) {
        if (!lightbox.classList.contains('active')) { return; }
        if (e.key === 'Escape') { closeLightbox(); }
        if (e.key === 'ArrowLeft') { show(current - 1); }
        if (e.key === 'ArrowRight') { show(current + 1); }
    });
    var startX = null;
    lightbox.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', function (e) {
        if (startX === null) { return; }
        var dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 50) { show(current + (dx < 0 ? 1 : -1)); }
        startX = null;
    });

    /* ---------- Démarrage ---------- */
    var id = parseInt(new URLSearchParams(location.search).get('album'), 10);
    skeletons(id ? 8 : 6);
    var url = id ? 'api/albums/' + id + '.json' : 'api/albums.json';
    ES.getJSON(url).then(function (data) {
        if (id) { renderAlbum(data.album); } else { renderAlbums(data.albums); }
    }).catch(function (err) {
        showError(id && /introuvable/i.test(err.message)
            ? "Cet album n'existe pas ou a été supprimé."
            : 'Impossible de charger les galeries pour le moment. Veuillez réessayer plus tard.');
    });
})();
