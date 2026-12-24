---
layout: post
title: "Ingress를 대체하는 Gateway API와 HTTPRoute"
date: 2026-11-26 15:07:00 +0900
categories: [Kubernetes]
tags: [kubernetes, gateway-api, httproute, ingress]
---

## 1. Ingress와 Gateway API 이해하기

### 1.1. Ingress란 무엇인가?

한 줄로 요약하면 **`Ingress`는 클러스터 외부에서 들어오는 HTTP(S) 요청을 도메인이나 URL 경로(`path`)에 따라 알맞은 내부 `Service`로 연결해 주는 "교통 정리 규칙"**입니다.

#### 1.1.1. Ingress가 왜 필요한가? (`Service`만 있을 때의 한계)

Kubernetes에서 파드(Pod)는 재시작할 때마다 IP가 바뀌기 때문에, 보통 `Service`로 파드를 묶어 고정된 주소를 만듭니다. 하지만 `Service`만으로는 외부 트래픽을 깔끔하게 받기 어렵습니다.

- **`ClusterIP` Service**: 클러스터 내부에서만 통신할 수 있어 외부 인터넷에서 접속할 수 없습니다.
- **`LoadBalancer` Service**: 외부 IP를 받을 수 있지만, **서비스가 10개면 클라우드 로드밸런서도 10개를 만들어야 해서 비용과 관리 포인트가 폭증**합니다.
- **URL 경로 분기 불가**: `LoadBalancer`는 L4(IP/포트) 레벨에서 동작하므로, "같은 도메인(`example.com`)인데 `/api`는 A 서비스로, `/web`은 B 서비스로 보내라" 같은 L7(HTTP) 분기를 처리할 수 없습니다.

#### 1.1.2. 비유로 이해하는 Ingress: "하나의 정문 + 안내 데스크"

건물에 회사가 3개(`api`, `web`, `admin`) 입주해 있다고 생각해 봅시다.

- **`Ingress`가 없다면**: 회사마다 건물 밖에 전용 출입문(`LoadBalancer`)을 따로 뚫어야 합니다.
- **`Ingress`가 있다면**: 건물에 **정문(로드밸런서)은 딱 하나**만 두고, 정문 앞 안내 데스크(`Ingress Controller`)가 방문객의 목적지(도메인/URL 경로)를 보고 각 회사(`Service`)로 안내합니다.

```mermaid
flowchart LR
  User["외부 사용자"] --> LB["단일 진입점 (LoadBalancer 1개)"]
  LB --> IC["Ingress Controller (실제 프록시 엔진: NGINX 등)"]
  IC -- "example.com/api" --> S1["Service: api-svc"]
  IC -- "example.com/web" --> S2["Service: web-svc"]
  IC -- "admin.example.com" --> S3["Service: admin-svc"]
```

즉, 외부 입장에서는 IP 하나(또는 도메인 하나)로만 접속하면 되고, 클러스터 내부에서 URL에 따라 알아서 알맞은 서비스로 트래픽이 갈라집니다.

#### 1.1.3. 동작 방식: 규칙표(`Ingress`)와 실행 엔진(`Ingress Controller`)

`Ingress`를 처음 볼 때 가장 헷갈리는 부분은 **"Ingress YAML만 배포했는데 왜 접속이 안 되지?"**입니다. `Ingress`는 **설계도(규칙표)** 일 뿐이고, 실제로 패킷을 받아 넘겨주는 **엔진**이 따로 있어야 동작합니다.

- **`Ingress` 리소스 (규칙표)**: "어떤 도메인/경로로 들어오면 어느 `Service`로 보낸다"를 적어둔 YAML
- **`Ingress Controller` (실행 엔진)**: 클러스터 안에서 `Ingress` YAML을 실시간으로 읽고, 실제로 HTTP 요청을 받아 프록시해 주는 프로그램 *(예: NGINX Ingress Controller, AWS Load Balancer Controller, Traefik)*

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop-ingress
spec:
  ingressClassName: nginx
  rules:
    - host: example.com
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: api-svc
                port:
                  number: 80
          - path: /web
            pathType: Prefix
            backend:
              service:
                name: web-svc
                port:
                  number: 80
