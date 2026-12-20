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
<div class="timeline">
{% for proj in sorted_projects %}
<a href="{{ proj.url | relative_url }}" class="timeline-item project-card">
<div class="timeline-header">
<h2 class="timeline-role">{{ proj.title }}</h2>
<span class="timeline-date">{{ proj.period }}</span>
</div>
<div class="timeline-org">{{ proj.org }}{% if proj.role %} · {{ proj.role }}{% endif %}</div>
{% if proj.highlights and proj.highlights.size > 0 %}
<ul class="timeline-list">
{% for b in proj.highlights %}
<li>{{ b }}</li>
{% endfor %}
</ul>
{% elsif proj.summary %}
<p class="project-card-summary">{{ proj.summary }}</p>
{% endif %}
{% if proj.tags and proj.tags.size > 0 %}
<ul class="badge-list">
{% for tag in proj.tags %}
<li class="skill-pill">{{ tag }}</li>
{% endfor %}
</ul>
{% endif %}
<span class="card-link-label">상세 보기 →</span>
</a>
{% endfor %}
</div>
{% else %}
<div class="info-card" style="text-align: center; padding: 3rem 1.5rem;">
<p class="info-card-desc">아직 등록된 프로젝트가 없습니다.</p>
</div>
{% endif %}
