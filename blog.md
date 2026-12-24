---
layout: default
title: Blog
permalink: /blog/
---

<div class="page-banner">
<h1 class="page-banner-title">Blog</h1>
<p class="page-banner-desc">개발 공부, 트러블슈팅, 클라우드 및 AI 엔지니어링 기록</p>
</div>

<div class="proj-filter-bar" role="tablist" aria-label="블로그 카테고리 필터">
<button type="button" class="proj-filter-btn is-active" data-cat="all" role="tab" aria-selected="true">전체</button>
{% for cat in site.categories %}
<button type="button" class="proj-filter-btn" data-cat="{{ cat[0] | downcase | escape }}" role="tab" aria-selected="false">{{ cat[0] }}</button>
{% endfor %}
</div>

<div class="blog-list" id="blog-list">
{% for post in site.posts %}
<a href="{{ post.url | relative_url }}" class="blog-card" data-cats="{{ post.categories | join: ',' | downcase | escape }}">
<div class="blog-card-meta">
<span>{{ post.date | date: "%Y.%m.%d" }}</span>
{% for tag in post.tags %}
<span class="skill-pill">#{{ tag }}</span>
{% endfor %}
</div>
<h2 class="blog-card-title">{{ post.title | escape }}</h2>
<p class="blog-card-excerpt">{{ post.excerpt | strip_html | truncate: 140 }}</p>
</a>
{% endfor %}
</div>

<script>
(function () {
  var btns = document.querySelectorAll('.proj-filter-btn[data-cat]');
  var cards = document.querySelectorAll('#blog-list .blog-card');
  if (!btns.length || !cards.length) return;
  btns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cat = btn.getAttribute('data-cat');
      btns.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      cards.forEach(function (card) {
        if (cat === 'all') {
          card.hidden = false;
          return;
        }
        var cats = (card.getAttribute('data-cats') || '').split(',');
        card.hidden = cats.indexOf(cat) === -1;
      });
    });
  });
})();
</script>