```

위 YAML은 `Ingress Controller(nginx)`에게 *"example.com/api로 오면 api-svc:80으로, /web으로 오면 web-svc:80으로 보내줘"*라고 지시하는 설정입니다.

#### 1.1.4. Ingress의 구조적 한계

단순한 HTTP 라우팅에는 충분했지만, 실무 환경이 복잡해지면서 3가지 한계가 드러났습니다.

- **벤더별 Annotation 난립**: 타임아웃, 리다이렉트, 헤더 조작, 카나리 트래픽 분할 같은 기능조차 표준 스펙에 없어 `nginx.ingress.kubernetes.io/...` 같은 컨트롤러 종속 어노테이션에 의존해야 했습니다. 컨트롤러를 교체하면 설정도 전면 수정해야 합니다.
- **역할 분리(RBAC)의 어려움**: 인프라 팀이 관리하는 TLS 인증서·포트 설정과, 애플리케이션 팀이 관리하는 도메인/경로 라우팅이 하나의 `Ingress` 리소스에 섞여 있어 권한을 나누기 까다로웠습니다.
- **프로토콜 확장성 한계**: HTTP(S) 중심으로 설계되어 L4(TCP/UDP), gRPC, TLS Passthrough 등을 일관된 표준 방식으로 표현하기 어려웠습니다.

---

### 1.2. Gateway API란 무엇인가?

**Gateway API** 는 `Ingress`의 한계를 해결하기 위해 Kubernetes SIG-Network가 표준화한 **차세대 트래픽 라우팅 API**입니다.

#### 1.2.1. 핵심 설계 철학

- **CRD 기반의 확장 가능한 표준**: Kubernetes 코어 API에 종속되지 않고 CRD(Custom Resource Definition)로 제공되며, `HTTPRoute`뿐 아니라 `GRPCRoute`, `TLSRoute`, `TCPRoute`, `UDPRoute`까지 프로토콜별 리소스를 일관되게 제공합니다.
- **어노테이션 대신 표준 스펙**: 트래픽 분할, 헤더 수정, 리다이렉트, URL 재작성 같은 고급 기능이 API 스펙 자체에 내장되어 있어 컨트롤러가 바뀌어도 YAML 이식성이 유지됩니다.
- **역할 기반 리소스 분리**: 인프라 제공자, 클러스터 운영자, 애플리케이션 개발자가 각자 자기 영역의 리소스만 다룰 수 있도록 계층을 나눴습니다.

```mermaid
flowchart TB
  subgraph ING["기존 Ingress 방식"]
    direction LR
    C1["Client"] --> IC["Ingress (LB/TLS + 라우팅 + Annotation 혼재)"]
    IC --> S1["Service"]
    S1 --> P1["Pod"]
  end

  subgraph GW_API["Gateway API 방식 (역할 분리)"]
    direction LR
    GC["GatewayClass (인프라 제공자)"] -. "컨트롤러 지정" .-> GW["Gateway (클러스터 운영자)"]
    C2["Client"] --> GW
    HR["HTTPRoute (앱 개발자)"] -- "parentRefs 연결" --> GW
    HR -- "backendRefs 전달" --> S2["Service"]
    S2 --> P2["Pod"]
  end
```

---

## 2. Gateway API의 3계층 역할 분리 모델

Gateway API는 관리 주체에 따라 리소스를 3단계로 명확히 나눕니다.

| 리소스 | 관리 주체 | 핵심 역할 |
| :--- | :--- | :--- |
| **`GatewayClass`** | 인프라 제공자 | 어떤 컨트롤러 구현체(Envoy Gateway, Cilium, NGINX Gateway Fabric 등)를 쓸지 정의 |
| **`Gateway`** | 클러스터 운영자 | 실제 트래픽이 들어오는 진입점(리스너 포트, 프로토콜, TLS 인증서, 허용 네임스페이스) 정의 |
| **`HTTPRoute`** | 애플리케이션 개발자 | 특정 `Gateway`에 연결해 호스트·경로·헤더 조건에 따라 어떤 `Service`로 보낼지 정의 |

이 구조 덕분에 개발자는 인증서나 로드밸런서 설정을 건드리지 않고도 자신의 네임스페이스에서 `HTTPRoute`만 독립적으로 배포·수정할 수 있습니다.

---

## 3. 리소스들이 서로 연결되는 원리 (전체 YAML 한 세트)

각 리소스가 어떤 필드로 서로를 가리키고, 실제 클러스터에서 어떻게 연결되는지 단계별로 살펴봅니다.

### 3.1. `GatewayClass`: 사용할 컨트롤러 선언

클러스터에 설치된 Gateway 컨트롤러가 감시할 `controllerName`을 지정합니다.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata:
  name: envoy-gw-class
spec:
  controllerName: gateway.envoyproxy.io/gatewayclass-controller
```

