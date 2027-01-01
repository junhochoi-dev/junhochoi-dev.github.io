---
layout: post
title: "멀티클러스터와 Hosted Control Planes (HCP)"
date: 2026-11-26 15:08:00 +0900
categories: [Kubernetes]
tags: [kubernetes, multi-cluster, architecture, hcp, hosted-control-planes]
---

## 1. 개요

멀티클러스터(Multi-Cluster) 환경이 커지면 클러스터마다 마스터(Control Plane) 노드와 `etcd`를 별도로 관리하는 운영 부담과 인프라 비용이 급격히 늘어납니다.

이를 해결하기 위해 **여러 클러스터의 Control Plane을 하나의 관리/호스팅 클러스터 위에 Pod 형태로 묶어 운영하는 방식**이 **Hosted Control Planes (HCP)**, 일명 **Control Plane-as-a-Pod** 패턴입니다.

- **대표 용어**: Hosted Control Planes (HCP), Control Plane-as-a-Pod, Kubernetes-in-Kubernetes (KinK)
- **대표 사례**: Kamaji, Gardener(Garden-Seed-Shoot), OpenShift HyperShift, 클라우드 Managed Kubernetes(EKS, GKE, AKS의 내부 제어면 운영 방식)

---

## 2. 아키텍처 / 구성 방식

### 2.1. 기존 독립 Control Plane vs HCP 비교

- **독립 Control Plane**: 각 클러스터마다 마스터 VM(보통 HA 기준 3대)과 `etcd`를 따로 구성합니다. 장애 도메인 분리는 확실하지만, 클러스터 수가 늘어날수록 비용과 업그레이드·인증서 관리 포인트가 선형적으로 증가합니다.
- **Hosted Control Planes (HCP)**: 워커 클러스터의 Control Plane 컴포넌트(`kube-apiserver`, `kube-controller-manager`, `kube-scheduler`, `etcd`)를 **하나의 Management/Seed 클러스터 내부에 네임스페이스별로 격리된 Pod**로 실행합니다.

```mermaid
flowchart TB
    subgraph MGMT["Management / Seed Cluster (마스터를 묶어 관리하는 클러스터)"]
        direction LR
        subgraph NS_A["Namespace: cluster-a"]
            CP_A["Control Plane Pods (apiserver, controller, scheduler)"]
            ETCD_A["etcd (or Kine / External DB)"]
            CP_A --- ETCD_A
        end
        subgraph NS_B["Namespace: cluster-b"]
            CP_B["Control Plane Pods (apiserver, controller, scheduler)"]
            ETCD_B["etcd (or Kine / External DB)"]
            CP_B --- ETCD_B
        end
        subgraph NS_C["Namespace: cluster-c"]
            CP_C["Control Plane Pods (apiserver, controller, scheduler)"]
            ETCD_C["etcd (or Kine / External DB)"]
            CP_C --- ETCD_C
        end
    end

    subgraph W_A["Worker Cluster A"]
        WA1["Worker Node 1"]
        WA2["Worker Node 2"]
    end

    subgraph W_B["Worker Cluster B"]
        WB1["Worker Node 1"]
        WB2["Worker Node 2"]
    end

    subgraph W_C["Worker Cluster C"]
        WC1["Worker Node 1"]
        WC2["Worker Node 2"]
    end

    CP_A <-->|"kubelet / API 통신"| W_A
    CP_B <-->|"kubelet / API 통신"| W_B
    CP_C <-->|"kubelet / API 통신"| W_C
```

### 2.2. 주요 멀티클러스터 Control Plane 관리 도구

| 도구 / 플랫폼 | 부르는 명칭 | 특징 |
| :--- | :--- | :--- |
| **Kamaji** | Hosted / Tenant Control Plane | Kubernetes 네이티브로 관리 클러스터 위에 테넌트 CP를 Deployment로 실행 (`etcd` 분리/공유 지원) |
| **Gardener** | **Garden / Seed / Shoot** 패턴 | `Seed` 클러스터가 다수의 `Shoot` 클러스터 마스터를 호스팅하는 대규모 멀티클러스터 구조 |
| **HyperShift** (OpenShift) | **Hosted Control Planes** | Control Plane과 Data Plane(워커)을 완전히 분리해 호스팅 클러스터에 배치 |
| **Cluster API (CAPI)** | Management Cluster + HCP Provider | 클러스터 자체의 수명주기를 CRD(`Cluster`, `MachineDeployment` 등)로 선언형 관리 |

> **참고**: 단일 물리 클러스터 위에 가상 Control Plane을 올려 논리적으로 멀티클러스터처럼 쓰는 **vCluster**와도 구조가 유사하지만, 실제 워커 노드 풀까지 별도 클러스터로 분리하는지 여부에 따라 용도가 달라집니다.

---

## 3. 핵심 포인트

### 3.1. 장점

- **자원 및 비용 효율**: 클러스터마다 마스터 VM을 따로 띄울 필요 없이 하나의 Management/Seed 클러스터에 집약할 수 있습니다.
- **운영 자동화**: 마스터 업그레이드, 스케일링(`apiserver` 수평 확장), 장애 복구(Self-healing)를 일반 Deployment/Pod 운영 방식으로 처리할 수 있습니다.
- **빠른 프로비저닝**: VM 부팅 대기 없이 Pod 생성만으로 Control Plane이 빠르게 준비됩니다.
- **통합 관측성**: 여러 클러스터 마스터의 메트릭·로그·알림을 한 클러스터에서 일괄 수집·관리하기 쉽습니다.

### 3.2. 주의할 점 (트레이드오프)

- **Blast Radius(장애 전파 범위)**: 여러 마스터를 모아둔 Management/Seed 클러스터 자체가 장애 나면 하위 워커 클러스터의 제어면이 동시에 영향을 받습니다. 따라서 Seed 클러스터 자체의 고가용성(HA), 리전/존 분산, 정기 백업 설계가 필수입니다.
- **네트워크 경계와 보안**: Control Plane Pod와 각 워커 클러스터 노드 사이의 통신 경로(Konnectivity, VPN, LoadBalancer, mTLS 등)를 안정적으로 설계해야 합니다.
- **`etcd` 아키텍처 선택**: 클러스터별로 `etcd` StatefulSet을 분리할지, Kine 등을 통해 외부 공용 DB(MariaDB, PostgreSQL 등)를 쓸지에 따라 성능 간섭과 장애 격리 수준이 달라집니다.
- **인증·권한 중앙화**: `kubeconfig` 관리와 OIDC/RBAC 통합 정책을 함께 설계해야 운영 사고를 줄일 수 있습니다.

---

## 4. 정리

- **Hosted Control Planes (HCP)** 는 여러 클러스터의 마스터(Control Plane)를 하나의 Management/Seed 클러스터 안에 Pod 형태로 모아 운영하는 멀티클러스터 아키텍처입니다.
- 대규모 클러스터 환경에서 **비용 절감과 운영 자동화**에 매우 유리하지만, **호스팅 클러스터가 SPOF가 되지 않도록 하는 HA·백업·네트워크 격리 설계**가 핵심입니다.
- 클러스터 수명주기 자동화가 목적이면 **Cluster API / Kamaji / Gardener**, 단일 클러스터 내부의 논리적 분리가 목적이면 **vCluster**처럼 목적에 맞게 선택하면 됩니다.
