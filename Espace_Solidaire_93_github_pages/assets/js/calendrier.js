/* Agenda des évènements : vues Mois / Liste, filtres, fiche détail (tiroir), export .ics.
   Données : api/events.json. Tout texte est inséré via textContent. */
(function () {
    'use strict';

    var root = document.getElementById('agenda');
    if (!root) { return; }

    var DOW = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    var MAX_LANES = 3;
    var today = ES.todayYmd();
    var now = new Date();
    var state = { view: 'month', year: now.getFullYear(), month: now.getMonth(), selected: today, showPast: false };
    var events = [];
    var byId = {};
    var lastOpener = null;

    var $ = function (id) { return document.getElementById(id); };
    var monthView = $('monthView'), listView = $('listView');
    var gridEl = $('calGrid'), titleEl = $('calTitle'), dayPanel = $('dayPanel');
    var listRoot = $('listRoot');
    var dialog = $('eventDialog'), dlgBody = $('dlgBody');

    /* ---------- Utilitaires de dates ---------- */
    function addDays(ymd, n) { var d = ES.parseDate(ymd); d.setDate(d.getDate() + n); return ES.ymd(d); }
    function diffDays(a, b) { return Math.round((ES.parseDate(b) - ES.parseDate(a)) / 86400000); }
    function visible() { return true; }
    function sorter(a, b) {
        return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.time || '') < (b.time || '') ? -1 : (a.time || '') > (b.time || '') ? 1 : a.id - b.id;
    }
    function eventsOn(key) {
        return events.filter(function (ev) { return visible(ev) && ev.date <= key && ES.endOf(ev) >= key; }).sort(sorter);
    }

    /* ---------- Préférences (URL + localStorage facultatif) ---------- */
    function readPrefs() {
        var q = new URLSearchParams(location.search);
        var v = q.get('vue');
        if (!v) { try { v = localStorage.getItem('es93_vue'); } catch (e) { v = null; } }
        state.view = v === 'liste' ? 'list' : 'month';
    }
    function writeUrl(extra) {
        var q = new URLSearchParams(location.search);
        q.set('vue', state.view === 'list' ? 'liste' : 'mois');
        q.delete('event');
        if (extra && extra.event) { q.set('event', extra.event); }
        try { history.replaceState(null, '', location.pathname + '?' + q.toString()); } catch (e) { /* ignoré */ }
    }

    /* ---------- Vue Mois ---------- */
    function renderMonth() {
        titleEl.textContent = ES.MONTHS[state.month] + ' ' + state.year;
        var first = ES.ymd(new Date(state.year, state.month, 1));
        var firstDow = (new Date(state.year, state.month, 1).getDay() + 6) % 7;
        var daysIn = new Date(state.year, state.month + 1, 0).getDate();
        var weeks = Math.ceil((firstDow + daysIn) / 7);
        var start = addDays(first, -firstDow);
        gridEl.innerHTML = '';
        for (var w = 0; w < weeks; w++) { gridEl.appendChild(buildWeek(addDays(start, w * 7))); }
        renderDayPanel();
    }

    function buildWeek(wStart) {
        var wEnd = addDays(wStart, 6);
        var week = ES.el('div', 'week');
        week.setAttribute('role', 'row');

        var inWeek = events.filter(function (ev) { return visible(ev) && ev.date <= wEnd && ES.endOf(ev) >= wStart; });
        inWeek.sort(function (a, b) {
            return a.date !== b.date ? (a.date < b.date ? -1 : 1) : (diffDays(b.date, ES.endOf(b)) - diffDays(a.date, ES.endOf(a))) || sorter(a, b);
        });

        /* cases des jours */
        var dayEvents = [];
        for (var i = 0; i < 7; i++) {
            var key = addDays(wStart, i);
            var d = ES.parseDate(key);
            var list = eventsOn(key);
            dayEvents.push(list);
            var cell = ES.el('button', 'day' + (i === 0 ? ' first' : ''));
            cell.type = 'button';
            if (d.getMonth() !== state.month) { cell.className += ' other'; }
            if (key === today) { cell.className += ' today'; }
            if (key === state.selected) { cell.className += ' selected'; }
            cell.setAttribute('aria-label', ES.dayNum(d) + ' ' + ES.MONTHS[d.getMonth()] + (list.length ? ' : ' + list.length + (list.length > 1 ? ' évènements' : ' évènement') : ''));
            cell.style.gridColumn = String(i + 1);
            cell.appendChild(ES.el('span', 'num', d.getDate()));
            var dots = ES.el('span', 'dots');
            dots.setAttribute('aria-hidden', 'true');
            list.slice(0, 3).forEach(function (ev) { dots.appendChild(ES.el('span', 'dot cat-' + ES.catKey(ev))); });
            cell.appendChild(dots);
            (function (k) { cell.addEventListener('click', function () { selectDay(k); }); })(key);
            week.appendChild(cell);
        }

        /* barres d'évènements, réparties par « couloirs » */
        var lanes = [];
        var overflow = [0, 0, 0, 0, 0, 0, 0];
        inWeek.forEach(function (ev) {
            var c0 = Math.max(0, diffDays(wStart, ev.date));
            var c1 = Math.min(6, diffDays(wStart, ES.endOf(ev)));
            var lane = 0;
            while (lane < lanes.length && lanes[lane] >= c0) { lane++; }
            lanes[lane] = c1;
            if (lane >= MAX_LANES) { for (var c = c0; c <= c1; c++) { overflow[c]++; } return; }
            var bar = ES.el('button', 'ev-bar cat-' + ES.catKey(ev));
            bar.type = 'button';
            bar.style.setProperty('--col', (c0 + 1) + ' / span ' + (c1 - c0 + 1));
            bar.style.setProperty('--row', String(lane + 2));
            if (ev.date < wStart) { bar.className += ' cont-left'; }
            if (ES.endOf(ev) > wEnd) { bar.className += ' cont-right'; }
            if (ev.time && !ES.isMulti(ev)) { bar.appendChild(ES.el('span', 't', ES.formatTime(ev.time))); }
            bar.appendChild(document.createTextNode(ev.title));
            bar.title = ev.title;
            bar.setAttribute('aria-label', ev.title + ', ' + ES.rangeLong(ev));
            bar.addEventListener('click', function () { openEvent(ev.id, bar); });
            week.appendChild(bar);
        });
        overflow.forEach(function (n, c) {
            if (!n) { return; }
            var more = ES.el('span', 'ev-more', '+' + n + (n > 1 ? ' autres' : ' autre'));
            more.setAttribute('aria-hidden', 'true');
            more.style.setProperty('--col', String(c + 1));
            week.appendChild(more);
        });
        return week;
    }

    function selectDay(key) {
        state.selected = key;
        var d = ES.parseDate(key);
        if (d.getMonth() !== state.month || d.getFullYear() !== state.year) { state.year = d.getFullYear(); state.month = d.getMonth(); }
        renderMonth();
    }

    function renderDayPanel() {
        dayPanel.innerHTML = '';
        if (!state.selected) { return; }
        var list = eventsOn(state.selected);
        var h = ES.el('h3', null, ES.formatDateLong(state.selected));
        var diff = diffDays(today, state.selected);
        var rel = diff === 0 ? " · Aujourd'hui" : diff === 1 ? ' · Demain' : diff === -1 ? ' · Hier' : '';
        if (rel) { h.appendChild(ES.el('small', null, rel)); }
        dayPanel.appendChild(h);
        if (!list.length) {
            dayPanel.appendChild(ES.el('p', 'state-msg card-box', 'Aucun évènement ce jour-là.'));
            return;
        }
        var ul = ES.el('ul', 'ev-list');
        list.forEach(function (ev) {
            var li = ES.el('li');
            li.appendChild(ES.eventRow(ev, { onClick: function (e, btn) { openEvent(e.id, btn); } }));
            ul.appendChild(li);
        });
        dayPanel.appendChild(ul);
    }

    /* ---------- Vue Liste ---------- */
    function renderList() {
        listRoot.innerHTML = '';
        var list = events.filter(function (ev) { return visible(ev) && (state.showPast || ES.endOf(ev) >= today); }).sort(sorter);
        if (!list.length) {
            var empty = ES.el('div', 'empty-state');
            empty.appendChild(ES.icon('calendar-off'));
            empty.appendChild(ES.el('h3', null, state.showPast ? 'Aucun évènement' : 'Aucun évènement à venir'));
            empty.appendChild(ES.el('p', null, 'Revenez bientôt : de nouvelles dates seront ajoutées régulièrement.'));
            listRoot.appendChild(empty);
            return;
        }
        var group = null, ul = null, lastKey = '';
        list.forEach(function (ev) {
            var d = ES.parseDate(ev.date);
            var key = d.getFullYear() + '-' + d.getMonth();
            if (key !== lastKey) {
                lastKey = key;
                group = ES.el('section', 'list-group');
                group.appendChild(ES.el('h3', null, ES.MONTHS[d.getMonth()] + ' ' + d.getFullYear()));
                ul = ES.el('ul', 'ev-list');
                group.appendChild(ul);
                listRoot.appendChild(group);
            }
            var li = ES.el('li');
            li.appendChild(ES.eventRow(ev, { onClick: function (e, btn) { openEvent(e.id, btn); } }));
            ul.appendChild(li);
        });
    }

    /* ---------- Rendu général ---------- */
    function setView(v, silent) {
        state.view = v;
        monthView.hidden = v !== 'month';
        listView.hidden = v !== 'list';
        document.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
        try { localStorage.setItem('es93_vue', v === 'list' ? 'liste' : 'mois'); } catch (e) { /* ignoré */ }
        if (!silent) { writeUrl(dialog.open ? { event: currentId } : null); }
        renderAll();
    }
    function renderAll() { if (state.view === 'month') { renderMonth(); } else { renderList(); } }

    /* ---------- Fiche détail (tiroir) ---------- */
    var currentId = null;

    function infoRow(icon, label, valueNode) {
        var row = ES.el('div', 'info-row');
        row.appendChild(ES.icon(icon));
        var box = ES.el('div');
        box.appendChild(ES.el('dt', null, label));
        var dd = ES.el('dd');
        if (typeof valueNode === 'string') { dd.textContent = valueNode; } else { dd.appendChild(valueNode); }
        box.appendChild(dd);
        row.appendChild(box);
        return row;
    }

    function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : null; }

    function buildDetail(ev) {
        var frag = document.createDocumentFragment();
        dlgBody.className = 'cat-' + ES.catKey(ev);

        if (ev.image) {
            var link = ES.el('a', 'dt-poster');
            link.href = ev.image; link.target = '_blank'; link.rel = 'noopener';
            link.title = "Voir l'affiche en grand";
            var img = ES.el('img');
            img.src = ev.image; img.alt = 'Affiche : ' + ev.title;
            link.appendChild(img);
            frag.appendChild(link);
        }
        var body = ES.el('div', 'dt-body');
        var h = ES.el('h2', '', ev.title);
        h.id = 'dlgTitle';
        body.appendChild(h);

        var dl = ES.el('dl', 'info');
        dl.appendChild(infoRow('calendar-event', 'Date', ES.rangeLong(ev)));
        var tt = ES.timeText(ev);
        if (tt) { dl.appendChild(infoRow('clock', 'Horaires', tt.charAt(0).toUpperCase() + tt.slice(1))); }
        if (ev.location || ev.address) {
            var place = ES.el('span');
            if (ev.location) { place.appendChild(ES.el('strong', null, ev.location)); }
            if (ev.location && ev.address) { place.appendChild(document.createElement('br')); }
            if (ev.address) { place.appendChild(document.createTextNode(ev.address)); }
            var wrap = ES.el('span');
            wrap.appendChild(place);
            var map = ES.el('a', null, 'Itinéraire');
            map.href = 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(ev.address || ev.location);
            map.target = '_blank'; map.rel = 'noopener';
            wrap.appendChild(document.createElement('br'));
            wrap.appendChild(map);
            dl.appendChild(infoRow('map-pin', 'Lieu', wrap));
        }
        body.appendChild(dl);

        if (ev.description) { body.appendChild(ES.el('div', 'dt-desc', ev.description)); }

        var actions = ES.el('div', 'dt-actions');
        var ics = ES.el('button', 'btn btn-ghost');
        ics.type = 'button';
        ics.appendChild(ES.icon('calendar-plus'));
        ics.appendChild(document.createTextNode(' Ajouter à mon agenda'));
        ics.addEventListener('click', function () { downloadIcs(ev); });
        actions.appendChild(ics);

        var share = ES.el('button', 'btn btn-ghost');
        share.type = 'button';
        share.appendChild(ES.icon(navigator.share ? 'share' : 'link'));
        share.appendChild(document.createTextNode(navigator.share ? ' Partager' : ' Copier le lien'));
        var status = ES.el('p', 'dt-status');
        status.setAttribute('role', 'status');
        share.addEventListener('click', function () { shareLink(ev, status); });
        actions.appendChild(share);
        body.appendChild(actions);
        body.appendChild(status);
        frag.appendChild(body);

        dlgBody.innerHTML = '';
        dlgBody.appendChild(frag);
    }

    function eventUrl(ev) {
        var q = new URLSearchParams();
        q.set('event', ev.id);
        return location.origin + location.pathname + '?' + q.toString();
    }

    function shareLink(ev, statusEl) {
        var url = eventUrl(ev);
        function copy() {
            var done = function () { statusEl.textContent = 'Lien copié dans le presse-papiers.'; };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copiez ce lien :', url); });
            } else { window.prompt('Copiez ce lien :', url); }
        }
        if (navigator.share) {
            navigator.share({ title: ev.title, url: url }).catch(function (err) { if (err && err.name !== 'AbortError') { copy(); } });
        } else { copy(); }
    }

    function openEvent(id, opener) {
        var ev = byId[id];
        if (!ev) { return; }
        lastOpener = opener || document.activeElement;
        currentId = id;
        buildDetail(ev);
        dialog.setAttribute('aria-labelledby', 'dlgTitle');
        dialog.querySelector('.drawer-inner').scrollTop = 0;
        if (typeof dialog.showModal === 'function') {
            if (!dialog.open) { dialog.showModal(); }
        } else { dialog.setAttribute('open', ''); }
        document.documentElement.style.overflow = 'hidden';
        writeUrl({ event: id });
    }

    function closeEvent() {
        document.documentElement.style.overflow = '';
        currentId = null;
        writeUrl(null);
        if (lastOpener && document.contains(lastOpener)) { try { lastOpener.focus(); } catch (e) { /* ignoré */ } }
    }
    dialog.addEventListener('close', closeEvent);
    $('dlgClose').addEventListener('click', function () { if (dialog.close) { dialog.close(); } else { dialog.removeAttribute('open'); closeEvent(); } });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) { dialog.close(); } });

    /* ---------- Export iCalendar (.ics) ---------- */
    function icsEscape(s) {
        return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
    }
    function fold(line) {
        var out = [], enc = new TextEncoder(), cur = '', len = 0;
        Array.from(line).forEach(function (ch) {
            var n = enc.encode(ch).length;
            if (len + n > 74) { out.push(cur); cur = ' '; len = 1; }
            cur += ch; len += n;
        });
        out.push(cur);
        return out.join('\r\n');
    }
    function compactDate(ymd) { return ymd.replace(/-/g, ''); }
    function compactDateTime(ymd, hm) { return compactDate(ymd) + 'T' + hm.replace(':', '') + '00'; }
    function utcStamp() {
        var d = new Date();
        return d.getUTCFullYear() + ES.pad(d.getUTCMonth() + 1) + ES.pad(d.getUTCDate()) + 'T' + ES.pad(d.getUTCHours()) + ES.pad(d.getUTCMinutes()) + ES.pad(d.getUTCSeconds()) + 'Z';
    }
    function buildIcs(ev) {
        var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Espace Solidaire 93//Agenda//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
            'BEGIN:VEVENT', 'UID:evenement-' + ev.id + '@espace-solidaire-93', 'DTSTAMP:' + utcStamp()];
        var endDate = ES.endOf(ev);
        if (ev.time) {
            lines.splice(2, 0, 'BEGIN:VTIMEZONE', 'TZID:Europe/Paris',
                'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
                'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE');
            var endTime = ev.end_time;
            if (!endTime) {
                if (ES.isMulti(ev)) { endTime = ev.time; }
                else {
                    var p = ev.time.split(':'), mins = parseInt(p[0], 10) * 60 + parseInt(p[1], 10) + 60;
                    if (mins >= 1440) { endDate = addDays(ev.date, 1); mins -= 1440; }
                    endTime = ES.pad(Math.floor(mins / 60)) + ':' + ES.pad(mins % 60);
                }
            }
            lines.push('DTSTART;TZID=Europe/Paris:' + compactDateTime(ev.date, ev.time));
            lines.push('DTEND;TZID=Europe/Paris:' + compactDateTime(endDate, endTime));
        } else {
            lines.push('DTSTART;VALUE=DATE:' + compactDate(ev.date));
            lines.push('DTEND;VALUE=DATE:' + compactDate(addDays(endDate, 1)));
        }
        lines.push('SUMMARY:' + icsEscape(ev.title));
        var loc = [ev.location, ev.address].filter(Boolean).join(', ');
        if (loc) { lines.push('LOCATION:' + icsEscape(loc)); }
        var desc = ev.description || '';
        if (desc) { lines.push('DESCRIPTION:' + icsEscape(desc)); }
        lines.push('URL:' + eventUrl(ev));
        lines.push('STATUS:CONFIRMED');
        lines.push('END:VEVENT', 'END:VCALENDAR');
        return lines.map(fold).join('\r\n') + '\r\n';
    }
    function downloadIcs(ev) {
        var blob = new Blob([buildIcs(ev)], { type: 'text/calendar;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'evenement-' + ev.id + '.ics';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
    window.ES.buildIcs = buildIcs; // exposé pour les tests

    /* ---------- Navigation ---------- */
    function goMonth(delta) {
        var d = new Date(state.year, state.month + delta, 1);
        state.year = d.getFullYear(); state.month = d.getMonth();
        renderMonth();
    }
    $('prevMonth').addEventListener('click', function () { goMonth(-1); });
    $('nextMonth').addEventListener('click', function () { goMonth(1); });
    $('todayBtn').addEventListener('click', function () { state.selected = today; var t = new Date(); state.year = t.getFullYear(); state.month = t.getMonth(); renderMonth(); });
    document.querySelectorAll('[data-view]').forEach(function (b) { b.addEventListener('click', function () { setView(b.dataset.view); }); });
    $('showPast').addEventListener('change', function (e) { state.showPast = e.target.checked; renderList(); });

    /* ---------- Chargement ---------- */
    DOW.forEach(function (d) { $('calDow').appendChild(ES.el('span', null, d)); });
    readPrefs();
    var loading = ES.el('div', 'skeleton');
    loading.style.height = '420px';
    gridEl.appendChild(loading);
    monthView.hidden = state.view !== 'month';
    listView.hidden = state.view !== 'list';
    document.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === state.view)); });

    ES.getJSON('api/events.json').then(function (data) {
        events = data.events || [];
        events.forEach(function (ev) { byId[ev.id] = ev; });
        var wanted = parseInt(new URLSearchParams(location.search).get('event'), 10);
        var target = byId[wanted];
        if (target) {
            var d = ES.parseDate(target.date);
            state.year = d.getFullYear(); state.month = d.getMonth(); state.selected = target.date;
        }
        renderAll();
        if (target) { openEvent(target.id, null); }
    }).catch(function (err) {
        if (window.console) { console.error(err); }
        $('agendaError').hidden = false;
        $('agendaBody').hidden = true;
    });
})();