### 3.2. `Gateway`: 트래픽 진입점(리스너) 생성

`spec.gatewayClassName`으로 `GatewayClass`를 참조합니다. 컨트롤러는 이 `Gateway`를 감지하면 실제로 외부 트래픽을 받을 프록시 파드(또는 클라우드 LoadBalancer)를 프로비저닝하고, `listeners`에 정의한 포트와 TLS 설정을 엽니다.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: example-gateway
  namespace: infra
spec:
  gatewayClassName: envoy-gw-class
  listeners:
    - name: https
      protocol: HTTPS
      port: 443
      tls:
        mode: Terminate
        certificateRefs:
          - name: example-tls-cert
      allowedRoutes:
        namespaces:
          from: All
```

### 3.3. `HTTPRoute`: 실제 라우팅 규칙 연결

`spec.parentRefs`로 `Gateway`(`example-gateway`)의 특정 리스너(`sectionName: https`)에 붙고, `backendRefs`로 목적지 `Service`를 지정합니다.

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

#### 3.3.1. 위 YAML의 트래픽 처리 흐름

```mermaid
flowchart LR
  Client["Client (https://api.example.com)"] --> GW["Gateway: example-gateway (infra ns, 443 TLS Terminate)"]
  GW --> HR["HTTPRoute: app-route (app ns)"]
  HR -- "PathPrefix: /api (weight 90)" --> V1["Service: api-v1:80"]
  HR -- "PathPrefix: /api (weight 10)" --> V2["Service: api-v2:80"]
  HR -- "PathPrefix: /legacy" --> RW["Filter: URLRewrite (/v2)"]
  RW --> V2
```

1. 클라이언트가 `https://api.example.com`으로 요청을 보냅니다.
2. `infra` 네임스페이스의 `example-gateway`(`https` 리스너, 443포트)가 TLS 종료(`Terminate`)를 수행합니다.
3. `hostnames`가 일치하는 `app-route`가 선택되어 `rules`를 평가합니다.
   - `/api` 요청 → `api-v1`(90%)과 `api-v2`(10%)로 가중치 분할 전달
   - `/legacy` 요청 → 경로 접두사를 `/v2`로 재작성(`URLRewrite`)한 뒤 `api-v2`로 전달

---

## 4. `HTTPRoute` 핵심 기능 깊이 보기

### 4.1. `parentRefs`: 어디에 붙을 것인가

- `name`과 `namespace`로 대상 `Gateway`를 지정합니다.
- `sectionName`을 생략하면 해당 `Gateway`의 모든 호환 리스너에 붙고, `sectionName: https`처럼 지정하면 특정 리스너에만 바인딩됩니다.

### 4.2. `matches`: 요청 매칭 조건과 우선순위

단일 경로뿐 아니라 **Path + HTTP Header + Query Parameter + HTTP Method**를 조합해 매칭할 수 있습니다.

#### 4.2.1. 매칭 규칙 우선순위

여러 `HTTPRoute`나 여러 `rules`가 겹칠 때는 **더 구체적인 조건이 우선**합니다.

1. `Exact` 경로 매칭이 `PathPrefix`보다 우선합니다.
2. 같은 타입이면 **경로 길이가 더 긴 쪽**이 우선합니다. (예: `/api/v2` > `/api`)
3. 경로까지 같다면 **헤더·쿼리·메서드 조건이 더 많은 규칙**이 우선합니다.

### 4.3. `filters`: 어노테이션 없는 요청/응답 가공

기존에 컨트롤러별 어노테이션으로 처리하던 작업을 표준 필드로 선언합니다.

- **`RequestHeaderModifier`**: 백엔드로 전달하기 전 요청 헤더 추가·수정·삭제
- **`RequestRedirect`**: HTTP 상태 코드(301/302)와 함께 다른 호스트/경로/스킴(HTTP → HTTPS)으로 리다이렉트
- **`URLRewrite`**: 클라이언트 URL은 유지한 채 백엔드로 넘기는 경로(`ReplacePrefixMatch`, `ReplaceFullPath`)나 호스트를 변경
- **`RequestMirror`**: 실트래픽은 기존 서비스로 보내면서 요청 복사본을 테스트용 서비스로 비동기 미러링

### 4.4. `backendRefs[].weight`: 가중치 기반 트래픽 분할

카나리 배포나 블루/그린 전환 시 별도의 컨트롤러 전용 CR 없이 `weight` 비율만으로 트래픽을 나눌 수 있습니다. 비율의 합이 반드시 100일 필요는 없으며, 각 `weight`의 상대 비율로 분배됩니다.

