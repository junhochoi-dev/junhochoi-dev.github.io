---
layout: default
title: Projects
permalink: /projects/
---

<div class="page-banner">
<h1 class="page-banner-title">Projects</h1>
<p class="page-banner-desc">주요 업무, 연구 및 개발 프로젝트 아카이브</p>
</div>

{% assign sorted_projects = site.projects | sort: "order" %}
{% if sorted_projects and sorted_projects.size > 0 %}
<nav class="project-toc" aria-label="프로젝트 바로가기">
{% for proj in sorted_projects %}
<a href="#{{ proj.slug }}" class="project-toc-chip">{{ proj.title }}</a>
{% endfor %}
</nav>

<div class="project-feed">
{% for proj in sorted_projects %}
<article id="{{ proj.slug }}" class="timeline-item project-entry">
<header class="project-entry-header">
<div class="timeline-header">
<h2 class="project-entry-title">{{ proj.title }}</h2>
<span class="timeline-date">{{ proj.period }}</span>
</div>
<div class="timeline-org">{{ proj.org }}{% if proj.role %} · {{ proj.role }}{% endif %}</div>
{% if proj.summary %}
<p class="project-card-summary">{{ proj.summary }}</p>
{% endif %}
{% if proj.tags and proj.tags.size > 0 %}
<ul class="badge-list">
{% for tag in proj.tags %}
<li class="skill-pill">{{ tag }}</li>
{% endfor %}
</ul>
{% endif %}
{% if proj.links and proj.links.size > 0 %}
<div class="project-detail-links">
{% for link in proj.links %}
<a href="{{ link.url }}" target="_blank" rel="noopener" class="project-ext-link">{{ link.label }} ↗</a>
{% endfor %}
</div>
{% endif %}
</header>

<div class="project-content project-entry-body">
{{ proj.content | markdownify }}
</div>
</article>
{% endfor %}
</div>
{% else %}
<div class="info-card" style="text-align: center; padding: 3rem 1.5rem;">
<p class="info-card-desc">아직 등록된 프로젝트가 없습니다.</p>
</div>
{% endif %}
