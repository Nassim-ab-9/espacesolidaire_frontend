/* Scripts communs du site public : menu, utilitaires partagés, accueil (actualités + prochains évènements).
   Tout texte dynamique est inséré avec textContent : aucun HTML venant des données n'est interprété. */
(function () {
    'use strict';

    var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    var MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    var DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

    function pad(n) { return (n < 10 ? '0' : '') + n; }

    var ES = window.ES = {
        MONTHS: MONTHS, MONTHS_SHORT: MONTHS_SHORT, DAYS: DAYS, pad: pad,

        /** Crée un élément ; le texte est toujours inséré en textContent. */
        el: function (tag, cls, text) {
            var node = document.createElement(tag);
            if (cls) { node.className = cls; }
            if (text !== undefined && text !== null) { node.textContent = text; }
            return node;
        },
        icon: function (name) {
            var i = document.createElement('i');
            i.className = 'ti ti-' + name;
            i.setAttribute('aria-hidden', 'true');
            return i;
        },
        ymd: function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); },
        todayYmd: function () { return ES.ymd(new Date()); },
        parseDate: function (ymd) {
            var p = String(ymd).slice(0, 10).split('-');
            return new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0);
        },
        dayNum: function (d) { return d.getDate() === 1 ? '1er' : String(d.getDate()); },
        formatDate: function (ymd) {
            var d = ES.parseDate(ymd);
            return ES.dayNum(d) + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
        },
        formatDateLong: function (ymd) {
            var d = ES.parseDate(ymd);
            return DAYS[d.getDay()] + ' ' + ES.formatDate(ymd);
        },
        /** « 14h », « 14h30 » */
        formatTime: function (hm) {
            if (!hm) { return ''; }
            var p = String(hm).split(':');
            var h = parseInt(p[0], 10);
            return h + 'h' + (p[1] && p[1] !== '00' ? p[1] : '');
        },
        getJSON: function (url) {
            return fetch(url, { headers: { Accept: 'application/json' } }).then(function (res) {
                return res.json().then(function (data) {
                    if (!res.ok || data.error) { throw new Error(data.error || 'Erreur ' + res.status); }
                    return data;
                });
            });
        },

        /* ----- Évènements (partagé entre l'accueil et l'agenda) ----- */
        endOf: function (ev) { return ev.end_date && ev.end_date > ev.date ? ev.end_date : ev.date; },
        isMulti: function (ev) { return ES.endOf(ev) !== ev.date; },
        /* Catégories et statuts supprimés de l'affichage : tous les évènements partagent le même style. */
        catKey: function () { return 'evenement'; },
        /** « de 14h à 16h30 », « à 14h », « à partir de 14h · jusqu'à 18h »… */
        timeText: function (ev) {
            var t = ev.time, e = ev.end_time, multi = ES.isMulti(ev);
            if (!t && !e) { return ''; }
            if (t && e) { return multi ? 'à partir de ' + ES.formatTime(t) + " · jusqu'à " + ES.formatTime(e) : 'de ' + ES.formatTime(t) + ' à ' + ES.formatTime(e); }
            if (t) { return (multi ? 'à partir de ' : 'à ') + ES.formatTime(t); }
            return "jusqu'à " + ES.formatTime(e);
        },
        /** « lundi 8 décembre 2026 » ou « du lundi 8 au mercredi 10 décembre 2026 » */
        rangeLong: function (ev) {
            if (!ES.isMulti(ev)) { return ES.formatDateLong(ev.date); }
            var a = ES.parseDate(ev.date), b = ES.parseDate(ES.endOf(ev));
            if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
                return 'du ' + DAYS[a.getDay()] + ' ' + ES.dayNum(a) + ' au ' + DAYS[b.getDay()] + ' ' + ES.dayNum(b) + ' ' + MONTHS[b.getMonth()] + ' ' + b.getFullYear();
            }
            var left = DAYS[a.getDay()] + ' ' + ES.dayNum(a) + ' ' + MONTHS[a.getMonth()] + (a.getFullYear() !== b.getFullYear() ? ' ' + a.getFullYear() : '');
            return 'du ' + left + ' au ' + DAYS[b.getDay()] + ' ' + ES.formatDate(ES.endOf(ev));
        },
        rangeShort: function (ev) {
            if (!ES.isMulti(ev)) { return ''; }
            var a = ES.parseDate(ev.date), b = ES.parseDate(ES.endOf(ev));
            return 'du ' + ES.dayNum(a) + ' ' + MONTHS_SHORT[a.getMonth()] + ' au ' + ES.dayNum(b) + ' ' + MONTHS_SHORT[b.getMonth()];
        },
        /** Ligne d'évènement. opts.href => lien ; opts.onClick => bouton. */
        eventRow: function (ev, opts) {
            opts = opts || {};
            var row = opts.href ? ES.el('a', 'ev-row') : ES.el('button', 'ev-row');
            row.className += ' cat-' + ES.catKey(ev);
            if (opts.href) { row.href = opts.href; } else { row.type = 'button'; }
            var d = ES.parseDate(ev.date);
            var date = ES.el('span', 'ev-date');
            date.appendChild(ES.el('b', null, d.getDate()));
            date.appendChild(ES.el('small', null, MONTHS_SHORT[d.getMonth()]));
            var main = ES.el('span', 'ev-main');
            main.appendChild(ES.el('span', 'ev-title', ev.title));
            var meta = [ES.rangeShort(ev), ES.timeText(ev), ev.location].filter(Boolean).join(' · ');
            if (meta) { main.appendChild(ES.el('span', 'ev-meta', meta)); }
            row.appendChild(date);
            row.appendChild(main);
            row.appendChild(ES.icon('chevron-right')).classList.add('ev-go');
            if (opts.onClick) { row.addEventListener('click', function () { opts.onClick(ev, row); }); }
            return row;
        }
    };

    /* ---------- Menu mobile ---------- */
    var toggle = document.querySelector('.nav-toggle');
    var list = document.querySelector('.navbar_liste');
    function setMenu(open) {
        if (!toggle || !list) { return; }
        list.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (toggle && list) {
        toggle.addEventListener('click', function () { setMenu(!list.classList.contains('open')); });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && list.classList.contains('open')) { setMenu(false); toggle.focus(); }
        });
        document.addEventListener('click', function (e) {
            if (list.classList.contains('open') && !list.contains(e.target) && !toggle.contains(e.target)) { setMenu(false); }
        });
    }

    /* Ombre de l'en-tête au défilement */
    var header = document.querySelector('.site-header');
    function onScroll() { if (header) { header.classList.toggle('scrolled', window.scrollY > 8); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var year = document.getElementById('year');
    if (year) { year.textContent = new Date().getFullYear(); }

    /* ---------- Accueil : actualités ---------- */
    var newsList = document.getElementById('newsList');
    if (newsList) {
        ES.getJSON('api/news.json').then(function (data) {
            newsList.innerHTML = '';
            if (!data.news.length) { newsList.appendChild(ES.el('li', 'state-msg', 'Aucune actualité pour le moment.')); return; }
            data.news.forEach(function (it) {
                var isEvent = it.type === 'event';
                var li = ES.el('li');
                var a = ES.el('a', 'news-item ' + (isEvent ? 'is-event' : 'is-album'));
                a.href = it.url;
                if (it.image) {
                    var img = ES.el('img', 'news-thumb');
                    img.src = it.image; img.alt = ''; img.loading = 'lazy'; img.width = 56; img.height = 56;
                    a.appendChild(img);
                } else {
                    var tile = ES.el('span', 'news-thumb');
                    tile.appendChild(ES.icon(isEvent ? 'calendar-event' : 'photo'));
                    a.appendChild(tile);
                }
                var body = ES.el('span', 'news-body');
                body.appendChild(ES.el('span', 'news-tag', isEvent ? 'Nouvel évènement' : 'Nouvelle galerie'));
                body.appendChild(ES.el('span', 'news-title', it.title));
                body.appendChild(ES.el('span', 'news-date', ES.formatDate(it.date)));
                a.appendChild(body);
                li.appendChild(a);
                newsList.appendChild(li);
            });
        }).catch(function () {
            newsList.innerHTML = '';
            newsList.appendChild(ES.el('li', 'state-msg error', 'Les actualités sont momentanément indisponibles.'));
        });
    }

    /* ---------- Accueil : prochains évènements ---------- */
    var homeEvents = document.getElementById('homeEvents');
    if (homeEvents) {
        var section = homeEvents.closest('section');
        ES.getJSON('api/events.json').then(function (data) {
            var today = ES.todayYmd();
            var next = data.events.filter(function (ev) { return ES.endOf(ev) >= today; }).slice(0, 3);
            homeEvents.innerHTML = '';
            if (!next.length) {
                homeEvents.appendChild(ES.el('li', 'state-msg card-box', 'Aucun évènement à venir pour le moment. Revenez bientôt !'));
                return;
            }
            next.forEach(function (ev) {
                var li = ES.el('li');
                li.appendChild(ES.eventRow(ev, { href: 'evenements.html?event=' + ev.id }));
                homeEvents.appendChild(li);
            });
        }).catch(function () { if (section) { section.hidden = true; } });
    }
})();