---

## 5. 네임스페이스 경계 넘기: `allowedRoutes`와 `ReferenceGrant`

Gateway API는 멀티 테넌트 환경의 보안을 위해 **서로 다른 네임스페이스 간의 참조를 기본적으로 제한**합니다. 양방향 모두 명시적인 허용이 있어야 연결됩니다.

```mermaid
flowchart LR
  subgraph INFRA["infra 네임스페이스"]
    GW["Gateway (allowedRoutes: All / Selector)"]
  end

  subgraph APP["app 네임스페이스"]
    HR["HTTPRoute"]
  end

  subgraph SHARED["shared 네임스페이스"]
    RG["ReferenceGrant (app -> Service 허용)"]
    SVC["Service"]
  end

  GW -- "1. allowedRoutes로 바인딩 허용" --> HR
  HR -- "2. backendRefs 참조" --> SVC
  RG -. "3. 참조 허가" .-> SVC
```

### 5.1. Gateway → HTTPRoute 방향 (`allowedRoutes`)

`Gateway` 리스너의 `allowedRoutes.namespaces.from` 설정으로 어떤 네임스페이스의 `HTTPRoute`가 이 `Gateway`에 붙을 수 있는지 통제합니다.

- **`Same`** *(기본값)*: `Gateway`와 같은 네임스페이스의 `HTTPRoute`만 허용
- **`All`**: 모든 네임스페이스의 `HTTPRoute` 허용
- **`Selector`**: 특정 라벨이 붙은 네임스페이스만 허용

### 5.2. HTTPRoute → 다른 네임스페이스의 Service 방향 (`ReferenceGrant`)

`app` 네임스페이스의 `HTTPRoute`가 `shared` 네임스페이스의 `Service`로 라우팅하려면, **대상 네임스페이스(`shared`) 안에** `ReferenceGrant`를 생성해 명시적으로 허용해야 합니다.

```yaml
apiVersion: gateway.networking.k8s.io/v1beta1
kind: ReferenceGrant
metadata:
  name: allow-app-to-shared-svc
  namespace: shared
spec:
  from:
    - group: gateway.networking.k8s.io
      kind: HTTPRoute
      namespace: app
  to:
    - group: ""
      kind: Service
```

"받는 쪽(`shared`)이 허락해야만 다른 네임스페이스에서 참조할 수 있는" 구조 덕분에, 개발자가 임의로 다른 팀 네임스페이스의 내부 서비스를 라우팅 대상으로 연결하는 사고를 막을 수 있습니다.

---

## 6. Ingress vs Gateway API 한눈에 비교 & 전환 체크포인트

### 6.1. 핵심 차이 요약

| 구분 | Ingress | Gateway API (`HTTPRoute` 등) |
| :--- | :--- | :--- |
| **리소스 구조** | 단일 `Ingress` 리소스 | `GatewayClass` + `Gateway` + `*Route` 3계층 |
| **역할 분리(RBAC)** | 어려움 (인프라·앱 설정 혼재) | 명확함 (인프라 / 운영자 / 개발자 분리) |
| **고급 기능 설정** | 컨트롤러별 Annotation 의존 | 표준 스펙(`matches`, `filters`, `weight`) |
| **지원 프로토콜** | HTTP/HTTPS 중심 | HTTP, gRPC, TLS, TCP, UDP |
| **크로스 네임스페이스** | 제한적 / 컨트롤러별 상이 | `allowedRoutes` + `ReferenceGrant` 표준화 |

### 6.2. 전환 및 디버깅 체크포인트

#### 6.2.1. 점진적 마이그레이션

기존 `Ingress`를 한 번에 지우기보다 `Gateway`와 병행 운영하면서 서비스 단위로 `HTTPRoute`를 검증한 뒤 DNS/LB를 전환하는 방식이 안전합니다.

#### 6.2.2. 상태 확인 (`status.parents[].conditions`)

라우팅이 기대대로 동작하지 않을 때는 `kubectl describe httproute <이름>`으로 `status` 필드를 확인하면 원인을 바로 파악할 수 있습니다.

- **`Accepted: False`**: `Gateway`의 `allowedRoutes` 정책에 막혔거나 리스너(`sectionName`)가 일치하지 않는 경우
- **`ResolvedRefs: False`**: 대상 `Service`가 존재하지 않거나, 다른 네임스페이스 참조 시 `ReferenceGrant`가 누락된 경우
