/* Traduction du site (Google Traduction) : sélecteur personnalisé en haut à droite, ~130 langues.
   Le widget Google est chargé en arrière-plan et masqué ; seul ce sélecteur est visible (police du site).
   Nécessite une connexion internet. Le choix est mémorisé par le cookie « googtrans ». */
(function () {
    'use strict';

    var LANGS = [
        ['fr', 'Français'], ['en', 'English'], ['ar', 'العربية'], ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch'], ['it', 'Italiano'],
        ['tr', 'Türkçe'], ['zh-CN', '中文 (简体)'], ['zh-TW', '中文 (繁體)'], ['ru', 'Русский'], ['uk', 'Українська'], ['ro', 'Română'], ['pl', 'Polski'],
        ['hi', 'हिन्दी'], ['bn', 'বাংলা'], ['ur', 'اردو'], ['ta', 'தமிழ்'], ['fa', 'فارسی'], ['ps', 'پښتو'], ['sw', 'Kiswahili'], ['ha', 'Hausa'],
        ['yo', 'Yorùbá'], ['ig', 'Igbo'], ['am', 'አማርኛ'], ['so', 'Soomaali'], ['ti', 'ትግርኛ'], ['om', 'Afaan Oromoo'], ['ln', 'Lingála'],
        ['bm', 'Bamanankan'], ['ak', 'Twi'], ['ee', 'Eʋegbe'], ['lg', 'Luganda'], ['rw', 'Kinyarwanda'], ['sn', 'chiShona'], ['st', 'Sesotho'],
        ['ny', 'Chichewa'], ['mg', 'Malagasy'], ['xh', 'isiXhosa'], ['zu', 'isiZulu'], ['af', 'Afrikaans'], ['ts', 'Xitsonga'], ['nso', 'Sepedi'],
        ['ht', 'Kreyòl ayisyen'], ['kri', 'Krio'], ['ku', 'Kurdî'], ['ckb', 'کوردی (سۆرانی)'], ['he', 'עברית'], ['yi', 'ייִדיש'], ['sd', 'سنڌي'], ['ug', 'ئۇيغۇرچە'],
        ['ne', 'नेपाली'], ['mr', 'मराठी'], ['gu', 'ગુજરાતી'], ['pa', 'ਪੰਜਾਬੀ'], ['te', 'తెలుగు'], ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം'], ['si', 'සිංහල'],
        ['or', 'ଓଡ଼ିଆ'], ['as', 'অসমীয়া'], ['sa', 'संस्कृतम्'], ['mai', 'मैथिली'], ['bho', 'भोजपुरी'], ['doi', 'डोगरी'], ['dv', 'ދިވެހި'], ['mni-Mtei', 'ꯃꯩꯇꯩꯂꯣꯟ'],
        ['lus', 'Mizo'], ['ja', '日本語'], ['ko', '한국어'], ['vi', 'Tiếng Việt'], ['th', 'ไทย'], ['km', 'ខ្មែរ'], ['lo', 'ລາວ'], ['my', 'မြန်မာ'],
        ['id', 'Bahasa Indonesia'], ['ms', 'Bahasa Melayu'], ['tl', 'Filipino'], ['ceb', 'Cebuano'], ['ilo', 'Ilokano'], ['jv', 'Basa Jawa'], ['su', 'Basa Sunda'],
        ['mn', 'Монгол'], ['kk', 'Қазақ тілі'], ['ky', 'Кыргызча'], ['uz', 'Oʻzbekcha'], ['tk', 'Türkmençe'], ['tg', 'Тоҷикӣ'], ['az', 'Azərbaycanca'],
        ['hy', 'Հայերեն'], ['ka', 'ქართული'], ['tt', 'Татарча'], ['be', 'Беларуская'], ['bg', 'Български'], ['sr', 'Српски'], ['hr', 'Hrvatski'],
        ['bs', 'Bosanski'], ['sl', 'Slovenščina'], ['sk', 'Slovenčina'], ['cs', 'Čeština'], ['mk', 'Македонски'], ['sq', 'Shqip'], ['el', 'Ελληνικά'],
        ['hu', 'Magyar'], ['fi', 'Suomi'], ['et', 'Eesti'], ['lv', 'Latviešu'], ['lt', 'Lietuvių'], ['sv', 'Svenska'], ['no', 'Norsk'], ['da', 'Dansk'],
        ['is', 'Íslenska'], ['nl', 'Nederlands'], ['fy', 'Frysk'], ['lb', 'Lëtzebuergesch'], ['ga', 'Gaeilge'], ['gd', 'Gàidhlig'], ['cy', 'Cymraeg'],
        ['ca', 'Català'], ['eu', 'Euskara'], ['gl', 'Galego'], ['co', 'Corsu'], ['mt', 'Malti'], ['la', 'Latina'], ['eo', 'Esperanto'],
        ['haw', 'ʻŌlelo Hawaiʻi'], ['mi', 'Māori'], ['sm', 'Gagana Samoa'], ['hmn', 'Hmoob'], ['qu', 'Runasimi'], ['ay', 'Aymar aru'], ['gn', 'Avañe\u02BC\u1EBD']
    ].filter(function (l) { return l[1]; });

    var SOURCE = 'fr';
    var holder = document.getElementById('langSwitch');
    if (!holder) { return; }

    /* langue courante d'après le cookie */
    function currentLang() {
        var m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]+\/([^;]+)/);
        return m ? decodeURIComponent(m[1]) : SOURCE;
    }
    function setCookie(lang) {
        var host = location.hostname;
        var val = lang === SOURCE ? '' : '/' + SOURCE + '/' + lang;
        var exp = lang === SOURCE ? '; expires=Thu, 01 Jan 1970 00:00:00 GMT' : '; max-age=31536000';
        document.cookie = 'googtrans=' + val + '; path=/' + exp;
        if (host && host.indexOf('.') !== -1) { document.cookie = 'googtrans=' + val + '; path=/; domain=' + host + exp; }
    }

    var cur = currentLang();
    var curItem = LANGS.filter(function (l) { return l[0] === cur; })[0] || LANGS[0];

    /* ----- interface ----- */
    holder.innerHTML = '';
    holder.classList.add('notranslate');
    holder.setAttribute('translate', 'no');

    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'lang-btn';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Choisir la langue du site');
    btn.innerHTML = '<i class="ti ti-language" aria-hidden="true"></i><span class="lang-current"></span><i class="ti ti-chevron-down lang-caret" aria-hidden="true"></i>';
    btn.querySelector('.lang-current').textContent = curItem[1];

    var panel = document.createElement('div');
    panel.className = 'lang-panel'; panel.hidden = true;
    var search = document.createElement('input');
    search.type = 'search'; search.className = 'lang-search'; search.placeholder = 'Rechercher une langue…';
    search.setAttribute('aria-label', 'Rechercher une langue'); search.autocomplete = 'off';
    var list = document.createElement('ul');
    list.className = 'lang-list'; list.setAttribute('role', 'listbox');
    panel.appendChild(search); panel.appendChild(list);
    holder.appendChild(btn); holder.appendChild(panel);

    function renderList(filter) {
        list.innerHTML = '';
        var q = (filter || '').trim().toLowerCase();
        LANGS.forEach(function (l) {
            if (q && l[1].toLowerCase().indexOf(q) === -1 && l[0].toLowerCase().indexOf(q) === -1) { return; }
            var li = document.createElement('li');
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', String(l[0] === cur));
            li.tabIndex = -1;
            li.dataset.code = l[0];
            li.textContent = l[1];
            list.appendChild(li);
        });
        if (!list.children.length) {
            var none = document.createElement('li'); none.className = 'lang-none'; none.textContent = 'Aucune langue trouvée'; list.appendChild(none);
        }
    }
    renderList('');

    function openPanel(open) {
        panel.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
        if (open) {
            search.value = ''; renderList('');
            var sel = list.querySelector('[aria-selected="true"]');
            if (sel && sel.scrollIntoView) { list.scrollTop = Math.max(0, sel.offsetTop - 80); }
            setTimeout(function () { search.focus(); }, 30);
        }
    }
    btn.addEventListener('click', function (e) { e.stopPropagation(); openPanel(panel.hidden); });
    search.addEventListener('input', function () { renderList(search.value); });
    search.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { var f = list.querySelector('[data-code]'); if (f) { f.focus(); e.preventDefault(); } }
        if (e.key === 'Enter') { var first = list.querySelector('[data-code]'); if (first) { choose(first.dataset.code); } }
    });
    list.addEventListener('click', function (e) { var li = e.target.closest('[data-code]'); if (li) { choose(li.dataset.code); } });
    list.addEventListener('keydown', function (e) {
        var li = e.target.closest('[data-code]'); if (!li) { return; }
        if (e.key === 'Enter' || e.key === ' ') { choose(li.dataset.code); e.preventDefault(); }
        if (e.key === 'ArrowDown' && li.nextElementSibling) { li.nextElementSibling.focus(); e.preventDefault(); }
        if (e.key === 'ArrowUp') { (li.previousElementSibling || search).focus(); e.preventDefault(); }
    });
    document.addEventListener('click', function (e) { if (!panel.hidden && !holder.contains(e.target)) { openPanel(false); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { openPanel(false); btn.focus(); } });

    /* ----- moteur Google Traduction (masqué) ----- */
    var hidden = document.createElement('div');
    hidden.id = 'google_translate_element'; hidden.className = 'notranslate';
    hidden.setAttribute('aria-hidden', 'true');
    document.body.appendChild(hidden);

    window.googleTranslateElementInit = function () {
        /* eslint-disable-next-line no-undef */
        new google.translate.TranslateElement({ pageLanguage: SOURCE, autoDisplay: false }, 'google_translate_element');
    };
    var s = document.createElement('script');
    s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    s.async = true;
    document.head.appendChild(s);

    function choose(code) {
        openPanel(false);
        if (code === cur) { return; }
        var combo = document.querySelector('select.goog-te-combo');
        if (combo && code !== SOURCE) {
            combo.value = code;
            combo.dispatchEvent(new Event('change'));
            setCookie(code);
            cur = code;
            btn.querySelector('.lang-current').textContent = (LANGS.filter(function (l) { return l[0] === code; })[0] || [0, code])[1];
        } else {
            /* retour au français, ou moteur pas encore prêt : cookie + rechargement */
            setCookie(code);
            location.reload();
        }
    }
})();
