---
layout: post
title: "Ingress를 대체하는 Gateway API와 HTTPRoute"
date: 2026-11-26 15:07:00 +0900
categories: [Kubernetes]
tags: [kubernetes, gateway-api, httproute, ingress]
---

## 왜 Ingress에서 Gateway API로 넘어갈까?

기존 Kubernetes `Ingress`는 HTTP(S) 트래픽을 클러스터 내부 서비스로 라우팅하는 표준 리소스로 오랫동안 쓰였지만, 실무 운영이 복잡해질수록 몇 가지 구조적 한계가 드러났습니다.

- **벤더별 Annotation 난립**: 타임아웃, 리다이렉트, 헤더 조작, 트래픽 분할 같은 기본 기능조차 표준 스펙에 없어 `nginx.ingress.kubernetes.io/...` 같은 컨트롤러 종속 어노테이션에 의존해야 했습니다.
- **역할 분리(RBAC)의 어려움**: 인프라 팀이 관리하는 TLS 인증서·포트 설정과, 서비스 팀이 관리하는 도메인/경로 라우팅이 하나의 `Ingress` 리소스에 섞여 있어 권한을 분리하기 까다로웠습니다.
- **확장성 한계**: L4(TCP/UDP), gRPC, 가중치 기반 카나리 배포, 트래픽 미러링 등을 일관되게 표현하기 어려웠습니다.

이를 해결하기 위해 Kubernetes SIG-Network가 표준화한 차세대 트래픽 라우팅 API가 **Gateway API**이며, 그중 HTTP/HTTPS 라우팅을 담당하는 핵심 리소스가 **`HTTPRoute`**입니다.

---

## Gateway API의 3계층 역할 분리 모델

Gateway API는 관리 주체에 따라 리소스를 명확히 나눕니다.

1. **`GatewayClass`** *(인프라 제공자)*: 어떤 컨트롤러 구현체(Envoy Gateway, Cilium, NGINX Gateway Fabric 등)를 사용할지 정의합니다.
2. **`Gateway`** *(클러스터 운영자)*: 실제 트래픽을 받을 진입점(리스너 포트, 프로토콜, TLS 인증서, 허용 네임스페이스)을 정의합니다.
3. **`HTTPRoute`** *(애플리케이션 개발자)*: 특정 `Gateway`에 붙어 호스트·경로·헤더 조건에 따라 어떤 `Service`로 보낼지 정의합니다.

이 구조 덕분에 개발자는 인증서나 로드밸런서 설정을 건드리지 않고도 자신의 네임스페이스에서 `HTTPRoute`만 독립적으로 배포·수정할 수 있습니다.

---

## `HTTPRoute`의 주요 기능

- **`parentRefs`**: 트래픽을 받을 `Gateway`를 지정합니다. `sectionName`을 지정하면 특정 리스너(예: `https`만)에 바인딩할 수 있습니다.
- **정교한 매칭 (`matches`)**: `PathPrefix`, `Exact`, `RegularExpression` 경로 매칭뿐 아니라 **HTTP Header, Query Parameter, HTTP Method** 조합 매칭을 표준 스펙으로 지원합니다.
- **표준 필터 (`filters`)**: 어노테이션 없이 `RequestHeaderModifier`, `RequestRedirect`, `URLRewrite`, `RequestMirror` 등을 선언적으로 작성합니다.
- **가중치 기반 트래픽 분할 (`backendRefs[].weight`)**: 카나리 배포나 블루/그린 전환 시 별도 컨트롤러 전용 CR 없이 `weight` 비율만으로 트래픽을 나눌 수 있습니다.

---

## 예시 YAML

아래는 `example-gateway`의 HTTPS 리스너에 연결해 `/api` 요청은 90:10 비율로 카나리 분할하고, `/legacy` 요청은 경로를 재작성해 전달하는 예시입니다.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: app-route
  namespace: app
spec:
  parentRefs:
    - name: example-gateway
      namespace: infra
      sectionName: https
  hostnames:
    - "api.example.com"
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /api
      backendRefs:
        - name: api-v1
          port: 80
          weight: 90
        - name: api-v2
          port: 80
          weight: 10
    - matches:
        - path:
            type: PathPrefix
            value: /legacy
      filters:
        - type: URLRewrite
          urlRewrite:
            path:
              type: ReplacePrefixMatch
              replacePrefixMatch: /v2
      backendRefs:
        - name: api-v2
          port: 80
```

---

## Ingress에서 전환할 때 체크할 점

- **네임스페이스 간 참조(`ReferenceGrant`)**: `HTTPRoute`가 다른 네임스페이스의 `Service`로 라우팅하려면 대상 네임스페이스에 `ReferenceGrant` 리소스를 명시적으로 허용해야 합니다.
- **Gateway 허용 정책 (`allowedRoutes`)**: `Gateway` 리스너에서 `namespaces.from: All | Same | Selector`를 설정해야 다른 네임스페이스의 `HTTPRoute`가 붙을 수 있습니다.
- **점진적 마이그레이션**: 기존 `Ingress`를 한 번에 지우지 않고 `Gateway`와 병행 운영하면서 서비스 단위로 `HTTPRoute`를 전환한 뒤 DNS/LB를 넘기는 방식이 안전합니다.
